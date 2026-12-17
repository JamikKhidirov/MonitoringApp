#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
TeamPulse — простой запуск всего сайта одной командой (или двойным кликом по start.bat).

Что делает скрипт:
  1. Проверяет Python и Node.js/npm. Если Node.js не найден (или слишком старый),
     на Windows / macOS / Linux автоматически скачивает portable-версию Node.js LTS
     в папку .tools рядом с проектом.
  2. При первом запуске (или если нет node_modules) выполняет `npm install`.
  3. Запускает Vite на 0.0.0.0:5173, чтобы сайт был доступен и с этого компьютера,
     и с других устройств в локальной сети (телефон, планшет, другой ПК).
  4. Показывает локальный и сетевой адреса и открывает браузер.

Использование:
    python start.py                # обычный запуск
    python start.py --no-browser   # не открывать браузер
    python start.py --reinstall    # переустановить зависимости

Требуется только Python 3.8+. Всё остальное скрипт делает сам.
"""

from __future__ import annotations

import argparse
import io
import os
import platform
import re
import shutil
import socket
import subprocess
import sys
import tarfile
import threading
import time
import urllib.request
import webbrowser
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TOOLS_DIR = ROOT / ".tools"
PORT = 5173
LOCAL_URL = f"http://localhost:{PORT}"
NODE_INDEX_URL = "https://nodejs.org/dist/index.json"
MIN_NODE_MAJOR = 18


def enable_utf8_console() -> None:
    """Чтобы русский текст корректно печатался в старом терминале Windows."""
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
        except Exception:
            pass


def say(message: str = "") -> None:
    print(message, flush=True)


def find_system_node() -> tuple[str | None, str | None, int | None]:
    """Ищет node/npm в PATH и возвращает (node, npm, мажорная версия)."""
    node = shutil.which("node")
    npm = shutil.which("npm") or shutil.which("npm.cmd")
    if not node or not npm:
        return None, None, None

    try:
        result = subprocess.run(
            [node, "--version"],
            capture_output=True,
            text=True,
            timeout=15,
            check=False,
        )
        match = re.search(r"v?(\d+)", (result.stdout or "").strip())
        major = int(match.group(1)) if match else None
        return node, npm, major
    except Exception:
        return node, npm, None


def platform_target() -> tuple[str, str] | None:
    """Возвращает (суффикс сборки Node.js, расширение архива) для текущей ОС."""
    system = platform.system().lower()
    machine = platform.machine().lower()

    if system == "windows":
        if machine in ("amd64", "x86_64"):
            return "win-x64", "zip"
        if machine in ("arm64", "aarch64"):
            return "win-arm64", "zip"
        return None

    if system == "darwin":
        return ("darwin-arm64" if machine in ("arm64", "aarch64") else "darwin-x64"), "tar.gz"

    if system == "linux":
        if machine in ("x86_64", "amd64"):
            return "linux-x64", "tar.xz"
        if machine in ("aarch64", "arm64"):
            return "linux-arm64", "tar.xz"
        return None

    return None


def latest_lts_version() -> str:
    """Узнаёт актуальную LTS-версию Node.js из официального индекса."""
    request = urllib.request.Request(
        NODE_INDEX_URL,
        headers={"User-Agent": "TeamPulse-Launcher/1.0"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        index = __import__("json").loads(response.read().decode("utf-8"))

    for release in index:
        if release.get("lts"):
            return str(release["version"])
    return str(index[0]["version"])


def find_portable_node() -> Path | None:
    """Ищет уже скачанную portable-версию Node.js в .tools."""
    if not TOOLS_DIR.exists():
        return None

    candidates: list[Path] = []
    for folder in TOOLS_DIR.glob("node-*"):
        if not folder.is_dir():
            continue
        exe = folder / ("node.exe" if os.name == "nt" else "bin/node")
        if exe.exists():
            candidates.append(folder)

    if not candidates:
        return None

    candidates.sort(key=lambda path: path.name, reverse=True)
    return candidates[0]


def download_portable_node() -> Path:
    """Скачивает и распаковывает portable Node.js LTS в .tools."""
    target = platform_target()
    if target is None:
        raise RuntimeError(
            "Не удалось определить подходящую сборку Node.js для этой системы. "
            "Установите Node.js 20 LTS вручную с https://nodejs.org/"
        )

    suffix, archive_ext = target
    version = latest_lts_version()
    archive_name = f"node-{version}-{suffix}.{archive_ext}"
    url = f"https://nodejs.org/dist/{version}/{archive_name}"
    folder_name = f"node-{version}-{suffix}"

    TOOLS_DIR.mkdir(parents=True, exist_ok=True)
    archive_path = TOOLS_DIR / archive_name
    part_path = TOOLS_DIR / (archive_name + ".part")

    say(f"[Node.js] Скачиваю portable Node.js LTS {version} ({suffix})…")
    say(f"          {url}")

    request = urllib.request.Request(url, headers={"User-Agent": "TeamPulse-Launcher/1.0"})
    with urllib.request.urlopen(request, timeout=120) as response, open(part_path, "wb") as out:
        shutil.copyfileobj(response, out)

    part_path.replace(archive_path)

    say("[Node.js] Распаковываю архив…")
    if archive_ext == "zip":
        with zipfile.ZipFile(archive_path) as archive:
            archive.extractall(TOOLS_DIR)
    else:
        with tarfile.open(archive_path, "r:*") as archive:
            archive.extractall(TOOLS_DIR)

    try:
        archive_path.unlink()
    except OSError:
        pass

    folder = TOOLS_DIR / folder_name
    exe = folder / ("node.exe" if os.name == "nt" else "bin/node")
    if not exe.exists():
        raise RuntimeError(f"После распаковки не найден {exe}. Удалите папку .tools и попробуйте снова.")

    return folder


def resolve_node() -> tuple[str, str, dict[str, str], Path | None]:
    """
    Возвращает пути к node и npm, окружение для запуска и папку portable Node
    (или None, если используется системный Node.js).
    """
    env = os.environ.copy()
    node, npm, major = find_system_node()

    if node and npm and major is not None and major >= MIN_NODE_MAJOR:
        say(f"[Node.js] Использую установленный Node.js v{major}.")
        return node, npm, env, None

    if node and major is not None and major < MIN_NODE_MAJOR:
        say(f"[Node.js] Установленный Node.js v{major} устарел (нужен {MIN_NODE_MAJOR}+).")
    elif not node:
        say("[Node.js] Node.js не найден в системе.")
    else:
        say("[Node.js] Системный npm не найден.")

    portable = find_portable_node()
    if portable is None:
        portable = download_portable_node()
    else:
        say(f"[Node.js] Использую portable Node.js из {portable.relative_to(ROOT)}.")

    if os.name == "nt":
        node_path = portable / "node.exe"
        npm_path = portable / "npm.cmd"
    else:
        node_path = portable / "bin" / "node"
        npm_path = portable / "bin" / "npm"

    if not node_path.exists() or not npm_path.exists():
        raise RuntimeError("Portable Node.js повреждён. Удалите папку .tools и запустите start.py снова.")

    # Добавляем portable Node в начало PATH, чтобы npm находил node и свои модули.
    env["PATH"] = str(node_path.parent) + os.pathsep + env.get("PATH", "")
    if os.name != "nt":
        try:
            node_path.chmod(0o755)
            npm_path.chmod(0o755)
        except OSError:
            pass

    return str(node_path), str(npm_path), env, portable


def run_command(args: list[str], env: dict[str, str], capture: bool = False) -> subprocess.CompletedProcess:
    """Запускает команду в папке проекта. В Windows корректно работает с .cmd-файлами."""
    use_shell = os.name == "nt"
    command: list[str] | str = subprocess.list2cmdline(args) if use_shell else args

    return subprocess.run(
        command,
        cwd=str(ROOT),
        env=env,
        shell=use_shell,
        capture_output=capture,
        text=True,
        encoding="utf-8" if capture else None,
        errors="replace" if capture else None,
        check=False,
    )


def ensure_dependencies(npm: str, env: dict[str, str], reinstall: bool = False) -> None:
    """Устанавливает npm-зависимости, если их ещё нет или запрошена переустановка."""
    node_modules = ROOT / "node_modules"
    vite_bin = node_modules / "vite" / "bin" / "vite.js"

    if node_modules.exists() and vite_bin.exists() and not reinstall:
        return

    say()
    say("[Зависимости] Устанавливаю пакеты через npm install (это может занять 1–3 минуты)…")
    result = run_command([npm, "install"], env)

    if result.returncode != 0:
        raise RuntimeError(
            "Не удалось установить зависимости. Проверьте подключение к интернету, "
            "удалите папку node_modules и запустите start.py снова."
        )

    say("[Зависимости] Готово.")


def is_port_busy(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.6)
        return sock.connect_ex(("127.0.0.1", port)) == 0


def get_lan_ip() -> str | None:
    """Определяет локальный IP компьютера в сети (без отправки пакетов)."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.settimeout(0.5)
        sock.connect(("8.8.8.8", 80))
        ip = sock.getsockname()[0]
        if ip and not ip.startswith("127."):
            return ip
    except OSError:
        pass
    finally:
        sock.close()

    try:
        ip = socket.gethostbyname(socket.gethostname())
        if ip and not ip.startswith("127."):
            return ip
    except OSError:
        pass
    return None


