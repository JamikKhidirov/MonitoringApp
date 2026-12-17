import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  TrendingUp,
  Users,
} from 'lucide-react'
import { CompletionChart, StatusChart, WorkloadChart } from '../components/Charts'
import type { CompletionDatum, StatusDatum, WorkloadDatum } from '../components/Charts'
import { TASK_STATUSES, TASK_STATUS_META } from '../constants'
import { useAppData } from '../store/AppDataContext'
import {
  addDays,
  formatDueLabel,
  formatShortDate,
  isTaskOverdue,
  lastNDays,
  todayISO,
} from '../utils/date'
import { calculateWorkload, getActiveTasks } from '../utils/metrics'
import { pluralize } from '../utils/format'

/** Главная страница: ключевые метрики, графики и ближайшие дедлайны. */
export function Dashboard() {
  const { employees, tasks } = useAppData()

  const dashboard = useMemo(() => {
    const today = todayISO()
    const weekStart = addDays(today, -6)
    const activeTasks = tasks.filter((task) => task.status !== 'done')
    const inProgress = tasks.filter((task) => task.status === 'in_progress')
    const overdue = tasks.filter(isTaskOverdue)
    const completedWeek = tasks.filter(
      (task) =>
        task.status === 'done' &&
        Boolean(task.completedAt) &&
        task.completedAt! >= weekStart &&
        task.completedAt! <= today,
    )
    const doneTasks = tasks.filter((task) => task.status === 'done')
    const completionRate =
      tasks.length > 0 ? Math.round((doneTasks.length / tasks.length) * 100) : 0

    const workload: WorkloadDatum[] = employees
      .map((employee) => ({
        id: employee.id,
        name: employee.fullName,
        load: calculateWorkload(employee.id, tasks),
        activeTasks: getActiveTasks(employee.id, tasks).length,
      }))
      .sort((a, b) => b.load - a.load)

    const statuses: StatusDatum[] = TASK_STATUSES.map((status) => ({
      status,
      name: TASK_STATUS_META[status].label,
      value: tasks.filter((task) => task.status === status).length,
      color: TASK_STATUS_META[status].color,
    }))

    const completion: CompletionDatum[] = lastNDays(7, today).map((date) => ({
      date,
      label: formatShortDate(date),
      value: tasks.filter(
        (task) => task.status === 'done' && task.completedAt === date,
      ).length,
    }))

    const upcoming = activeTasks
      .filter((task) => task.dueDate >= today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5)

    return {
      activeTasks,
      inProgress,
      overdue,
      completedWeek,
      completionRate,
      workload,
      statuses,
      completion,
      upcoming,
      doneTasks,
    }
  }, [employees, tasks])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер'

  return (
    <div className="dashboard">
      <section className="hero-panel">
        <div className="hero-panel__content">
          <span className="eyebrow">Сводка на сегодня</span>
          <h2>{greeting}! Команда под контролем.</h2>
          <p>
            В работе {dashboard.activeTasks.length}{' '}
            {pluralize(dashboard.activeTasks.length, ['задача', 'задачи', 'задач'])}
            {dashboard.overdue.length > 0
              ? `, ${dashboard.overdue.length} ${pluralize(
                  dashboard.overdue.length,
                  ['просрочена', 'просрочены', 'просрочено'],
                )}.`
              : ', просроченных задач нет.'}
          </p>
          <Link to="/tasks" className="hero-panel__link">
            Перейти к задачам
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="hero-panel__progress">
          <div
            className="progress-ring"
            style={{
              background: `conic-gradient(#ffffff ${dashboard.completionRate * 3.6}deg, rgba(255, 255, 255, 0.2) 0deg)`,
            }}
          >
            <div className="progress-ring__inner">
              <strong>{dashboard.completionRate}%</strong>
              <span>выполнено</span>
            </div>
          </div>
          <small>
            {dashboard.doneTasks.length} из {tasks.length}{' '}
            {pluralize(tasks.length, ['задачи', 'задач', 'задач'])}
          </small>
        </div>
      </section>

      <section className="metrics-grid" aria-label="Ключевые показатели">
        <article className="metric-card metric-card--indigo">
          <div className="metric-card__head">
            <span className="metric-card__icon">
              <Users size={21} />
            </span>
            <span className="metric-card__tag">Команда</span>
          </div>
          <strong className="metric-card__value">{employees.length}</strong>
          <span className="metric-card__label">Всего сотрудников</span>
          <p className="metric-card__hint">
            {new Set(employees.map((employee) => employee.department)).size}{' '}
            {pluralize(
              new Set(employees.map((employee) => employee.department)).size,
              ['отдел', 'отдела', 'отделов'],
            )}{' '}
            в структуре
          </p>
        </article>

        <article className="metric-card metric-card--blue">
          <div className="metric-card__head">
            <span className="metric-card__icon">
              <ClipboardList size={21} />
            </span>
            <span className="metric-card__tag">В работе</span>
          </div>
          <strong className="metric-card__value">{dashboard.inProgress.length}</strong>
          <span className="metric-card__label">Задач в процессе</span>
          <p className="metric-card__hint">
            {dashboard.activeTasks.length} активных из {tasks.length}
          </p>
        </article>

        <article className="metric-card metric-card--red">
          <div className="metric-card__head">
            <span className="metric-card__icon">
              <AlertTriangle size={21} />
            </span>
            <span className="metric-card__tag">Внимание</span>
          </div>
          <strong className="metric-card__value">{dashboard.overdue.length}</strong>
          <span className="metric-card__label">Просрочено</span>
          <p className="metric-card__hint">
            {dashboard.overdue.length > 0
              ? 'Требуют внимания руководителя'
              : 'Все задачи в графике'}
          </p>
        </article>

        <article className="metric-card metric-card--green">
          <div className="metric-card__head">
            <span className="metric-card__icon">
              <CheckCircle2 size={21} />
            </span>
            <span className="metric-card__tag">Результат</span>
          </div>
          <strong className="metric-card__value">{dashboard.completedWeek.length}</strong>
          <span className="metric-card__label">Выполнено за неделю</span>
          <p className="metric-card__hint">
            <TrendingUp size={14} />
            {dashboard.completionRate}% всех задач закрыто
          </p>
        </article>
      </section>

      <section className="dashboard-charts">
        <article className="card chart-card chart-card--workload">
          <header className="card-header">
            <div>
              <h3>Загрузка сотрудников</h3>
              <p>С учётом приоритетов активных задач</p>
            </div>
            <div className="legend-inline" aria-hidden="true">
              <span>
                <i style={{ background: '#6366f1' }} />
                Норма
              </span>
              <span>
                <i style={{ background: '#f59e0b' }} />
                Высокая
              </span>
              <span>
                <i style={{ background: '#ef4444' }} />
                Критичная
              </span>
            </div>
          </header>
          {dashboard.workload.length > 0 ? (
            <WorkloadChart data={dashboard.workload} />
          ) : (
            <div className="chart-empty">Добавьте сотрудников, чтобы увидеть загрузку</div>
          )}
        </article>

        <article className="card chart-card chart-card--status">
          <header className="card-header">
            <div>
              <h3>Статусы задач</h3>
              <p>Распределение по этапам работы</p>
            </div>
          </header>
          <StatusChart data={dashboard.statuses} total={tasks.length} />
        </article>

        <article className="card chart-card chart-card--line">
          <header className="card-header">
            <div>
              <h3>Динамика выполнения</h3>
              <p>Количество завершённых задач за последние 7 дней</p>
            </div>
            <span className="card-header__badge">7 дней</span>
          </header>
          <CompletionChart data={dashboard.completion} />
        </article>

        <article className="card deadlines-card">
          <header className="card-header">
            <div>
              <h3>Ближайшие дедлайны</h3>
              <p>Активные задачи по сроку</p>
            </div>
            <CalendarClock size={19} className="card-header__icon" />
          </header>

          <div className="deadlines-list">
            {dashboard.upcoming.length === 0 && (
              <p className="deadlines-empty">Ближайших дедлайнов нет</p>
            )}

            {dashboard.upcoming.map((task) => {
              const employee = employees.find(
                (item) => item.id === task.assigneeId,
              )
              return (
                <Link to="/tasks" className="deadline-item" key={task.id}>
                  <span
                    className="deadline-item__dot"
                    style={{ backgroundColor: TASK_STATUS_META[task.status].color }}
                  />
                  <span className="deadline-item__content">
                    <strong>{task.title}</strong>
                    <small>{employee?.fullName ?? 'Без исполнителя'}</small>
                  </span>
                  <span className="deadline-item__date">
                    {formatShortDate(task.dueDate)}
                    <em>{formatDueLabel(task.dueDate)}</em>
                  </span>
                </Link>
              )
            })}
          </div>

          <Link to="/tasks" className="card-link">
            Все задачи
            <ArrowRight size={15} />
          </Link>
        </article>
      </section>
    </div>
  )
}
