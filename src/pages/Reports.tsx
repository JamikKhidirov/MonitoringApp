import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarX,
  CheckCircle2,
  Clock3,
  Download,
  FileBarChart2,
  ListChecks,
  RotateCcw,
  Users,
} from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { useAppData } from '../store/AppDataContext'
import type { Employee, Task } from '../types'
import { downloadCsv } from '../utils/csv'
import {
  addDays,
  endOfMonthISO,
  endOfQuarterISO,
  formatDateWithYear,
  isTaskLate,
  startOfMonthISO,
  startOfQuarterISO,
  todayISO,
} from '../utils/date'
import { pluralize } from '../utils/format'
import { averageCompletionDays } from '../utils/metrics'

type Preset = 'month' | '30days' | 'quarter' | 'custom'

interface ReportRow {
  employee: Employee
  total: number
  done: number
  overdue: number
  averageDays: number | null
}

const numberFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 1,
})

function formatAverage(value: number | null): string {
  return value === null ? '—' : `${numberFormatter.format(value)} дн.`
}

/** Страница отчётов: фильтры по периоду, отделу и сотруднику, таблица и экспорт CSV. */
export function Reports() {
  const { employees, tasks } = useAppData()
  const { notify } = useToast()

  const [from, setFrom] = useState(startOfMonthISO())
  const [to, setTo] = useState(endOfMonthISO())
  const [department, setDepartment] = useState('all')
  const [employeeId, setEmployeeId] = useState('all')
  const [preset, setPreset] = useState<Preset>('month')

  const departments = useMemo(
    () => Array.from(new Set(employees.map((employee) => employee.department))),
    [employees],
  )

  const departmentEmployees = useMemo(
    () =>
      employees.filter(
        (employee) => department === 'all' || employee.department === department,
      ),
    [employees, department],
  )

  const periodError = !from || !to || from > to

  const report = useMemo(() => {
    const scopedEmployees = departmentEmployees.filter(
      (employee) => employeeId === 'all' || employee.id === employeeId,
    )

    if (periodError) {
      return {
        rows: [] as ReportRow[],
        tasksInPeriod: [] as Task[],
        totalTasks: 0,
        totalDone: 0,
        totalOverdue: 0,
        averageDays: null as number | null,
      }
    }

    const scopedIds = new Set(scopedEmployees.map((employee) => employee.id))
    const tasksInPeriod = tasks.filter(
      (task) =>
        scopedIds.has(task.assigneeId) &&
        task.dueDate >= from &&
        task.dueDate <= to,
    )

    const rows: ReportRow[] = scopedEmployees.map((employee) => {
      const employeeTasks = tasksInPeriod.filter(
        (task) => task.assigneeId === employee.id,
      )

      return {
        employee,
        total: employeeTasks.length,
        done: employeeTasks.filter((task) => task.status === 'done').length,
        overdue: employeeTasks.filter(isTaskLate).length,
        averageDays: averageCompletionDays(employeeTasks),
      }
    })

    return {
      rows,
      tasksInPeriod,
      totalTasks: tasksInPeriod.length,
      totalDone: rows.reduce((sum, row) => sum + row.done, 0),
      totalOverdue: rows.reduce((sum, row) => sum + row.overdue, 0),
      averageDays: averageCompletionDays(tasksInPeriod),
    }
  }, [tasks, departmentEmployees, employeeId, from, to, periodError])

  function applyPreset(nextPreset: Exclude<Preset, 'custom'>) {
    const today = todayISO()
    setPreset(nextPreset)

    if (nextPreset === 'month') {
      setFrom(startOfMonthISO())
      setTo(endOfMonthISO())
    } else if (nextPreset === '30days') {
      setFrom(addDays(today, -29))
      setTo(today)
    } else {
      setFrom(startOfQuarterISO())
      setTo(endOfQuarterISO())
    }
  }

  function resetFilters() {
    setDepartment('all')
    setEmployeeId('all')
    applyPreset('month')
  }

  function handleExport() {
    if (periodError || report.rows.length === 0) return

    downloadCsv(
      `otchet-${from}-${to}.csv`,
      [
        'Сотрудник',
        'Должность',
        'Отдел',
        'Задач всего',
        'Выполнено',
        'Просрочено',
        'Среднее время выполнения (дней)',
      ],
      report.rows.map((row) => [
        row.employee.fullName,
        row.employee.position,
        row.employee.department,
        row.total,
        row.done,
        row.overdue,
        row.averageDays === null
          ? '—'
          : numberFormatter.format(row.averageDays),
      ]),
    )

    notify('Отчёт экспортирован в CSV')
  }

  const canExport = !periodError && report.rows.length > 0

  return (
    <div className="page-stack">
      <section className="card report-filters" aria-label="Параметры отчёта">
        <header className="report-filters__header">
          <div>
            <h3>Параметры отчёта</h3>
            <p>Задачи учитываются по плановому сроку выполнения (полю «Срок»).</p>
          </div>

          <div className="preset-group" role="group" aria-label="Быстрый выбор периода">
            <button
              type="button"
              className={`preset-button ${preset === 'month' ? 'preset-button--active' : ''}`}
              onClick={() => applyPreset('month')}
            >
              Этот месяц
            </button>
            <button
              type="button"
              className={`preset-button ${preset === '30days' ? 'preset-button--active' : ''}`}
              onClick={() => applyPreset('30days')}
            >
              30 дней
            </button>
            <button
              type="button"
              className={`preset-button ${preset === 'quarter' ? 'preset-button--active' : ''}`}
              onClick={() => applyPreset('quarter')}
            >
              Квартал
            </button>
          </div>
        </header>

        <div className="report-filters__grid">
          <label className="field">
            <span>Период с</span>
            <input
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value)
                setPreset('custom')
              }}
            />
          </label>

          <label className="field">
            <span>Период по</span>
            <input
              type="date"
              value={to}
              min={from}
              onChange={(event) => {
                setTo(event.target.value)
                setPreset('custom')
              }}
            />
          </label>

          <label className="field">
            <span>Отдел</span>
            <select
              value={department}
              onChange={(event) => {
                const nextDepartment = event.target.value
                setDepartment(nextDepartment)

                if (nextDepartment !== 'all' && employeeId !== 'all') {
                  const selected = employees.find(
                    (employee) => employee.id === employeeId,
                  )
                  if (selected && selected.department !== nextDepartment) {
                    setEmployeeId('all')
                  }
                }
              }}
            >
              <option value="all">Все отделы</option>
              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Сотрудник</span>
            <select
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
            >
              <option value="all">Все сотрудники</option>
              {departmentEmployees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.fullName}
                </option>
              ))}
            </select>
          </label>

          <div className="report-filters__actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={resetFilters}
              title="Вернуть период «Этот месяц» и все отделы"
            >
              <RotateCcw size={16} />
              Сбросить
            </button>
          </div>
        </div>

        {periodError && (
          <p className="form-error report-filters__error" role="alert">
            Дата начала периода не может быть позже даты окончания.
          </p>
        )}
      </section>

      <section className="card table-card report-card">
        <header className="table-card__header report-card__header">
          <div>
            <h3>Сводный отчёт по сотрудникам</h3>
            <p>
              {periodError
                ? 'Исправьте период, чтобы построить отчёт'
                : `${formatDateWithYear(from)} — ${formatDateWithYear(to)}`}
            </p>
          </div>

          <button
            type="button"
            className="button button--primary"
            onClick={handleExport}
            disabled={!canExport}
            title={
              canExport
                ? 'Скачать таблицу в формате CSV для Excel'
                : 'Нет данных для экспорта'
            }
          >
            <Download size={18} />
            Экспорт в CSV
          </button>
        </header>

        {!periodError && (
          <div className="report-summary" aria-label="Итоги отчёта">
            <div className="report-summary__item">
              <span className="report-summary__icon report-summary__icon--indigo">
                <ListChecks size={18} />
              </span>
              <div>
                <strong>{report.totalTasks}</strong>
                <span>
                  {pluralize(report.totalTasks, ['задача', 'задачи', 'задач'])} за период
                </span>
              </div>
            </div>

            <div className="report-summary__item">
              <span className="report-summary__icon report-summary__icon--green">
                <CheckCircle2 size={18} />
              </span>
              <div>
                <strong>{report.totalDone}</strong>
                <span>выполнено</span>
              </div>
            </div>

            <div className="report-summary__item">
              <span className="report-summary__icon report-summary__icon--red">
                <AlertTriangle size={18} />
              </span>
              <div>
                <strong>{report.totalOverdue}</strong>
                <span>просрочено</span>
              </div>
            </div>

            <div className="report-summary__item">
              <span className="report-summary__icon report-summary__icon--amber">
                <Clock3 size={18} />
              </span>
              <div>
                <strong>{formatAverage(report.averageDays)}</strong>
                <span>среднее время выполнения</span>
              </div>
            </div>
          </div>
        )}

        {periodError ? (
          <EmptyState
            icon={CalendarX}
            title="Некорректный период"
            description="Укажите дату начала периода не позже даты окончания — отчёт пересчитается автоматически."
            action={
              <button
                type="button"
                className="button button--secondary"
                onClick={() => applyPreset('month')}
              >
                Выбрать текущий месяц
              </button>
            }
          />
        ) : report.rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Нет сотрудников под фильтры"
            description="Измените отдел или сотрудника, чтобы сформировать отчёт."
            action={
              <button
                type="button"
                className="button button--secondary"
                onClick={resetFilters}
              >
                Сбросить фильтры
              </button>
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table report-table">
              <thead>
                <tr>
                  <th>Сотрудник</th>
                  <th className="hide-tablet">Отдел</th>
                  <th className="align-center">Задач всего</th>
                  <th className="align-center">Выполнено</th>
                  <th className="align-center">Просрочено</th>
                  <th className="align-right">Среднее время</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => (
                  <tr key={row.employee.id}>
                    <td>
                      <div className="employee-cell">
                        <Avatar
                          name={row.employee.fullName}
                          color={row.employee.color}
                          size="md"
                        />
                        <div>
                          <strong>{row.employee.fullName}</strong>
                          <span>{row.employee.position}</span>
                        </div>
                      </div>
                    </td>
                    <td className="hide-tablet">
                      <span className="department-badge">
                        {row.employee.department}
                      </span>
                    </td>
                    <td className="align-center">
                      <strong className="report-number">{row.total}</strong>
                    </td>
                    <td className="align-center">
                      <span
                        className={`report-pill ${
                          row.done > 0
                            ? 'report-pill--success'
                            : 'report-pill--neutral'
                        }`}
                      >
                        {row.done}
                      </span>
                    </td>
                    <td className="align-center">
                      <span
                        className={`report-pill ${
                          row.overdue > 0
                            ? 'report-pill--danger'
                            : 'report-pill--neutral'
                        }`}
                      >
                        {row.overdue}
                      </span>
                    </td>
                    <td className="align-right">
                      <strong className="report-average">
                        {formatAverage(row.averageDays)}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!periodError && report.rows.length > 0 && (
          <footer className="table-card__footer table-card__footer--report">
            <span>
              <FileBarChart2 size={15} />
              Строк в отчёте: {report.rows.length} · Просрочка учитывает задачи,
              завершённые позже срока, и незавершённые с истёкшим сроком.
            </span>
          </footer>
        )}
      </section>
    </div>
  )
}
