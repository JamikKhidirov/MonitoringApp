import { Fragment, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarRange,
  ClipboardList,
  GitMerge,
} from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { Avatar } from '../components/Avatar'
import { TASK_STATUS_META, TASK_STATUSES } from '../constants'
import { useAppData } from '../store/AppDataContext'
import type { Employee, Task } from '../types'
import {
  addDays,
  diffInDays,
  eachDay,
  formatDateWithYear,
  formatMonthShort,
  formatShortDate,
  formatWeekdayShort,
  isTaskOverdue,
  isWeekend,
  todayISO,
} from '../utils/date'
import { findConflictingTaskIds } from '../utils/metrics'
import { pluralize } from '../utils/format'

const DAY_WIDTH = 44
/** Ограничение длины шкалы, чтобы «бесконечные» задачи не создавали десятки тысяч ячеек. */
const MAX_GANTT_DAYS = 120

interface TimelineCellsProps {
  days: string[]
}

function TimelineCells({ days }: TimelineCellsProps) {
  return (
    <>
      {days.map((day) => (
        <span
          key={day}
          className={`gantt-cell ${isWeekend(day) ? 'gantt-cell--weekend' : ''} ${
            day === todayISO() ? 'gantt-cell--today' : ''
          }`}
        />
      ))}
    </>
  )
}

