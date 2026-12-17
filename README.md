<p align="center">
  <img src="docs/assets/banner.svg" alt="TeamPulse — информационная система мониторинга и координации деятельности сотрудников" width="100%">
</p>

<p align="center">
  <a href="#1-быстрый-старт"><kbd>🚀 Запуск</kbd></a>
  <a href="#2-архитектура"><kbd>🏗 Архитектура</kbd></a>
  <a href="#3-экраны-и-маршруты"><kbd>🖥 Экраны</kbd></a>
  <a href="#4-карта-файлов"><kbd>🗂 Файлы</kbd></a>
  <a href="#8-логика-и-формулы"><kbd>🧮 Формулы</kbd></a>
  <a href="#11-как-чинить-и-дорабатывать"><kbd>🛠 Что где менять</kbd></a>
  <a href="#12-запуск-startpy-и-ссылки"><kbd>💻 start.py</kbd></a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white">
  <img alt="localStorage" src="https://img.shields.io/badge/данные-localStorage-10b981">
  <img alt="Python" src="https://img.shields.io/badge/запуск-Python%203.8%2B-3776ab?logo=python&logoColor=white">
  <img alt="Без бэкенда" src="https://img.shields.io/badge/бэкенд-не%20нужен-6366f1">
</p>

**TeamPulse** — веб-приложение для мониторинга и координации работы сотрудников: сотрудники, канбан-задачи, диаграмма Ганта, учёт времени, отчёты и дашборд. Всё работает **в браузере без бэкенда**, данные хранятся в `localStorage`, интерфейс на русском, есть светлая/тёмная темы и адаптив под ПК, планшет и телефон.

| Параметр | Значение |
|---|---|
| Экранов | 6 (`/`, `/employees`, `/tasks`, `/gantt`, `/time`, `/reports`) |
| Данные | `localStorage` → `monitoring-app-data-v1`, тема → `monitoring-theme` |
| Стартовые данные | 8 сотрудников, 20 задач, 15 записей времени |
| Стек | React 19, TypeScript 5.7, Vite 6, React Router 7, Recharts, Lucide |
| Запуск | `python start.py` (Python 3.8+); Node.js скачивается автоматически |
| Адрес | `http://localhost:5173` и `http://<LAN-IP>:5173` |

---

## 1. Быстрый старт

> Нужен только **Python 3.8+**. Node.js, зависимости и браузер скрипт подготовит сам.

```bash
# Windows: двойной клик по start.bat или в терминале
start.bat

# macOS / Linux
chmod +x start.sh && ./start.sh

# Любая ОС
python start.py
```

| Флаг | Что делает |
|---|---|
| `python start.py` | Проверяет окружение, ставит зависимости при необходимости, печатает адреса, запускает Vite и открывает браузер |
| `python start.py --no-browser` | То же, но без автооткрытия браузера |
| `python start.py --reinstall` | Переустанавливает npm-зависимости перед запуском |
| `python start.py --help` | Показывает справку |

**Ручной запуск (если Node.js уже установлен):**

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc -b && vite build → dist/
npm run preview  # предпросмотр сборки на :4173
```

Подробности про баннер, ссылки и troubleshooting — в [разделе 12](#12-запуск-startpy-и-ссылки).

---

## 2. Архитектура

<p align="center">
  <img src="docs/assets/architecture.svg" alt="Анимационная схема архитектуры TeamPulse" width="100%">
</p>

```mermaid
flowchart LR
  subgraph Browser["🌐 Браузер"]
    direction TB
    PAGES["6 экранов<br/>src/pages/*.tsx"] --> COMP["Компоненты<br/>src/components/*.tsx"]
    COMP --> CTX["AppDataContext<br/>CRUD + export/replace"]
    CTX --> HOOK["useLocalStorageState"]
    HOOK --> LS[("localStorage<br/>monitoring-app-data-v1")]
    PAGES -. "фильтры, формы" .-> UTILS["utils/<br/>date · format · metrics · backup · csv"]
  end

  PY["start.py / start.bat / start.sh"] --> NODE["Node.js 18+<br/>системный или portable в .tools"]
  NODE --> VITE["Vite dev server<br/>0.0.0.0:5173"]
  VITE --> Browser
```

**Поток одного действия:**

```mermaid
sequenceDiagram
  autonumber
  actor U as Пользователь
  participant P as Экран (Tasks.tsx)
  participant C as AppDataContext
  participant H as useLocalStorageState
  participant L as localStorage
  U->>P: Перетащил карточку в «Завершено»
  P->>C: moveTask(taskId, 'done')
  C->>C: normalizeProgress → 100<br/>completedAt = сегодня
  C->>H: setData(next)
  H->>L: setItem('monitoring-app-data-v1', JSON)
  Note over L,H: В других вкладках срабатывает событие storage
  H-->>P: новый state → ререндер всех экранов