def print_banner(lan_ip: str | None) -> None:
    line = "=" * 64
    say()
    say(line)
    say("  TeamPulse — система мониторинга и координации сотрудников")
    say(line)
    say(f"  На этом компьютере : {LOCAL_URL}")
    if lan_ip:
        say(f"  С других устройств : http://{lan_ip}:{PORT}")
        say("  (телефон, планшет и другой ПК должны быть в той же Wi-Fi/локальной сети)")
    else:
        say("  С других устройств : определите IP командой ipconfig / ifconfig")
    say()
    say("  Сервер слушает 0.0.0.0:5173 — все сетевые интерфейсы.")
    say("  Если с другого устройства не открывается — разрешите Node.js")
    say("  в брандмауэре Windows (частная сеть) или добавьте правило для порта 5173.")
    say()
    say("  Остановить сервер: Ctrl + C")
    say("  Данные хранятся локально в браузере (localStorage).")
    say(line)
    say()


def open_browser_when_ready(enabled: bool) -> None:
    if not enabled:
        return

    def worker() -> None:
        deadline = time.time() + 60
        while time.time() < deadline:
            if is_port_busy(PORT):
                try:
                    webbrowser.open(LOCAL_URL)
                except Exception:
                    pass
                return
            time.sleep(0.5)

    threading.Thread(target=worker, daemon=True).start()


