import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Activity,
  CalendarRange,
  ClipboardList,
  Clock3,
  Download,
  LayoutDashboard,
  PieChart,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { useAppData } from '../store/AppDataContext'
import type { AppData } from '../types'
import { downloadBackup, parseBackup } from '../utils/backup'
import { pluralize } from '../utils/format'
import { ConfirmDialog } from './Modal'
import { useToast } from './Toast'

const NAV_ITEMS = [
  { to: '/', label: 'Дашборд', icon: LayoutDashboard, end: true },
  { to: '/employees', label: 'Сотрудники', icon: Users },
  { to: '/tasks', label: 'Задачи', icon: ClipboardList },
  { to: '/gantt', label: 'Диаграмма Ганта', icon: CalendarRange },
  { to: '/time', label: 'Учёт времени', icon: Clock3 },
  { to: '/reports', label: 'Отчёты', icon: PieChart },
]

const MAX_BACKUP_SIZE = 5 * 1024 * 1024

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

/** Боковое меню. На планшете сворачивается до иконок, на телефоне открывается поверх страницы. */
export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { employees, tasks, timeEntries, exportData, replaceData } = useAppData()
  const { notify } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)

  function handleExport() {
    try {
      const filename = downloadBackup(exportData())
      notify(`Резервная копия сохранена: ${filename}`)
    } catch {
      notify('Не удалось сохранить резервную копию', 'error')
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Сбрасываем значение, чтобы можно было повторно выбрать тот же файл.
    event.target.value = ''
    if (!file) return

    if (file.size > MAX_BACKUP_SIZE) {
      notify('Файл больше 5 МБ — это не похоже на резервную копию TeamPulse', 'error')
      return
    }

    try {
      const text = await file.text()
      const imported = parseBackup(text)
      setPendingImport(imported)
    } catch (error) {
      notify(
        error instanceof Error ? error.message : 'Не удалось импортировать файл',
        'error',
      )
    }
  }

  const pendingSummary = pendingImport
    ? `${pendingImport.employees.length} ${pluralize(
        pendingImport.employees.length,
        ['сотрудник', 'сотрудника', 'сотрудников'],
      )}, ${pendingImport.tasks.length} ${pluralize(
        pendingImport.tasks.length,
        ['задача', 'задачи', 'задач'],
      )} и ${pendingImport.timeEntries.length} ${pluralize(
        pendingImport.timeEntries.length,
        ['запись', 'записи', 'записей'],
      )} времени`
    : ''

  return (
    <>
      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <span className="brand-mark" aria-hidden="true">
            <Activity size={22} />
          </span>
          <span className="brand-text">
            <strong>TeamPulse</strong>
            <small>координация команды</small>
          </span>
          <button
            type="button"
            className="sidebar__close icon-button"
            onClick={onClose}
            aria-label="Закрыть меню"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar__section-label">Рабочее пространство</div>

        <nav className="sidebar__nav" aria-label="Основная навигация">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              onClick={onClose}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link--active' : ''}`
              }
            >
              <Icon className="nav-link__icon" size={20} />
              <span className="nav-link__label">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__footer">
          <button
            type="button"
            className="nav-link sidebar__action"
            onClick={handleExport}
            title="Скачать резервную копию данных (JSON)"
          >
            <Download className="nav-link__icon" size={20} />
            <span className="nav-link__label">Экспорт данных</span>
          </button>
          <button
            type="button"
            className="nav-link sidebar__action"
            onClick={() => fileInputRef.current?.click()}
            title="Загрузить данные из резервной копии (JSON)"
          >
            <Upload className="nav-link__icon" size={20} />
            <span className="nav-link__label">Импорт данных</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={handleFileChange}
            aria-label="Файл резервной копии"
          />
        </div>
      </aside>

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="Импортировать резервную копию?"
        message={
          pendingImport
            ? `Текущие данные (${employees.length} сотрудников, ${tasks.length} задач, ${timeEntries.length} записей времени) будут заменены. В файле: ${pendingSummary}. Действие нельзя отменить — при необходимости сначала сделайте экспорт.`
            : ''
        }
        confirmLabel="Импортировать"
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (!pendingImport) return
          replaceData(pendingImport)
          notify('Данные восстановлены из резервной копии')
          setPendingImport(null)
        }}
      />
    </>
  )
}