```

**Ключевые принципы:**

- `App.tsx` оборачивает приложение в `BrowserRouter` → `AppDataProvider` → `ToastProvider`; маршруты рендерятся внутри `Layout` (сайдбар + шапка + `<Outlet />` + подвал).
- Экраны не хранят копии данных: они читают `employees`, `tasks`, `timeEntries` из `useAppData()` и вызывают методы контекста.
- Любое изменение состояния автоматически сериализуется в `localStorage`; при загрузке данные проверяются `isValidAppData` и при повреждении заменяются начальными.
- `useLocalStorageState` слушает событие `storage` и синхронизирует состояние между вкладками одного браузера.
- Бэкенда, сети и БД нет: всё выполняется в браузере, экспорт — через `Blob` + `<a download>`.

---

## 3. Экраны и маршруты

| Маршрут | Файл страницы | Что на экране | Где менять |
|---|---|---|---|
| `/` | `src/pages/Dashboard.tsx` | Hero-панель с приветствием и кольцом выполнения, 4 метрики, 3 графика (статусы, загрузка, выполнено за 7 дней), 5 ближайших дедлайнов | расчёты — в `useMemo` внутри `Dashboard`; графики — `components/Charts.tsx`; стили — `styles/dashboard.css` |
| `/employees` | `src/pages/Employees.tsx` | Тулбар (поиск, отдел, «Добавить сотрудника»), таблица `EmployeeTable`, модалка `EmployeeModal`, подтверждение удаления | форма и валидация — `EmployeeModal` в том же файле; строка таблицы — `components/EmployeeTable.tsx`; стили — `styles/employees.css`, `ui.css` |
| `/tasks` | `src/pages/Tasks.tsx` | Тулбар (поиск, исполнитель, приоритет, срок, «Создать задачу»), 4 колонки канбана, карточки `TaskCard`, модалка `TaskModal` с дублированием | фильтры и drag-and-drop — `Tasks`; карточка — `components/TaskCard.tsx`; стили — `styles/tasks.css` |
| `/gantt` | `src/pages/Gantt.tsx` | План-график: легенда, статистика, фильтры отдел/сотрудник, шкала дней, полосы задач, линия «сегодня» | `DAY_WIDTH = 44`, `MAX_GANTT_DAYS = 120` и расчёт в `useMemo`; стили — `styles/gantt.css` |
| `/time` | `src/pages/TimeTracking.tsx` | Слева журнал трудозатрат (итог, среднее, экспорт CSV, фильтр, таблица), справа форма списания часов | форма и валидация — `handleSubmit`; экспорт — `handleExport`; стили — `styles/time-reports.css` |
| `/reports` | `src/pages/Reports.tsx` | Фильтры периода (пресеты + даты), отдела и сотрудника, сводные карточки, таблица, экспорт CSV, состояния ошибок/пустоты | `applyPreset`, `resetFilters`, `report` в `useMemo`, `handleExport`; стили — `styles/time-reports.css` |
| `*` | `src/App.tsx` | Редирект на `/` | `<Route path="*" element={<Navigate to="/" replace />} />` |

**Что видно на каждом экране подробнее:**

| Экран | Блоки и элементы | Основные CSS-классы |
|---|---|---|
| Дашборд | Приветствие (`Доброе утро/Добрый день/Добрый вечер`), прогресс-кольцо, 4 метрики, `CompletionChart`, `StatusChart`, `WorkloadChart`, список дедлайнов | `.hero-panel`, `.progress-ring`, `.metrics-grid`, `.metric-card`, `.chart-card`, `.deadlines-card`, `.deadline-item` |
| Сотрудники | Поиск по ФИО/должности/e-mail/отделу, фильтр отдела, чипы «N отделов» и «Средняя загрузка», таблица с аватаром, e-mail, отделом, активными задачами, полосой загрузки, действиями | `.page-toolbar`, `.search-field`, `.employee-table`, `.workload-bar`, `.workload--high/medium/low`, `.task-count-badge` |
| Задачи | 4 колонки: «К выполнению», «В процессе», «На проверке», «Завершено»; карточка: приоритет, прогресс, исполнитель, срок, предупреждение «Срок истёк», select статуса для планшетов/телефонов; сортировка внутри колонки: приоритет ↓, затем срок ↑ | `.page-toolbar--tasks`, `.kanban-board`, `.kanban-column`, `.kanban-column--drag-over`, `.task-card`, `.task-card--dragging`, `.task-card--overdue`, `.task-card__status-mobile` |
| Гант | Группа на сотрудника, строки задач, шкала с месяцами/днями/выходными, полосы с процентом прогресса, красные просроченные, конфликтующие с иконкой слияния и предупреждением | `.gantt-scroll`, `.gantt-table`, `.gantt-bar`, `.gantt-bar--overdue`, `.gantt-bar--conflict`, `.gantt-today-line`, `.gantt-flag--danger`, `.gantt-flag--warning` |
| Учёт времени | Итог `N ч`, «Среднее: N ч», «Экспорт CSV», фильтр по сотруднику, строки с сотрудником/отделом, задачей, датой, часами, комментарием, удалением; форма: сотрудник, задача, дата, часы, комментарий | `.time-layout`, `.time-table-card`, `.time-table`, `.time-form-card`, `.time-form`, `.summary-chip` |
| Отчёты | Кнопки-пресеты «Этот месяц», «30 дней», «Квартал»; поля «Период с/по», «Отдел», «Сотрудник»; «Сбросить»; 4 сводные карточки; таблица из 6 столбцов; «Экспорт в CSV» | `.report-filters`, `.preset-button--active`, `.report-summary`, `.report-table`, `.report-pill--success/danger`, `.hide-tablet` |

> [!NOTE]
> В интерфейсе **нет** кнопки сброса демо-данных и подписи «Локальные данные»; в подвале — `TeamPulse · данные хранятся локально в браузере`. Начальные данные создаются только при первом запуске или при повреждённом/отсутствующем `localStorage`.

---

## 4. Карта файлов

### Корень проекта

| Файл | Назначение |
|---|---|
| `start.py` | Кроссплатформенный лаунчер: Python 3.8+, проверка порта 5173, поиск/скачивание Node.js LTS в `.tools`, `npm install`, баннер с адресами, запуск Vite, автооткрытие браузера |
| `start.bat` | Windows-обёртка: `py -3 start.py %*`, иначе `python start.py %*`; при ошибке `pause` |
| `start.sh` | macOS/Linux-обёртка: `python3 start.py "$@"`, иначе `python start.py "$@"` |
| `index.html` | Точка входа Vite, `lang="ru"`, meta, заголовок, инлайн-скрипт ранней установки темы из `monitoring-theme` / `prefers-color-scheme` до загрузки React |
| `vite.config.ts` | Плагин React; сервер `0.0.0.0:5173` и `preview` `0.0.0.0:4173`, оба `strictPort: true` |
| `package.json` | Скрипты `dev`, `start`, `build`, `preview`; зависимости React 19, React Router 7, Recharts, Lucide; dev-зависимости Vite 6, TypeScript 5.7 |
| `package-lock.json` | Зафиксированные версии зависимостей |
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | Настройки TypeScript для проекта, приложения и Node-конфига |
| `.gitignore` | Исключает `node_modules`, `dist`, `dist-ssr`, `.vite`, `.tools`, логи, `__pycache__`, `*.pyc` и др. |
| `README.md` | Эта документация |
| `docs/assets/banner.svg` | Анимированный SVG-баннер для README |
| `docs/assets/architecture.svg` | Анимированная SVG-схема архитектуры |

### `src/` — верхний уровень

| Файл | Назначение |
|---|---|
| `main.tsx` | Монтирует `<App />` в `#root`, подключает `index.css` |
| `App.tsx` | `BrowserRouter` → `AppDataProvider` → `ToastProvider` → `Routes`; все маршруты и редирект `*` → `/` |
| `index.css` | Импортирует CSS в строгом порядке: `base` → `layout` → `ui` → экраны → `responsive` (последним!) |
| `constants.ts` | `STORAGE_KEY`, `APP_DATA_VERSION = 1`, `THEME_KEY`, `UPCOMING_DAYS = 3`, `MAX_WORKLOAD_POINTS = 6`, `DEPARTMENTS` (6 отделов), `TASK_STATUSES`, `TASK_STATUS_META` (подписи/цвета), `TASK_PRIORITIES`, `TASK_PRIORITY_META` (подписи/цвета/веса 1; 1.5; 2; 3), `AVATAR_COLORS` |
| `types.ts` | Типы `Employee`, `Task`, `TimeEntry`, `AppData`, `EmployeeInput`, `TaskInput`, `TimeEntryInput`, `TaskStatus`, `TaskPriority` |
| `vite-env.d.ts` | Ссылка на типы Vite |