def main() -> int:
    enable_utf8_console()

    parser = argparse.ArgumentParser(description="Запуск TeamPulse одной командой")
    parser.add_argument("--no-browser", action="store_true", help="не открывать браузер автоматически")
    parser.add_argument("--reinstall", action="store_true", help="переустановить npm-зависимости")
    args = parser.parse_args()

    say("Запуск TeamPulse…")

    if sys.version_info < (3, 8):
        say("Ошибка: нужен Python 3.8 или новее. Скачайте с https://www.python.org/downloads/")
        return 1

    if not (ROOT / "package.json").exists():
        say(f"Ошибка: рядом со start.py не найден package.json ({ROOT}).")
        say("Положите start.py в корневую папку проекта MonitoringApp и запустите снова.")
        return 1

    if is_port_busy(PORT):
        lan_ip = get_lan_ip()
        say(f"Порт {PORT} уже занят. Возможно, сайт уже запущен:")
        say(f"  {LOCAL_URL}")
        if lan_ip:
            say(f"  http://{lan_ip}:{PORT}")
        say("Если это не ваш сервер — закройте программу, занимающую порт 5173, и повторите запуск.")
        return 1

    env = os.environ.copy()

    try:
        _node, npm, env, _portable = resolve_node()
    except Exception as exc:
        say()
        say(f"Ошибка подготовки Node.js: {exc}")
        say("Что делать: установите Node.js 20 LTS с https://nodejs.org/ (кнопка LTS),")
        say("перезапустите терминал и снова выполните: python start.py")
        return 1

    try:
        ensure_dependencies(npm, env, reinstall=args.reinstall)
    except Exception as exc:
        say()
        say(f"Ошибка: {exc}")
        return 1

    lan_ip = get_lan_ip()
    print_banner(lan_ip)
    open_browser_when_ready(not args.no_browser)

    try:
        result = run_command([npm, "run", "dev"], env)
        return result.returncode
    except KeyboardInterrupt:
        say()
        say("Сервер остановлен. До встречи!")
        return 0
    except Exception as exc:
        say()
        say(f"Не удалось запустить сервер: {exc}")
        say("Попробуйте вручную: npm install, затем npm run dev")
        return 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("\nОстановлено.")
        raise SystemExit(0)
