import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, UserRoundPlus, Users, X } from 'lucide-react'
import { ConfirmDialog, Modal } from '../components/Modal'
import { EmptyState } from '../components/EmptyState'
import { EmployeeTable } from '../components/EmployeeTable'
import { useToast } from '../components/Toast'
import { DEPARTMENTS } from '../constants'
import { useAppData } from '../store/AppDataContext'
import type { Employee, EmployeeInput } from '../types'
import { pluralize } from '../utils/format'
import { calculateWorkload } from '../utils/metrics'

const EMPTY_FORM: EmployeeInput = {
  fullName: '',
  position: '',
  department: DEPARTMENTS[0],
  email: '',
  phone: '',
}

interface EmployeeModalProps {
  open: boolean
  employee: Employee | null
  onClose: () => void
  onSubmit: (input: EmployeeInput, employee: Employee | null) => void
}

/** Модальная форма добавления и редактирования сотрудника. */
function EmployeeModal({ open, employee, onClose, onSubmit }: EmployeeModalProps) {
  const [form, setForm] = useState<EmployeeInput>(EMPTY_FORM)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setForm(
      employee
        ? {
            fullName: employee.fullName,
            position: employee.position,
            department: employee.department,
            email: employee.email,
            phone: employee.phone,
          }
        : EMPTY_FORM,
    )
    setError('')
  }, [open, employee])

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleaned: EmployeeInput = {
      fullName: form.fullName.trim().replace(/\s+/g, ' '),
      position: form.position.trim(),
      department: form.department,
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
    }

    if (cleaned.fullName.length < 3) {
      setError('Укажите ФИО сотрудника (минимум 3 символа).')
      return
    }
    if (!cleaned.position) {
      setError('Укажите должность сотрудника.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned.email)) {
      setError('Введите корректный e-mail, например name@company.ru.')
      return
    }

    onSubmit(cleaned, employee)
  }

  return (
    <Modal
      open={open}
      title={employee ? 'Редактировать сотрудника' : 'Новый сотрудник'}
      subtitle={
        employee
          ? 'Измените данные — они сразу сохранятся в браузере.'
          : 'Добавьте сотрудника в команду и локальное хранилище.'
      }
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button--secondary" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" form="employee-form" className="button button--primary">
            {employee ? 'Сохранить изменения' : 'Добавить сотрудника'}
          </button>
        </>
      }
    >
      <form id="employee-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <label className="field field--full">
          <span>
            ФИО <i>*</i>
          </span>
          <input
            type="text"
            value={form.fullName}
            onChange={(event) =>
              setForm((current) => ({ ...current, fullName: event.target.value }))
            }
            placeholder="Например, Иванова Анна Сергеевна"
            autoFocus
            required
          />
        </label>

        <label className="field">
          <span>
            Должность <i>*</i>
          </span>
          <input
            type="text"
            value={form.position}
            onChange={(event) =>
              setForm((current) => ({ ...current, position: event.target.value }))
            }
            placeholder="Frontend-разработчик"
            required
          />
        </label>

        <label className="field">
          <span>
            Отдел <i>*</i>
          </span>
          <select
            value={form.department}
            onChange={(event) =>
              setForm((current) => ({ ...current, department: event.target.value }))
            }
          >
            {DEPARTMENTS.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>
            E-mail <i>*</i>
          </span>
          <input
            type="email"
            value={form.email}
            onChange={(event) =>
              setForm((current) => ({ ...current, email: event.target.value }))
            }
            placeholder="name@company.ru"
            required
          />
        </label>

        <label className="field">
          <span>Телефон</span>
          <input
            type="tel"
            value={form.phone}
            onChange={(event) =>
              setForm((current) => ({ ...current, phone: event.target.value }))
            }
            placeholder="+7 (900) 000-00-00"
          />
        </label>

        {error && (
          <p className="form-error field--full" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

/** Страница сотрудников: поиск, фильтр по отделу и CRUD через localStorage. */
export function Employees() {
  const {
    employees,
    tasks,
    timeEntries,
    addEmployee,
    updateEmployee,
    deleteEmployee,
  } = useAppData()
  const { notify } = useToast()

  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()

    return employees.filter((employee) => {
      const matchesSearch =
        !query ||
        [employee.fullName, employee.position, employee.email, employee.department]
          .join(' ')
          .toLowerCase()
          .includes(query)
      const matchesDepartment =
        department === 'all' || employee.department === department

      return matchesSearch && matchesDepartment
    })
  }, [employees, search, department])

  const averageLoad = useMemo(() => {
    if (filtered.length === 0) return 0
    const total = filtered.reduce(
      (sum, employee) => sum + calculateWorkload(employee.id, tasks),
      0,
    )
    return Math.round(total / filtered.length)
  }, [filtered, tasks])

  const targetTasks = deleteTarget
    ? tasks.filter((task) => task.assigneeId === deleteTarget.id)
    : []
  const targetTime = deleteTarget
    ? timeEntries.filter((entry) => entry.employeeId === deleteTarget.id)
    : []

  const hasFilters = Boolean(search.trim()) || department !== 'all'
  const isFilteredEmpty = employees.length > 0 && filtered.length === 0

  function openCreate() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(employee: Employee) {
    setEditing(employee)
    setModalOpen(true)
  }

  function handleSubmit(input: EmployeeInput, employee: Employee | null) {
    if (employee) {
      updateEmployee(employee.id, input)
      notify('Данные сотрудника обновлены')
    } else {
      addEmployee(input)
      notify('Сотрудник добавлен в команду')
    }
    setModalOpen(false)
    setEditing(null)
  }

  return (
    <div className="page-stack">
      <section className="page-toolbar card" aria-label="Поиск и фильтры">
        <div className="search-field">
          <Search size={18} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск по ФИО, должности или e-mail…"
            aria-label="Поиск сотрудников"
          />
          {search && (
            <button
              type="button"
              className="search-field__clear"
              onClick={() => setSearch('')}
              aria-label="Очистить поиск"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <select
          className="select-control"
          value={department}
          onChange={(event) => setDepartment(event.target.value)}
          aria-label="Фильтр по отделу"
        >
          <option value="all">Все отделы</option>
          {DEPARTMENTS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <button type="button" className="button button--primary" onClick={openCreate}>
          <Plus size={18} />
          Добавить сотрудника
        </button>
      </section>

      <section className="card table-card">
        <header className="table-card__header">
          <div>
            <h3>Команда</h3>
            <p>
              Показано {filtered.length} из {employees.length}{' '}
              {pluralize(employees.length, ['сотрудника', 'сотрудников', 'сотрудников'])}
            </p>
          </div>
          <div className="summary-chips">
            <span className="summary-chip">
              <Users size={15} />
              {new Set(filtered.map((employee) => employee.department)).size}{' '}
              {pluralize(
                new Set(filtered.map((employee) => employee.department)).size,
                ['отдел', 'отдела', 'отделов'],
              )}
            </span>
            <span className="summary-chip summary-chip--accent">
              Средняя загрузка: {averageLoad}%
            </span>
          </div>
        </header>

        {filtered.length > 0 ? (
          <EmployeeTable
            employees={filtered}
            tasks={tasks}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
          />
        ) : isFilteredEmpty ? (
          <EmptyState
            icon={Search}
            title="Сотрудники не найдены"
            description="Попробуйте изменить поисковый запрос или выбрать другой отдел."
            action={
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setSearch('')
                  setDepartment('all')
                }}
              >
                Сбросить фильтры
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={UserRoundPlus}
            title="В команде пока никого нет"
            description="Добавьте первого сотрудника, чтобы распределять задачи и считать загрузку."
            action={
              <button type="button" className="button button--primary" onClick={openCreate}>
                <Plus size={18} />
                Добавить сотрудника
              </button>
            }
          />
        )}

        {hasFilters && filtered.length > 0 && (
          <footer className="table-card__footer">
            <span>Фильтры активны</span>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setSearch('')
                setDepartment('all')
              }}
            >
              Сбросить
            </button>
          </footer>
        )}
      </section>

      <EmployeeModal
        open={modalOpen}
        employee={editing}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить сотрудника?"
        message={
          deleteTarget
            ? `Сотрудник «${deleteTarget.fullName}» будет удалён. ${
                targetTasks.length + targetTime.length > 0
                  ? `Также удалятся ${targetTasks.length} ${pluralize(
                      targetTasks.length,
                      ['задача', 'задачи', 'задач'],
                    )} и ${targetTime.length} ${pluralize(
                      targetTime.length,
                      ['запись', 'записи', 'записей'],
                    )} времени.`
                  : 'Связанных задач и записей времени нет.'
              }`
            : ''
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteEmployee(deleteTarget.id)
          notify('Сотрудник и связанные данные удалены', 'info')
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