### `src/pages/` — экраны

| Файл | Экспорт | Внутренние части |
|---|---|---|
| `Dashboard.tsx` | `Dashboard` | `useMemo` со всей сводкой; приветствие по часу; `Link` на `/tasks` |
| `Employees.tsx` | `Employees` | `EmployeeModal` (форма, валидация), поиск/фильтр, `averageLoad`, подтверждение удаления с перечислением связанных задач и записей |
| `Tasks.tsx` | `Tasks` | `PROGRESS_BOUNDS`, `progressForStatus`, `defaultProgress`, `TaskModal`, фильтры, drag-and-drop, `handleDuplicate`, `TaskCard` |
| `Gantt.tsx` | `Gantt` | `DAY_WIDTH`, `MAX_GANTT_DAYS`, `TimelineCells`, расчёт диапазона/конфликтов/позиций полос |
| `TimeTracking.tsx` | `TimeTracking` | Форма с автосинхронизацией выбранного сотрудника и его задач, `entries`, `totalHours`, `averageHours`, `handleExport` |
| `Reports.tsx` | `Reports` | `Preset`, `ReportRow`, `formatAverage`, `applyPreset`, `resetFilters`, `periodError`, `handleExport` |

### `src/components/` — переиспользуемый UI

| Файл | Экспорты | Роль |
|---|---|---|
| `Layout.tsx` | `Layout` | Каркас: `Sidebar`, оверлей при открытом меню на телефоне, `Header`, `<main class="page"><Outlet /></main>`, подвал; при смене `pathname` закрывает меню и плавно скроллит вверх |
| `Sidebar.tsx` | `Sidebar` | Логотип, `NAV_ITEMS` (6 ссылок), закрытие, «Экспорт данных» и «Импорт данных» (скрытый `input[type=file]`, лимит 5 МБ), `ConfirmDialog` импорта |
| `Header.tsx` | `Header` | `PAGE_META` (заголовок/подзаголовок по пути), дата, кнопка темы, `Notifications`, профиль «Администратор / Руководитель» |
| `Notifications.tsx` | `Notifications` | Колокольчик с бейджем (до `9+`), панель: группы «Просроченные» (до 4) и «Приближается срок» (до 5), закрытие по `Escape`, клику вне и по выбору; ссылки ведут на `/tasks` |
| `Modal.tsx` | `Modal`, `ConfirmDialog` | Портал в `body`, затемнение, закрытие по `Escape`/клику по фону, блокировка скролла, размеры `sm/md/lg`; `ConfirmDialog` — опасное подтверждение |
| `Toast.tsx` | `ToastProvider`, `useToast` | Очередь уведомлений (`success`/`error`/`info`), автоскрытие через 3,6 с, `aria-live="polite"` |
| `TaskCard.tsx` | `TaskCard` | Карточка задачи: приоритет, меню действий, заголовок-кнопка, описание, исполнитель, срок, просрочка, прогресс-бар, select статуса для тач-устройств; `draggable` |
| `EmployeeTable.tsx` | `EmployeeTable` | Таблица сотрудников с расчётом активных задач и загрузки, кнопками редактирования/удаления |
| `Charts.tsx` | `WorkloadChart`, `StatusChart`, `CompletionChart` | Графики Recharts: горизонтальные столбцы загрузки, кольцевая диаграмма статусов, линейный график выполнения за 7 дней |
| `Avatar.tsx` | `Avatar` | Круг с инициалами; цвета `xs/sm/md/lg/xl`, по умолчанию `md` |
| `EmptyState.tsx` | `EmptyState` | Заглушка `icon + title + description + action` для пустых таблиц, колонок и ошибок |

### `src/store/`, `src/hooks/`, `src/data/`

| Файл | Назначение |
|---|---|
| `store/AppDataContext.tsx` | `AppDataProvider`, `useAppData`; методы `addEmployee`, `updateEmployee`, `deleteEmployee`, `addTask`, `updateTask`, `moveTask`, `deleteTask`, `addTimeEntry`, `deleteTimeEntry`, `exportData`, `replaceData`; `createId`, `normalizeProgress`; каскадное удаление; цвет нового сотрудника из `AVATAR_COLORS` по индексу |
| `hooks/useLocalStorageState.ts` | `useState` + чтение/валидация/запись в `localStorage` + синхронизация по событию `storage`; при отсутствии/повреждении данных вызывает `initialValue()` и сохраняет его |
| `hooks/useTheme.ts` | Тема `light/dark`: начальное значение из `document.documentElement.dataset.theme`, `monitoring-theme` или `prefers-color-scheme`; `toggleTheme`; запись в `localStorage` и `colorScheme` |
| `data/mockData.ts` | `createSeedData()`: 6 отделов, 8 сотрудников (`emp-1`…`emp-8`), 20 задач (`task-1`…`task-20`), 15 записей времени; даты генерируются относительно текущего дня |

