import { useLocation } from 'react-router-dom'
import { CalendarDays, Menu, Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { Avatar } from './Avatar'
import { Notifications } from './Notifications'

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Дашборд', subtitle: 'Ключевые показатели команды' },
  '/employees': { title: 'Сотрудники', subtitle: 'Команда и распределение нагрузки' },
  '/tasks': { title: 'Задачи', subtitle: 'Канбан-доска и контроль сроков' },
  '/gantt': { title: 'Диаграмма Ганта', subtitle: 'Временная шкала работ' },
  '/time': { title: 'Учёт времени', subtitle: 'Трудозатраты по задачам' },
  '/reports': { title: 'Отчёты', subtitle: 'Аналитика эффективности' },
}

interface HeaderProps {
  onMenuClick: () => void
}

/** Верхняя панель: заголовок страницы, дата, уведомления, тема и профиль. */
export function Header({ onMenuClick }: HeaderProps) {
  const { pathname } = useLocation()
  const { theme, toggleTheme } = useTheme()
  const meta = PAGE_META[pathname] ?? PAGE_META['/']

  const dateLabel = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  })
    .format(new Date())
    .replace('.', '')

  return (
    <header className="app-header">
      <div className="app-header__left">
        <button
          type="button"
          className="icon-button app-header__menu"
          onClick={onMenuClick}
          aria-label="Открыть меню"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1>{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>
      </div>

      <div className="app-header__right">
        <span className="header-date">
          <CalendarDays size={16} />
          {dateLabel}
        </span>

        <button
          type="button"
          className="icon-button"
          onClick={toggleTheme}
          aria-label={theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'}
          title={theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
        >
          {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
        </button>

        <Notifications />

        <span className="header-divider" />

        <div className="profile">
          <Avatar name="Администратор" color="#6366f1" size="md" />
          <div className="profile__text">
            <strong>Администратор</strong>
            <span>Руководитель</span>
          </div>
        </div>
      </div>
    </header>
  )
}