/** Диаграмма Ганта: временная шкала задач по сотрудникам с пересечениями и просрочками. */
export function Gantt() {
  const { tasks, employees } = useAppData()
  const [department, setDepartment] = useState('all')
  const [assignee, setAssignee] = useState('all')

  const departments = useMemo(() => {
    const fromEmployees = employees.map((employee) => employee.department)
    return Array.from(new Set(fromEmployees))
  }, [employees])

  const departmentEmployees = useMemo(
    () =>
      employees.filter(
        (employee) => department === 'all' || employee.department === department,
      ),
    [employees, department],
  )

  const gantt = useMemo(() => {
    const selectedEmployees = departmentEmployees.filter(
      (employee) => assignee === 'all' || employee.id === assignee,
    )
    const selectedIds = new Set(selectedEmployees.map((employee) => employee.id))
    const scopedTasks = tasks.filter((task) => selectedIds.has(task.assigneeId))

    if (scopedTasks.length === 0) {
      return {
        days: [] as string[],
        rangeStart: '',
        rangeEnd: '',
        groups: [] as Array<{
          employee: Employee
          tasks: Task[]
          workload: number
        }>,
        todayLeft: null as number | null,
        conflicts: new Set<string>(),
        overdueCount: 0,
        truncated: false,
      }
    }

    const today = todayISO()
    const earliestStart = scopedTasks
      .map((task) => task.startDate)
      .sort()[0]
    const latestDue = scopedTasks
      .map((task) => task.dueDate)
      .sort()
      .at(-1) as string

    const rangeStart = addDays(earliestStart, -2)
    let rangeEnd = addDays(latestDue, 2)
    let truncated = false

    if (diffInDays(rangeStart, rangeEnd) + 1 > MAX_GANTT_DAYS) {
      rangeEnd = addDays(rangeStart, MAX_GANTT_DAYS - 1)
      truncated = true
    }

    const days = eachDay(rangeStart, rangeEnd)
    const conflicts = findConflictingTaskIds(scopedTasks)
    const todayIndex = diffInDays(rangeStart, today)
    const todayLeft =
      todayIndex >= 0 && todayIndex < days.length
        ? todayIndex * DAY_WIDTH + DAY_WIDTH / 2
        : null

    const groups = selectedEmployees
      .map((employee) => {
        const employeeTasks = scopedTasks
          .filter((task) => task.assigneeId === employee.id)
          .sort(
            (a, b) =>
              a.startDate.localeCompare(b.startDate) ||
              a.dueDate.localeCompare(b.dueDate),
          )

        return {
          employee,
          tasks: employeeTasks,
          workload: employeeTasks.length,
        }
      })
      .filter((group) => group.tasks.length > 0)
      .sort((a, b) => {
        const dateA = a.tasks[0]?.startDate ?? ''
        const dateB = b.tasks[0]?.startDate ?? ''
        return dateA.localeCompare(dateB)
      })

    return {
      days,
      rangeStart,
      rangeEnd,
      groups,
      todayLeft,
      conflicts,
      overdueCount: scopedTasks.filter(isTaskOverdue).length,
      truncated,
    }
  }, [tasks, departmentEmployees, assignee])

  const hasFilters = department !== 'all' || assignee !== 'all'
  const totalTasks = gantt.groups.reduce((sum, group) => sum + group.tasks.length, 0)

  const tableStyle = {
    '--gantt-day-width': `${DAY_WIDTH}px`,
    '--gantt-days': gantt.days.length,
  } as CSSProperties

  return (
    <div className="page-stack">
      <section className="card gantt-card">
        <header className="gantt-toolbar">
          <div className="gantt-toolbar__title">
            <span className="gantt-toolbar__icon">
              <CalendarRange size={21} />
            </span>
            <div>
              <h3>План-график команды</h3>
              <p>
                {gantt.rangeStart
                  ? `${formatDateWithYear(gantt.rangeStart)} — ${formatDateWithYear(
                      gantt.rangeEnd,
                    )}`
                  : 'Выберите сотрудников с задачами'}
              </p>
            </div>
          </div>

          <div className="gantt-toolbar__filters">
            <select
              className="select-control"
              value={department}
              onChange={(event) => {
                setDepartment(event.target.value)
                setAssignee('all')
              }}
              aria-label="Фильтр по отделу"
            >
              <option value="all">Все отделы</option>
              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              className="select-control"
              value={assignee}
              onChange={(event) => setAssignee(event.target.value)}
              aria-label="Фильтр по сотруднику"
            >
              <option value="all">Все сотрудники</option>
              {departmentEmployees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.fullName}
                </option>
              ))}
            </select>
          </div>
        </header>

        <div className="gantt-controls-row">
          <div className="gantt-legend" aria-label="Обозначения на диаграмме">
            {TASK_STATUSES.map((status) => (
              <span className="gantt-legend__item" key={status}>
                <i
                  className="gantt-legend__bar"
                  style={{ backgroundColor: TASK_STATUS_META[status].color }}
                />
                {TASK_STATUS_META[status].label}
              </span>
            ))}
            <span className="gantt-legend__item">
              <i className="gantt-legend__bar gantt-legend__bar--conflict" />
              Пересечение
            </span>
            <span className="gantt-legend__item">
              <i className="gantt-legend__bar gantt-legend__bar--overdue" />
              Просрочено
            </span>
          </div>

          <div className="gantt-stats">
            <span>
              <ClipboardList size={15} />
              {totalTasks} {pluralize(totalTasks, ['задача', 'задачи', 'задач'])}
            </span>
            <span className={gantt.conflicts.size > 0 ? 'is-warning' : ''}>
              <GitMerge size={15} />
              {gantt.conflicts.size} с пересечением
            </span>
            <span className={gantt.overdueCount > 0 ? 'is-danger' : ''}>
              <AlertTriangle size={15} />
              {gantt.overdueCount} просрочено
            </span>
          </div>
        </div>

        {gantt.groups.length === 0 ? (
          <EmptyState
            icon={CalendarRange}
            title="Нет задач для отображения"
            description={
              hasFilters
                ? 'В выбранном отделе или у выбранного сотрудника пока нет задач. Сбросьте фильтры или создайте задачу.'
                : 'Создайте задачи с датами начала и окончания — они появятся на временной шкале.'
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={() => {
                    setDepartment('all')
                    setAssignee('all')
                  }}
                >
                  Сбросить фильтры
                </button>
              ) : (
                <Link to="/tasks" className="button button--primary">
                  Перейти к задачам
                </Link>
              )
            }
          />
        ) : (
          <div className="gantt-scroll">
            <div className="gantt-table" style={tableStyle}>
              <div className="gantt-row gantt-header-row">
                <div className="gantt-left gantt-left--header">
                  <span>Сотрудник / задача</span>
                  <small>сроки выполнения</small>
                </div>
                <div className="gantt-timeline gantt-timeline--header">
                  {gantt.days.map((day, index) => {
                    const today = day === todayISO()
                    const showMonth = index === 0 || day.endsWith('-01')
                    return (
                      <div
                        key={day}
                        className={`gantt-day ${isWeekend(day) ? 'gantt-day--weekend' : ''} ${
                          today ? 'gantt-day--today' : ''
                        }`}
                      >
                        <span>
                          {showMonth
                            ? formatMonthShort(day)
                            : formatWeekdayShort(day)}
                        </span>
                        <strong>{Number(day.slice(8))}</strong>
                      </div>
                    )
                  })}
                </div>
              </div>

              {gantt.groups.map((group) => (
                <Fragment key={group.employee.id}>
                  <div className="gantt-row gantt-group-row">
                    <div className="gantt-left gantt-group-left">
                      <Avatar
                        name={group.employee.fullName}
                        color={group.employee.color}
                        size="sm"
                      />
                      <div className="gantt-person">
                        <strong>{group.employee.fullName}</strong>
                        <span>{group.employee.position}</span>
                      </div>
                      <span className="gantt-group-count" title="Количество задач">
                        {group.tasks.length}
                      </span>
                    </div>
                    <div
                      className="gantt-timeline gantt-group-track"
                      aria-hidden="true"
                    >
                      <TimelineCells days={gantt.days} />
                      {gantt.todayLeft !== null && (
                        <span
                          className="gantt-today-line"
                          style={{ left: gantt.todayLeft }}
                        />
                      )}
                    </div>
                  </div>

                  {group.tasks.map((task) => {
                    const meta = TASK_STATUS_META[task.status]
                    const overdue = isTaskOverdue(task)
                    const conflict = gantt.conflicts.has(task.id)

                    const rawStart = diffInDays(gantt.rangeStart, task.startDate)
                    const rawEnd = diffInDays(gantt.rangeStart, task.dueDate)
                    const startIndex = Math.max(
                      0,
                      Math.min(gantt.days.length - 1, rawStart),
                    )
                    const endIndex = Math.max(
                      startIndex,
                      Math.min(gantt.days.length - 1, rawEnd),
                    )
                    const barLeft = startIndex * DAY_WIDTH + 4
                    const barWidth = Math.max(
                      DAY_WIDTH - 8,
                      (endIndex - startIndex + 1) * DAY_WIDTH - 8,
                    )

                    const tooltip = [
                      task.title,
                      meta.label,
                      `${formatShortDate(task.startDate)} — ${formatShortDate(task.dueDate)}`,
                      `Готовность: ${task.progress}%`,
                      overdue ? 'Просрочено' : '',
                      conflict ? 'Пересекается с другой задачей сотрудника' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')

                    return (
                      <div className="gantt-row gantt-task-row" key={task.id}>
                        <div className="gantt-left gantt-task-left">
                          <span
                            className={`gantt-status-dot ${
                              overdue ? 'gantt-status-dot--overdue' : ''
                            }`}
                            style={{
                              backgroundColor: overdue ? '#ef4444' : meta.color,
                            }}
                          />
                          <div className="gantt-task-info">
                            <strong title={task.title}>{task.title}</strong>
                            <span>
                              {formatShortDate(task.startDate)} —{' '}
                              {formatShortDate(task.dueDate)}
                            </span>
                          </div>
                          {overdue && (
                            <span
                              className="gantt-flag gantt-flag--danger"
                              title="Задача просрочена"
                            >
                              <AlertTriangle size={14} />
                            </span>
                          )}
                          {!overdue && conflict && (
                            <span
                              className="gantt-flag gantt-flag--warning"
                              title="Пересекается по срокам с другой задачей сотрудника"
                            >
                              <GitMerge size={14} />
                            </span>
                          )}
                        </div>

                        <div className="gantt-timeline gantt-task-track">
                          <TimelineCells days={gantt.days} />
                          {gantt.todayLeft !== null && (
                            <span
                              className="gantt-today-line"
                              style={{ left: gantt.todayLeft }}
                            />
                          )}

                          <div
                            className={`gantt-bar ${
                              overdue ? 'gantt-bar--overdue' : ''
                            } ${conflict ? 'gantt-bar--conflict' : ''}`}
                            style={
                              {
                                left: barLeft,
                                width: barWidth,
                                '--bar-color': overdue ? '#ef4444' : meta.color,
                              } as CSSProperties
                            }
                            title={tooltip}
                          >
                            <span
                              className="gantt-bar__progress"
                              style={{ width: `${task.progress}%` }}
                            />
                            <span className="gantt-bar__label">
                              {conflict && !overdue && (
                                <GitMerge size={12} aria-hidden="true" />
                              )}
                              {task.title} · {task.progress}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </Fragment>
              ))}
            </div>
          </div>
        )}

        {gantt.truncated && (
          <p className="gantt-note">
            Шкала ограничена {MAX_GANTT_DAYS} днями от самой ранней задачи. Задачи
            за пределами окна отображаются на границе диаграммы.
          </p>
        )}
      </section>
    </div>
  )
}