### `src/utils/`

| Файл | Функции | Где используется |
|---|---|---|
| `date.ts` | `formatISODate`, `parseISODate`, `todayISO`, `addDays`, `diffInDays`, `formatShortDate`, `formatDateWithYear`, `formatWeekdayShort`, `formatMonthShort`, `isWeekend`, `eachDay` (до 370 дней), `lastNDays`, `isTaskOverdue`, `isTaskLate`, `formatDueLabel`, `startOfMonthISO`, `endOfMonthISO`, `startOfQuarterISO`, `endOfQuarterISO`, `formatDateTime` | все экраны, `backup.ts`, `mockData.ts`, уведомления |
| `format.ts` | `pluralize`, `formatHours`, `getInitials`, `getShortName`, `clampPercent` | таблицы, карточки, формы, графики |
| `metrics.ts` | `getActiveTasks`, `calculateWorkload`, `findConflictingTaskIds`, `averageCompletionDays` | дашборд, сотрудники, Гант, отчёты |
| `backup.ts` | `isValidAppData`, `buildBackup`, `downloadBackup`, `parseBackup` | `AppDataContext` (валидация при чтении), `Sidebar` (экспорт/импорт) |
| `csv.ts` | `downloadCsv(filename, headers, rows)` | `TimeTracking`, `Reports` |

### `src/styles/` — стили

| Файл | За что отвечает |
|---|---|
| `base.css` | CSS-переменные светлой и тёмной тем (`:root`, `[data-theme]`), reset, фон, скроллбары, фокус, `prefers-reduced-motion`, `@keyframes` |
| `layout.css` | Каркас: `.sidebar` (264 px), `.app-main` (`margin-left: 264px`), `.page`, `.app-footer`, `.app-header`, `.profile`, `.notification-*`, уведомления, тосты |
| `ui.css` | Общие компоненты: кнопки (`.button--primary/secondary/danger/sm/...`), поля (`.field`, `.search-field`, `.select-control`), таблицы (`.table-card`, `.data-table`, `.table-scroll`), бейджи, фильтры, чипы, прогресс-бары, модалки, формы, пустые состояния |
| `dashboard.css` | Hero-панель, метрики, сетка графиков, дедлайны |
| `employees.css` | Специфика таблицы сотрудников и загрузки |
| `tasks.css` | Канбан-доска, колонки, карточки, drag-состояния, select статуса |
| `gantt.css` | Диаграмма Ганта: таблица, шкала, полосы, конфликты, просрочки, линия «сегодня», легенда |
| `time-reports.css` | Раскладка учёта времени и отчётов, таблицы, пресеты, сводные карточки |
| `responsive.css` | Все медиазапросы; подключается последним, чтобы перекрывать базовые стили |

---

## 5. Данные и хранилище

### Модель данных (`src/types.ts`)

```ts
type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done'
type TaskPriority = 'low' | 'medium' | 'high' | 'critical'

interface Employee {
  id: string; fullName: string; position: string; department: string
  email: string; phone: string; color: string; createdAt: string
}

interface Task {
  id: string; title: string; description: string; assigneeId: string
  status: TaskStatus; priority: TaskPriority
  startDate: string   // YYYY-MM-DD
  dueDate: string     // YYYY-MM-DD
  progress: number    // 0–100
  createdAt: string
  completedAt?: string // только у завершённых
  tags: string[]
}

interface TimeEntry {
  id: string; employeeId: string; taskId: string
  date: string; hours: number; comment: string; createdAt: string
}

interface AppData {
  version: number        // APP_DATA_VERSION = 1
  employees: Employee[]
  tasks: Task[]
  timeEntries: TimeEntry[]
  seededAt: string       // при валидации может отсутствовать
}
```

### Ключи и правила

| Ключ | Содержимое | Когда пишется |
|---|---|---|
| `monitoring-app-data-v1` | JSON объекта `AppData` | при каждом изменении состояния и при первичном заполнении |
| `monitoring-theme` | `'light'` или `'dark'` | при переключении темы (также читается инлайн-скриптом в `index.html`) |

- **Версия:** `APP_DATA_VERSION = 1` в `constants.ts`; при несовпадении версии `isValidAppData` возвращает `false` → данные заменяются начальными. При изменении структуры увеличьте версию и при необходимости миграцию не забудьте.
- **Валидация (`isValidAppData`):** проверяет типы всех полей, диапазон `progress` 0–100, `hours > 0`, допустимые статусы/приоритеты, уникальность `id` в каждой коллекции, существование исполнителя у задачи и существование сотрудника и задачи у записи времени.
- **Создание ID:** `createId(prefix)` использует `crypto.randomUUID()` с fallback `prefix-<timestamp>-<random>`.
- **Каскады:** удаление сотрудника удаляет его задачи и записи времени; удаление задачи удаляет её записи времени. Подтверждения показывают количество связанных записей.
- **Цвет нового сотрудника:** выбирается из `AVATAR_COLORS` по количеству уже существующих сотрудников.
- **Стартовые данные:** `createSeedData()` вызывается только если в `localStorage` нет валидной записи. Чтобы вернуться к ним вручную, удалите ключ `monitoring-app-data-v1` в DevTools → Application → Local Storage и перезагрузите страницу (сначала сделайте экспорт, если данные нужны).

### Резервная копия

```json
{
  "app": "teampulse",
  "version": 1,
  "exportedAt": "2026-12-17T13:00:00.000Z",
  "data": { "version": 1, "employees": [], "tasks": [], "timeEntries": [], "seededAt": "…" }
}
```

- Экспорт: `downloadBackup` → `teampulse-backup-YYYY-MM-DD.json`, форматированный JSON, `Blob` + ссылка; тост `Резервная копия сохранена: <имя>`.
- Импорт: кнопка вызывает скрытый `input[type=file]` (`accept=".json,application/json"`), лимит **5 МБ**. `parseBackup` принимает обёртку `{ app: 'teampulse', version: 1, data }` или «сырой» `AppData` (после `isValidAppData`).
- Ошибки импорта показываются тостом, данные не меняются. Успех — `ConfirmDialog` «Импортировать резервную копию?» с количеством записей в файле и предупреждением о замене; после подтверждения `replaceData(next)` и тост `Данные восстановлены из резервной копии`.

