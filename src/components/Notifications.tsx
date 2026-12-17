import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  BellOff,
  CalendarClock,
  CheckCheck,
  ChevronRight,
} from 'lucide-react'
import { UPCOMING_DAYS } from '../constants'
import { useAppData } from '../store/AppDataContext'
import type { Task } from '../types'
import { addDays, formatDueLabel, todayISO } from '../utils/date'

/** Уведомления о просроченных и приближающихся задачах в шапке. */
export function Notifications() {
  const { tasks, employees } = useAppData()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function handleClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const { overdue, upcoming } = useMemo(() => {
    const activeTasks = tasks.filter((task) => task.status !== 'done')
    const today = todayISO()
    const threshold = addDays(today, UPCOMING_DAYS)

    return {
      overdue: activeTasks
        .filter((task) => task.dueDate < today)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      upcoming: activeTasks
        .filter((task) => task.dueDate >= today && task.dueDate <= threshold)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    }
  }, [tasks])

  const employeeName = (task: Task) =>
    employees.find((employee) => employee.id === task.assigneeId)?.fullName ??
    'Сотрудник не найден'

  const total = overdue.length + upcoming.length

  return (
    <div className="notifications" ref={rootRef}>
      <button
        type="button"
        className={`icon-button ${open ? 'icon-button--active' : ''}`}
        onClick={() => setOpen((current) => !current)}
        aria-label={`Уведомления: ${total}`}
        aria-expanded={open}
      >
        <Bell size={19} />
        {total > 0 && <span className="notification-badge">{total > 9 ? '9+' : total}</span>}
      </button>

      {open && (
        <div className="notification-panel" role="dialog" aria-label="Уведомления">
          <div className="notification-panel__header">
            <div>
              <h3>Уведомления</h3>
              <p>{total > 0 ? `${total} требуют внимания` : 'Всё под контролем'}</p>
            </div>
            <span className="notification-panel__icon">
              <Bell size={18} />
            </span>
          </div>

          <div className="notification-panel__body">
            {total === 0 && (
              <div className="notification-empty">
                <span>
                  <BellOff size={22} />
                </span>
                <strong>Новых уведомлений нет</strong>
                <p>Просроченных и срочных задач сейчас нет.</p>
              </div>
            )}

            {overdue.length > 0 && (
              <section className="notification-group">
                <div className="notification-group__title">
                  <span className="notification-dot notification-dot--danger" />
                  Просроченные
                  <span>{overdue.length}</span>
                </div>
                {overdue.slice(0, 4).map((task) => (
                  <Link
                    key={task.id}
                    to="/tasks"
                    className="notification-item"
                    onClick={() => setOpen(false)}
                  >
                    <span className="notification-item__icon notification-item__icon--danger">
                      <AlertTriangle size={16} />
                    </span>
                    <span className="notification-item__content">
                      <strong>{task.title}</strong>
                      <small>{employeeName(task)}</small>
                      <em>{formatDueLabel(task.dueDate)}</em>
                    </span>
                  </Link>
                ))}
              </section>
            )}

            {upcoming.length > 0 && (
              <section className="notification-group">
                <div className="notification-group__title">
                  <span className="notification-dot notification-dot--warning" />
                  Приближается срок
                  <span>{upcoming.length}</span>
                </div>
                {upcoming.slice(0, 5).map((task) => (
                  <Link
                    key={task.id}
                    to="/tasks"
                    className="notification-item"
                    onClick={() => setOpen(false)}
                  >
                    <span className="notification-item__icon notification-item__icon--warning">
                      <CalendarClock size={16} />
                    </span>
                    <span className="notification-item__content">
                      <strong>{task.title}</strong>
                      <small>{employeeName(task)}</small>
                      <em>{formatDueLabel(task.dueDate)}</em>
                    </span>
                  </Link>
                ))}
              </section>
            )}
          </div>

          <Link
            to="/tasks"
            className="notification-panel__footer"
            onClick={() => setOpen(false)}
          >
            <CheckCheck size={17} />
            Открыть доску задач
            <ChevronRight size={16} />
          </Link>
        </div>
      )}
    </div>
  )
}
