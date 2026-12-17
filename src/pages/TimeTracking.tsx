import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Clock3,
  Coffee,
  Download,
  Plus,
  Timer,
  Trash2,
  UserRoundPlus,
} from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { ConfirmDialog } from '../components/Modal'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { TASK_PRIORITY_META } from '../constants'
import { useAppData } from '../store/AppDataContext'
import type { TimeEntry } from '../types'
import { downloadCsv } from '../utils/csv'
import { formatDateWithYear, todayISO } from '../utils/date'
import { formatHours, getShortName, pluralize } from '../utils/format'

/** Страница учёта времени: журнал трудозатрат и форма добавления записи. */
export function TimeTracking() {
  const { employees, tasks, timeEntries, addTimeEntry, deleteTimeEntry } =
    useAppData()
  const { notify } = useToast()

  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? '')
  const [taskId, setTaskId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [hours, setHours] = useState('4')
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  const [filterEmployee, setFilterEmployee] = useState('all')
  const [deleteTarget, setDeleteTarget] = useState<TimeEntry | null>(null)

  // Если выбранный сотрудник был удалён, переключаем форму на первого доступного.
  useEffect(() => {
    if (employees.length === 0) {
      setEmployeeId('')
      return
    }
    if (!employees.some((employee) => employee.id === employeeId)) {
      setEmployeeId(employees[0].id)
    }
  }, [employees, employeeId])

  const employeeTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.assigneeId === employeeId)
        .sort((a, b) => {
          const doneDiff = Number(a.status === 'done') - Number(b.status === 'done')
          return doneDiff !== 0 ? doneDiff : a.title.localeCompare(b.title)
        }),
    [tasks, employeeId],
  )

  // Держим выбранную задачу в пределах задач выбранного сотрудника.
  useEffect(() => {
    if (employeeTasks.length === 0) {
      if (taskId) setTaskId('')
      return
    }
    if (!employeeTasks.some((task) => task.id === taskId)) {
      setTaskId(employeeTasks[0].id)
    }
  }, [employeeTasks, taskId])

  const selectedEmployee = employees.find((employee) => employee.id === employeeId)

  const entries = useMemo(() => {
    return timeEntries
      .filter(
        (entry) =>
          filterEmployee === 'all' || entry.employeeId === filterEmployee,
      )
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
      )
  }, [timeEntries, filterEmployee])

  const totalHours = useMemo(
    () => entries.reduce((sum, entry) => sum + entry.hours, 0),
    [entries],
  )
  const averageHours = entries.length > 0 ? totalHours / entries.length : 0

  function handleEmployeeChange(nextEmployeeId: string) {
    setEmployeeId(nextEmployeeId)
    setError('')

    const firstTask = tasks.find((task) => task.assigneeId === nextEmployeeId)
    setTaskId(firstTask?.id ?? '')
  }

  function handleExport() {
    if (entries.length === 0) return

    downloadCsv(
      `zhurnal-vremeni-${todayISO()}.csv`,
      ['Сотрудник', 'Отдел', 'Задача', 'Дата', 'Часы', 'Комментарий'],
      entries.map((entry) => {
        const employee = employees.find((item) => item.id === entry.employeeId)
        const task = tasks.find((item) => item.id === entry.taskId)

        return [
          employee?.fullName ?? 'Сотрудник удалён',
          employee?.department ?? '—',
          task?.title ?? 'Задача удалена',
          entry.date,
          String(entry.hours).replace('.', ','),
          entry.comment,
        ]
      }),
    )
    notify(
      `Журнал экспортирован: ${entries.length} ${pluralize(entries.length, ['запись', 'записи', 'записей'])}`,
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsedHours = Number(hours)
    const today = todayISO()

    if (!employeeId) {
      setError('Сначала выберите сотрудника.')
      return
    }
    if (!taskId) {
      setError('У выбранного сотрудника нет задач. Назначьте ему задачу на доске.')
      return
    }
    if (!date) {
      setError('Укажите дату выполнения работ.')
      return
    }
    if (date > today) {
      setError('Нельзя списать часы на будущую дату.')
      return
    }
    if (!Number.isFinite(parsedHours) || parsedHours <= 0) {
      setError('Количество часов должно быть больше нуля.')
      return
    }
    if (parsedHours > 24) {
      setError('За одну запись можно списать не более 24 часов.')
      return
    }

    addTimeEntry({
      employeeId,
      taskId,
      date,
      hours: Math.round(parsedHours * 10) / 10,
      comment: comment.trim(),
    })

    setHours('4')
    setComment('')
    setDate(today)
    setError('')
    notify(`Списано ${formatHours(parsedHours)} по задаче`)
  }

  return (
    <div className="page-stack">
      <div className="time-layout">
        <section className="card table-card time-table-card">
          <header className="table-card__header">
            <div>
              <h3>Журнал трудозатрат</h3>
              <p>
                {entries.length}{' '}
                {pluralize(entries.length, ['запись', 'записи', 'записей'])}
                {filterEmployee !== 'all' && ' по выбранному сотруднику'}
              </p>
            </div>

            <div className="table-card__tools">
              <div className="summary-chips">
                <span className="summary-chip">
                  <Timer size={15} />
                  {formatHours(totalHours)}
                </span>
                <span className="summary-chip summary-chip--accent">
                  <Coffee size={15} />
                  Среднее: {formatHours(averageHours)}
                </span>
              </div>
              <button
                type="button"
                className="button button--secondary button--sm"
                onClick={handleExport}
                disabled={entries.length === 0}
                title="Скачать записи журнала в CSV для Excel"
              >
                <Download size={15} />
                Экспорт CSV
              </button>
              <select
                className="select-control select-control--compact"
                value={filterEmployee}
                onChange={(event) => setFilterEmployee(event.target.value)}
                aria-label="Фильтр по сотруднику"
              >
                <option value="all">Все сотрудники</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {getShortName(employee.fullName)}
                  </option>
                ))}
              </select>
            </div>
          </header>

          {entries.length > 0 ? (
            <div className="table-scroll">
              <table className="data-table time-table">
                <thead>
                  <tr>
                    <th>Сотрудник</th>
                    <th>Задача</th>
                    <th>Дата</th>
                    <th className="align-right">Часы</th>
                    <th>Комментарий</th>
                    <th className="align-right">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const employee = employees.find(
                      (item) => item.id === entry.employeeId,
                    )
                    const task = tasks.find((item) => item.id === entry.taskId)

                    return (
                      <tr key={entry.id}>
                        <td>
                          {employee ? (
                            <div className="employee-cell employee-cell--compact">
                              <Avatar
                                name={employee.fullName}
                                color={employee.color}
                                size="sm"
                              />
                              <div>
                                <strong>{employee.fullName}</strong>
                                <span>{employee.department}</span>
                              </div>
                            </div>
                          ) : (
                            <span className="muted-cell">Сотрудник удалён</span>
                          )}
                        </td>
                        <td>
                          {task ? (
                            <div className="time-task-cell">
                              <span
                                className="time-task-cell__priority"
                                style={{
                                  backgroundColor:
                                    TASK_PRIORITY_META[task.priority].color,
                                }}
                                title={`Приоритет: ${TASK_PRIORITY_META[task.priority].label}`}
                              />
                              <span title={task.title}>{task.title}</span>
                            </div>
                          ) : (
                            <span className="muted-cell">Задача удалена</span>
                          )}
                        </td>
                        <td className="nowrap-cell">{formatDateWithYear(entry.date)}</td>
                        <td className="align-right">
                          <span className="hours-badge">{formatHours(entry.hours)}</span>
                        </td>
                        <td className="comment-cell" title={entry.comment}>
                          {entry.comment || <span className="muted-cell">—</span>}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-button icon-button--sm icon-button--danger"
                              onClick={() => setDeleteTarget(entry)}
                              aria-label="Удалить запись времени"
                              title="Удалить запись"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : timeEntries.length === 0 ? (
            <EmptyState
              icon={Clock3}
              title="Записей времени пока нет"
              description="Добавьте первую запись в форме справа — часы появятся в журнале и будут учитываться в сводках."
            />
          ) : (
            <EmptyState
              icon={Clock3}
              title="У сотрудника нет записей"
              description="Выберите другого сотрудника или добавьте для него новую запись времени."
              action={
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={() => setFilterEmployee('all')}
                >
                  Показать всех
                </button>
              }
            />
          )}
        </section>

        <aside className="card time-form-card">
          <header className="time-form-card__header">
            <span className="time-form-card__icon">
              <Plus size={20} />
            </span>
            <div>
              <h3>Добавить запись</h3>
              <p>Списание часов по задаче</p>
            </div>
          </header>

          {employees.length === 0 ? (
            <EmptyState
              icon={UserRoundPlus}
              title="Нет сотрудников"
              description="Чтобы учитывать время, сначала добавьте хотя бы одного сотрудника."
              action={
                <Link to="/employees" className="button button--primary">
                  Добавить сотрудника
                </Link>
              }
            />
          ) : (
            <form className="time-form" onSubmit={handleSubmit} noValidate>
              <label className="field">
                <span>
                  Сотрудник <i>*</i>
                </span>
                <select
                  value={employeeId}
                  onChange={(event) => handleEmployeeChange(event.target.value)}
                >
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.fullName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>
                  Задача <i>*</i>
                </span>
                <select
                  value={taskId}
                  onChange={(event) => setTaskId(event.target.value)}
                  disabled={employeeTasks.length === 0}
                >
                  {employeeTasks.length === 0 && (
                    <option value="">У сотрудника нет задач</option>
                  )}
                  {employeeTasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                      {task.status === 'done' ? ' (завершена)' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <div className="time-form__row">
                <label className="field">
                  <span>
                    Дата <i>*</i>
                  </span>
                  <input
                    type="date"
                    value={date}
                    max={todayISO()}
                    onChange={(event) => setDate(event.target.value)}
                    required
                  />
                </label>

                <label className="field">
                  <span>
                    Часы <i>*</i>
                  </span>
                  <input
                    type="number"
                    value={hours}
                    min={0.5}
                    max={24}
                    step={0.5}
                    inputMode="decimal"
                    onChange={(event) => setHours(event.target.value)}
                    required
                  />
                </label>
              </div>

              <label className="field">
                <span>Комментарий</span>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Что именно было сделано…"
                />
              </label>

              {selectedEmployee && employeeTasks.length === 0 && (
                <p className="form-hint">
                  У сотрудника «{selectedEmployee.fullName}» пока нет задач. Назначьте
                  задачу на канбан-доске.
                </p>
              )}

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="button button--primary button--full"
                disabled={employeeTasks.length === 0}
              >
                <Plus size={18} />
                Добавить запись
              </button>
            </form>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить запись времени?"
        message={
          deleteTarget
            ? `Запись на ${formatHours(deleteTarget.hours)} от ${formatDateWithYear(
                deleteTarget.date,
              )} будет удалена из журнала.`
            : ''
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteTimeEntry(deleteTarget.id)
          notify('Запись времени удалена', 'info')
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