<details>
<summary><b>Тексты ошибок импорта (backup.ts)</b></summary>

| Ситуация | Сообщение |
|---|---|
| Не JSON | `Не удалось прочитать файл: это не корректный JSON.` |
| Обёртка с другой версией | `Версия резервной копии не поддерживается (ожидается v1).` |
| Структура/ссылки не прошли проверку | `Файл повреждён или создан в другой версии приложения. Проверьте структуру данных.` |
| Не обёртка и не валидный `AppData` | `Файл не похож на резервную копию TeamPulse. Выберите JSON, сохранённый кнопкой «Экспорт данных».` |
| Файл > 5 МБ | `Файл больше 5 МБ — это не похоже на резервную копию TeamPulse` |

</details>

---

## 6. Компоненты: кто за что отвечает

| Компонент | Где используется | Ключевое поведение |
|---|---|---|
| `Layout` | `App.tsx` | `sidebarOpen` локально; клик по оверлею/ссылке закрывает меню; `window.scrollTo({ top: 0, behavior: 'smooth' })` при смене маршрута |
| `Sidebar` | `Layout` | `NAV_ITEMS`: `/` (Дашборд, `end: true`), `/employees`, `/tasks`, `/gantt`, `/time`, `/reports`. В футере только экспорт/импорт; `handleExport` → `downloadBackup(exportData())`; импорт читает `file.text()`, валидирует и кладёт в `pendingImport`; `MAX_BACKUP_SIZE = 5 * 1024 * 1024` |
| `Header` | `Layout` | Мета страницы по `pathname`; кнопка меню видна только на мобильных; дата `Intl.DateTimeFormat('ru-RU')`; переключатель темы; профиль-заглушка |
| `Notifications` | `Header` | `overdue`: активные с `dueDate < today`; `upcoming`: активные с `today ≤ dueDate ≤ today + UPCOMING_DAYS`. Слушает `mousedown` вне `rootRef` и `keydown Escape` |
| `Modal` | формы, импорт, подтверждения | `createPortal(..., document.body)`; закрытие по `Escape` и `mousedown` на `.modal-backdrop`; сохраняет/восстанавливает `document.body.style.overflow` |
| `ConfirmDialog` | удаление сотрудника/задачи/записи, импорт | Кнопки «Отмена» и «Удалить» (или `confirmLabel`), красная `.button--danger`; вызывает `onConfirm()` и `onClose()` |
| `Toast` | `App` | `notify(message, type = 'success')`; тост живёт 3600 мс; контейнер `.toast-stack` |
| `TaskCard` | `Tasks` | `draggable`; `onDragStart` кладёт `task.id` в `dataTransfer`; `onDragEnd` очищает состояние; select статуса отображается при `max-width: 1024px` или `hover: none` |
| `EmployeeTable` | `Employees` | Активные задачи = не `done`; загрузка через `calculateWorkload`; порог классов: ≥ 85 `workload--high`, ≥ 65 `workload--medium`, иначе `workload--low` |
| `Charts` | `Dashboard` | `WorkloadChart`: 0–100 %, цвета ≥ 85 `#ef4444`, ≥ 65 `#f59e0b`, иначе `#6366f1`; `StatusChart` — пончик по статусам; `CompletionChart` — линия за 7 дней |
| `Avatar` | везде | Инициалы через `getInitials` (первые 2 слова); размеры `xs`, `sm`, `md`, `lg`, `xl` |
| `EmptyState` | таблицы, колонки, отчёты, формы | `icon`, `title`, `description`, `action` |

---

## 7. Стили, темы, адаптивность, анимации

### Темы

- Токены: `base.css` → `:root, :root[data-theme='light']` и `:root[data-theme='dark']` (фоны, поверхности, текст, границы, `primary`, `success`, `warning`, `danger`, `info`, `hero-gradient`, тени, `chart-grid`, `ring`).
- Стартовая тема применяется инлайн-скриптом в `index.html` до первой отрисовки: `localStorage['monitoring-theme']` → `prefers-color-scheme` → `light`.
- `useTheme` синхронизирует `dataset.theme`, `style.colorScheme` и `localStorage`. Кнопка в `Header` меняет иконку `Moon/Sun` и `aria-label`.

### Адаптивность (`src/styles/responsive.css`)

| Диапазон / условие | Что происходит |
|---|---|
| `> 1180 px` | Десктоп: сайдбар 264 px с подписями, 4 колонки метрик, 4 колонки канбана, фильтры отчёта в одну строку |
| `761–1180 px` | Планшет: сайдбар 84 px только с иконками, контент сдвигается на 84 px; часть сеток перестраивается |
| `≤ 1280 px` | Канбан в 2 колонки; у колонок ограничена высота |
| `≤ 1320 px` | Учёт времени в одну колонку, форма поднимается над журналом (`order: -1`) |
| `≤ 1040 px` | Фильтры отчёта в 2 колонки |
| `≤ 1024 px` | Скрываются столбцы `.hide-tablet` (например, «Отдел» в отчёте); показывается select статуса на карточках |
| `≤ 980 px` | Метрики в 2 колонки |
| `≤ 900 px` | Скрывается дата в шапке; сводка отчёта в 2 колонки |
| `≤ 760 px` | Мобильный режим: сайдбар 264 px выезжает слева (`translateX(-105%)` → `0` по `.sidebar--open`), появляется оверлей и кнопка закрытия; канбан в 1 колонку; страницы без горизонтальной прокрутки |
| `≤ 600 px` | Фильтры отчёта в 1 колонку |
| `≤ 560 px` | Метрики и сводка отчёта в 1 колонку, поля формы времени в столбик |
| `≤ 400 px` | Дополнительные мелкие правки отступов/шрифтов |
| `(hover: none)` | Select статуса на карточках виден независимо от ширины |

### Анимации

