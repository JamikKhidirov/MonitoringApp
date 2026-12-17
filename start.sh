#!/usr/bin/env bash
# Запуск TeamPulse на macOS / Linux: ./start.sh
set -e
cd "$(dirname "$0")"

if command -v python3 >/dev/null 2>&1; then
  python3 start.py "$@"
elif command -v python >/dev/null 2>&1; then
  python start.py "$@"
else
  echo "Python не найден. Установите Python 3.8+ с https://www.python.org/downloads/"
  exit 1
fi