| Где | Что |
|---|---|
| `base.css` | `@keyframes fadeIn`, `modalIn`, `popIn`, `toastIn`, `pageIn`, `barGrow`, `pulseDot`; при `prefers-reduced-motion: reduce` все анимации и переходы отключаются |
| `layout.css` | `.page` — `pageIn` (появление страницы); `.sidebar` — плавные `width/transform`; `.modal-backdrop`/`.modal` — `fadeIn`/`modalIn`; `.toast` — `toastIn`; `.notifications` панель — `popIn` |
| Контент | Прогресс-бары и полосы Ганта растут через `barGrow`/`transition`; интерактивные элементы имеют hover/active-переходы |
| README | Анимированные SVG в `docs/assets/banner.svg` и `docs/assets/architecture.svg` (пульсация, бегущие пунктиры и точки, растущие столбцы); Mermaid-диаграммы в этом файле |

---

## 8. Логика и формулы

| Что | Формула / правило | Файл |
|---|---|---|
| Просроченная задача | `status !== 'done' && dueDate < todayISO()` | `utils/date.ts` |
| Просрочка в отчёте (`isTaskLate`) | завершённые: `completedAt > dueDate`; незавершённые: `dueDate < today` | `utils/date.ts` |
| Активные задачи | `assigneeId === employeeId && status !== 'done'` | `utils/metrics.ts` |
| Загрузка сотрудника | `clampPercent(Σ весов активных задач / 6 * 100)`; веса: low 1, medium 1.5, high 2, critical 3 | `utils/metrics.ts` |
| Прогресс выполнения (дашборд) | `tasks.length ? Math.round(done / total * 100) : 0` | `pages/Dashboard.tsx` |
| Выполнено за неделю | `done` и `completedAt` в `[today − 6 дней; today]` | `pages/Dashboard.tsx` |
| Ближайшие дедлайны | активные с `dueDate >= today`, сортировка по сроку, первые 5 | `pages/Dashboard.tsx` |
| Уведомления | активные с `dueDate < today`; активные с `today ≤ dueDate ≤ today + 3` | `components/Notifications.tsx` |
| Прогресс по статусу | `todo` 0–20; `in_progress` 25–80; `review` 75–95; `done` = 100; значение округляется и ограничивается диапазоном | `store/AppDataContext.tsx`, `pages/Tasks.tsx` |
| Прогресс по умолчанию | `todo` 0, `in_progress` 25, `review` 75, `done` 100 | `pages/Tasks.tsx` |
| Завершение задачи | при статусе `done` ставится `completedAt = сегодня` (если ещё не было); при выходе из `done` поле очищается | `store/AppDataContext.tsx` |
| Сортировка в колонке | приоритет по весу ↓, затем `dueDate` ↑ | `pages/Tasks.tsx` |
| Пересечение задач (Гант) | один сотрудник и `start1 <= due2 && start2 <= due1`; обе задачи в `conflicts` | `utils/metrics.ts` |
| Диапазон Ганта | `min(startDate) − 2 дня` … `max(dueDate) + 2 дня`; не более 120 дней; ширина дня 44 px | `pages/Gantt.tsx` |
| Период в отчёте | задачи сотрудника с `from <= dueDate <= to`; при `from > to` или пустых датах — ошибка | `pages/Reports.tsx` |
| Среднее время выполнения | по завершённым задачам: среднее `max(0, round((completedAt − startDate) / день))`, округление до 1 знака; если завершённых нет — `null` → `—` | `utils/metrics.ts`, `pages/Reports.tsx` |
| Пресеты отчёта | «Этот месяц»: начало–конец месяца; «30 дней»: `today − 29 … today`; «Квартал»: начало–конец квартала | `pages/Reports.tsx` |
| Учёт времени | `0 < часы ≤ 24`, дата ≤ сегодня, часы округляются до десятых: `Math.round(h * 10) / 10`; итог и среднее — по отфильтрованным записям | `pages/TimeTracking.tsx` |
| Сортировка журнала | `date` ↓, затем `createdAt` ↓ | `pages/TimeTracking.tsx` |
| Цвета загрузки | ≥ 85 % — красный, ≥ 65 % — янтарный, иначе индиго (в таблице — классы `workload--high/medium/low`) | `Charts.tsx`, `EmployeeTable.tsx` |

---

## 9. Валидация и ошибки

| Где | Правила | Сообщения |
|---|---|---|
| `EmployeeModal` (`Employees.tsx`, `noValidate`) | ФИО после `trim` и схлопывания пробелов ≥ 3 символов; должность не пустая; e-mail по `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` и в нижнем регистре; телефон необязателен | `Укажите ФИО сотрудника (минимум 3 символа).` · `Укажите должность сотрудника.` · `Введите корректный e-mail, например name@company.ru.` |
| `TaskModal` (`Tasks.tsx`, `noValidate`) | Название после `trim` ≥ 3 символов; исполнитель выбран; даты начала и срока заполнены; срок ≥ даты начала; прогресс в диапазоне статуса | `Название задачи должно содержать минимум 3 символа.` · `Выберите исполнителя. Если сотрудников ещё нет, сначала добавьте их.` · `Укажите дату начала и плановый срок выполнения.` · `Срок выполнения не может быть раньше даты начала.` |
| `TimeTracking` (`noValidate`) | Есть сотрудник и задача; дата заполнена и не в будущем; часы — конечное число `> 0` и `≤ 24` | `Сначала выберите сотрудника.` · `У выбранного сотрудника нет задач. Назначьте ему задачу на доске.` · `Укажите дату выполнения работ.` · `Нельзя списать часы на будущую дату.` · `Количество часов должно быть больше нуля.` · `За одну запись можно списать не более 24 часов.` |
| `Reports` | `!from || !to || from > to` → `periodError`; экспорт и сводка скрыты, таблица заменена `EmptyState` | `Дата начала периода не может быть позже даты окончания.` + кнопка «Выбрать текущий месяц» |
| Импорт резервной копии | см. раздел 5 | тосты об ошибках, данные не меняются |
| Пустые состояния | нет сотрудников/задач/записей/подходящих фильтров | `EmptyState` с кнопкой сброса фильтров или перехода к созданию |

Все ошибки форм выводятся в `<p class="form-error" role="alert">`; поля с ошибкой не теряют введённые значения, модалка остаётся открытой.

---

## 10. Экспорт, импорт, CSV

| Действие | Где кнопка | Функция | Файл |
|---|---|---|---|
| Экспорт всей базы | Сайдбар → «Экспорт данных» | `downloadBackup(exportData())` | `utils/backup.ts` |
| Импорт базы | Сайдбар → «Импорт данных» | `parseBackup` → подтверждение → `replaceData` | `utils/backup.ts`, `Sidebar.tsx` |
| Экспорт журнала времени | «Учёт времени» → «Экспорт CSV» | `downloadCsv('zhurnal-vremeni-YYYY-MM-DD.csv', …)` | `TimeTracking.tsx` |
| Экспорт отчёта | «Отчёты» → «Экспорт в CSV» (неактивна при ошибке периода или пустой таблице) | `downloadCsv('otchet-<from>-<to>.csv', …)` | `Reports.tsx` |

**Формат CSV (`utils/csv.ts`):** UTF-8 с BOM (`\uFEFF`), разделитель `;`, строки через `CRLF`, значения с `;`, `"`, `\n`, `\r` оборачиваются в кавычки, внутренние кавычки удваиваются. Дробные числа — с запятой (Excel RU).

| CSV | Колонки |
|---|---|
| Журнал времени | `Сотрудник; Отдел; Задача; Дата; Часы; Комментарий` — экспортируются текущие отфильтрованные записи; часы в формате `2,5`; если сотрудник/задача не найдены — `Сотрудник удалён` / `Задача удалена` |
| Отчёт | `Сотрудник; Должность; Отдел; Задач всего; Выполнено; Просрочено; Среднее время выполнения (дней)` — `—` вместо среднего, если завершённых задач нет |

---

## 11. Как чинить и дорабатывать

| Задача | Где менять |
|---|---|
| Поменять заголовок/подзаголовок экрана | `src/components/Header.tsx` → `PAGE_META` |
| Добавить/переименовать пункт меню | `src/components/Sidebar.tsx` → `NAV_ITEMS` (не забудьте `end: true` для `/`) |
| Поменять текст подвала | `src/components/Layout.tsx` → `<footer className="app-footer">` |
| Изменить стартовые данные | `src/data/mockData.ts` → `createSeedData()` |
| Изменить формулу загрузки/пересечений/среднего | `src/utils/metrics.ts` |
| Изменить правило просрочки/формат дат | `src/utils/date.ts` |
| Изменить расчёты дашборда | `src/pages/Dashboard.tsx` (блок `dashboard = useMemo(...)`) |
| Изменить отчёт/пресеты/фильтры | `src/pages/Reports.tsx` (`report`, `applyPreset`, `resetFilters`, `handleExport`) |
| Изменить колонки/фильтры задач, drag-and-drop | `src/pages/Tasks.tsx`; карточка — `src/components/TaskCard.tsx` |
| Изменить диаграмму Ганта | `src/pages/Gantt.tsx` (`DAY_WIDTH`, `MAX_GANTT_DAYS`, `useMemo`), `src/styles/gantt.css` |
| Изменить цвета/токены темы | `src/styles/base.css` (`:root`, `[data-theme='dark']`); цвета графиков — `Charts.tsx`, `constants.ts` |
| Добавить поле в задачу/сотрудника/запись | `types.ts` → форма и валидация на экране → отображение → `handleDuplicate` (для задачи) → `mockData.ts` при необходимости → `isValidAppData` в `backup.ts` → при несовместимости поднять `APP_DATA_VERSION` |
| Добавить новую страницу | создать `src/pages/NewPage.tsx` → маршрут в `App.tsx` → пункт в `Sidebar.tsx` → мета в `Header.tsx` → стили (импорт в `index.css`, медиа — в `responsive.css`) |
| Изменить адаптив/меню | `src/styles/layout.css` (база), `src/styles/responsive.css` (брейкпоинты), `Layout.tsx` (оверлей), `Sidebar.tsx` |
| Добавить экспорт CSV | использовать `downloadCsv` из `src/utils/csv.ts` |
| Понять, почему не сохраняются данные | `src/hooks/useLocalStorageState.ts`, `src/store/AppDataContext.tsx`, `isValidAppData` в `src/utils/backup.ts`; проверьте ключ `monitoring-app-data-v1` в DevTools |
| Почему задача не перетаскивается | проверьте `draggable` и обработчики в `TaskCard.tsx` → `handleDragStart/Over`/`Drop` в `Tasks.tsx` → `moveTask` в `AppDataContext.tsx` → `normalizeProgress` |
| Почему не открывается с другого устройства | `vite.config.ts` (`host: '0.0.0.0'`, `port: 5173`), брандмауэр, IP в баннере `start.py` |

**Порядок импорта CSS важен:** `src/index.css` подключает `responsive.css` последним; новые базовые стили добавляйте до него, иначе медиазапросы могут не перекрыть их.

---

## 12. Запуск: `start.py` и ссылки

### Что делает скрипт

1. Проверяет Python 3.8+ и наличие `package.json` рядом со скриптом.
2. Проверяет, свободен ли порт `5173`; если занят — печатает адреса уже запущенного приложения и выходит с кодом `1`.
3. Ищет системные `node` и `npm` (нужна мажорная версия ≥ 18). Если Node.js нет или он старее — ищет portable-версию в `.tools/node-*`, а если её нет, узнаёт актуальную LTS-версию на `https://nodejs.org/dist/index.json`, скачивает архив под ОС (`win-x64`, `win-arm64`, macOS, Linux x64/arm64), распаковывает в `.tools` и добавляет его `bin` в начало `PATH`. Имя папки portable-версии в текущей сборке — `node-v26.15.0-win-x64`.
4. Если нет `node_modules/vite/bin/vite.js` или передан `--reinstall` — выполняет `npm install`.
5. Печатает баннер и запускает `npm run dev` (`vite --host 0.0.0.0`), не забирая терминал — вывод Vite идёт следом.
6. Если не передан `--no-browser`, фоновый поток до 60 секунд проверяет порт `5173` и при готовности открывает `http://localhost:5173` в браузере по умолчанию.

### Баннер и кликабельные ссылки

```text
================================================================
  TeamPulse — система мониторинга и координации сотрудников
================================================================
  На этом компьютере : http://localhost:5173
  С других устройств : http://192.168.31.15:5173
  (телефон, планшет и другой ПК должны быть в той же Wi-Fi/локальной сети)

  Сервер слушает 0.0.0.0:5173 — все сетевые интерфейсы.
  Если с другого устройства не открывается — разрешите Node.js
  в брандмауэре Windows (частная сеть) или добавьте правило для порта 5173.

  Остановить сервер: Ctrl + C
  Данные хранятся локально в браузере (localStorage).
================================================================
```

- Это **обычный текст, напечатанный через `print`**, а не HTML-ссылки. Терминал сам распознаёт `http://…`: в Windows Terminal, PowerShell 7, VS Code, терминалах macOS/Linux обычно работает `Ctrl + клик` (иногда `Cmd + клик` или обычный клик). Если терминал не поддерживает — выделите адрес и вставьте в браузер.
- `http://localhost:5173` — для этого компьютера; `http://<LAN-IP>:5173` — для других устройств в той же сети. IP определяется через UDP-сокет к `8.8.8.8:80` без отправки данных, fallback — IP из имени хоста; если не определился, выводится подсказка про `ipconfig` / `ifconfig`.
- Сразу после баннера идёт вывод самого Vite (`Local`, `Network`) — это уже не текст `start.py`.
- Автооткрытие браузера всегда использует `http://localhost:5173`.
- Скрипт переключает stdout/stderr на UTF-8 (`reconfigure`), поэтому русский текст корректен и в перенаправленном выводе.

### Если не работает

| Проблема | Решение |
|---|---|
| `Порт 5173 уже занят` | Если сайт уже открыт — пользуйтесь; иначе закройте процесс на порте 5173 (`npx kill-port 5173`, диспетчер задач или `lsof -i :5173`) |
| С телефона не открывается | Одна Wi-Fi/локальная сеть; разрешить Node.js в брандмауэре Windows (частная сеть) или входящий TCP 5173 |
| Нет интернета при первом запуске | Portable Node.js и `npm install` требуют сеть; альтернатива — установить Node.js 20 LTS и выполнить `npm install` вручную |
| Сломан portable Node.js | Удалить `.tools` и запустить `start.py` снова |
| Старый Python | Установить Python 3.8+ |
| `npm install` упал | Проверить сеть, удалить `node_modules`, повторить или `python start.py --reinstall` |

---

## 13. Проверка и тесты

**Сборка:** `npm run build` проходит без ошибок (`tsc -b` + `vite build`). Ожидаемое предупреждение Vite — основной JS-чанк больше 500 КБ; это не ошибка.

| Блок | Что проверено |
|---|---|
| Сотрудники | Поиск, фильтр отдела, пустые состояния; добавление, валидация, редактирование, сохранение после перезагрузки; удаление с каскадом задач и записей времени |
| Задачи | Фильтр по сроку (просроченные / сегодня / 7 дней / все); валидация названия и срока; создание в выбранном статусе с нормализацией прогресса; дублирование `«… (копия)»`; drag-and-drop (`status → todo`, прогресс 25 → 20, очистка drag-классов, тост); смена статуса через select (`done` → `progress = 100`, `completedAt`, возврат в `review` → 95 и просрочка); редактирование и удаление с каскадом |
| Учёт времени | Валидация 0 ч, > 24 ч, будущей даты; добавление 2,5 ч, пересчёт итога/среднего, первая строка; фильтр по сотруднику; удаление; CSV (BOM, `;`, 3 строки, экранирование `;` и кавычек) |
| Гант | 8 групп / 22 полосы на тестовых данных; конфликты, просрочки, легенда, статистика, линия «сегодня»; фильтры отдела/сотрудника и сброс сотрудника при смене отдела |
| Отчёты | Значения по умолчанию и пресеты; фильтры отдел/сотрудник; скрытие «Отдела» на планшете; некорректный период (ошибка, нет сводки, экспорт отключён, кнопка исправления); CSV (BOM, `;`, 9 строк) |
| Уведомления и тема | Бейдж 6 (1 просрочка + 5 приближающихся), группы и элементы, закрытие по `Escape` и клику вне, переход на `/tasks`; тема сохраняется в `monitoring-theme` после перезагрузки |
| Резервные копии | Экспорт `teampulse-backup-ГГГГ-ММ-ДД.json` (8 сотрудников, 22 задачи, 15 записей в тесте); отклонение не-JSON, чужой версии и битой ссылки без изменения данных; импорт валидной изменённой копии с подтверждением и заменой |
| Адаптивность (headless Chrome CDP) | Мобильный `390×844`: нет переполнения по X на всех 6 экранах, метрики/фильтры в 1 колонку, бургер открывает меню (`left = 0`, ширина 280 px), оверлей и закрытие работают, в футере только экспорт/импорт; десктоп `1440×900`: сайдбар 264 px, 4 метрики, 4 колонки канбана, тулбар в одну строку, 6 столбцов отчёта |
| Лаунчер | `--help`; занятый порт (адреса + код 1); полный запуск без системного Node.js: скачивание portable LTS в `.tools`, баннер с localhost и LAN-адресом, HTTP 200 |

---

## 14. Ограничения

- Нет бэкенда, авторизации, общей БД и синхронизации между устройствами/пользователями: данные живут только в `localStorage` конкретного браузера и профиля.
- Очистка данных сайта в браузере удаляет всё; в приватном режиме некоторых браузеров сохранение после закрытия окна не гарантируется.
- Поле `tags` у задачи хранится, валидируется, копируется при дублировании и участвует в бэкапе, но **не редактируется** в текущем интерфейсе.
- Для доступа с другого устройства может понадобиться разрешение брандмауэра.
- При ручном `npm run dev` без `start.py` нужен установленный Node.js 18+.
- Основной JS-чанк больше 500 КБ; при необходимости можно добавить ленивую загрузку страниц (`React.lazy`) или ручное разбиение чанков в `vite.config.ts`.
