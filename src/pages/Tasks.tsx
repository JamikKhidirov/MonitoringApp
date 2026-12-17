import { useEffect, useMemo, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import {
  Copy,
  GripVertical,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { ConfirmDialog, Modal } from '../components/Modal'
import { EmptyState } from '../components/EmptyState'
import { TaskCard } from '../components/TaskCard'
import { useToast } from '../components/Toast'
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_META,
  TASK_STATUSES,
  TASK_STATUS_META,
} from '../constants'
import { useAppData } from '../store/AppDataContext'
import type {
  Employee,
  Task,
  TaskInput,
  TaskPriority,
  TaskStatus,
} from '../types'
import { addDays, isTaskOverdue, todayISO } from '../utils/date'
import { pluralize } from '../utils/format'

type DueFilter = 'all' | 'overdue' | 'today' | 'week'

const PROGRESS_BOUNDS: Record<TaskStatus, { min: number; max: number }> = {
  todo: { min: 0, max: 20 },
  in_progress: { min: 25, max: 80 },
  review: { min: 75, max: 95 },
  done: { min: 100, max: 100 },
}

function progressForStatus(status: TaskStatus, progress: number): number {
  const bounds = PROGRESS_BOUNDS[status]
  return Math.min(bounds.max, Math.max(bounds.min, Math.round(progress)))
}

function defaultProgress(status: TaskStatus): number {
  if (status === 'in_progress') return 25
  if (status === 'review') return 75
  if (status === 'done') return 100
  return 0
}

interface TaskModalProps {
  open: boolean
  task: Task | null
  initialStatus: TaskStatus
  employees: Employee[]
  onClose: () => void
  onSubmit: (input: TaskInput, task: Task | null) => void
  onDuplicate?: (task: Task) => void
}

/** Модальная форма создания и редактирования задачи. */
function TaskModal({
  open,
  task,
  initialStatus,
  employees,
  onClose,
  onSubmit,
  onDuplicate,
}: TaskModalProps) {
  const [form, setForm] = useState<TaskInput>(() => ({
    title: '',
    description: '',
    assigneeId: '',
    status: initialStatus,
    priority: 'medium',
    startDate: todayISO(),
    dueDate: addDays(todayISO(), 5),
    progress: defaultProgress(initialStatus),
    tags: [],
  }))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return

    if (task) {
      setForm({
        title: task.title,
        description: task.description,
        assigneeId: task.assigneeId,
        status: task.status,
        priority: task.priority,
        startDate: task.startDate,
        dueDate: task.dueDate,
        progress: task.progress,
        tags: task.tags,
      })
    } else {
      const today = todayISO()
      setForm({
        title: '',
        description: '',
        assigneeId: employees[0]?.id ?? '',
        status: initialStatus,
        priority: 'medium',
        startDate: today,
        dueDate: addDays(today, 5),
        progress: defaultProgress(initialStatus),
        tags: [],
      })
    }
    setError('')
  }, [open, task, initialStatus, employees])

  const bounds = PROGRESS_BOUNDS[form.status]

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleaned: TaskInput = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      progress: progressForStatus(form.status, form.progress),
    }

    if (cleaned.title.length < 3) {
      setError('Название задачи должно содержать минимум 3 символа.')
      return
    }
    if (!cleaned.assigneeId) {
      setError('Выберите исполнителя. Если сотрудников ещё нет, сначала добавьте их.')
      return
    }
    if (!cleaned.startDate || !cleaned.dueDate) {
      setError('Укажите дату начала и плановый срок выполнения.')
      return
    }
    if (cleaned.dueDate < cleaned.startDate) {
      setError('Срок выполнения не может быть раньше даты начала.')
      return
    }

    onSubmit(cleaned, task)
  }

  return (
    <Modal
      open={open}
      size="lg"
      title={task ? 'Редактировать задачу' : 'Создать задачу'}
      subtitle={
        task
          ? 'Изменения сразу отразятся на канбан-доске, в Ганте и отчётах.'
          : 'Опишите задачу, назначьте исполнителя и установите срок.'
      }
      onClose={onClose}
      footer={
        <>
          {task && onDuplicate && (
            <button
              type="button"
              className="button button--secondary modal__duplicate"
              onClick={() => onDuplicate(task)}
              title="Создать копию этой задачи на доске"
            >
              <Copy size={16} />
              Дублировать
            </button>
          )}
          <button type="button" className="button button--secondary" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" form="task-form" className="button button--primary">
            {task ? 'Сохранить изменения' : 'Создать задачу'}
          </button>
        </>
      }
    >
      <form id="task-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <label className="field field--full">
          <span>
            Название задачи <i>*</i>
          </span>
          <input
            type="text"
            value={form.title}
            onChange={(event) =>
              setForm((current) => ({ ...current, title: event.target.value }))
            }
            placeholder="Например, Подготовить релиз мобильного приложения"
            autoFocus
            required
          />
        </label>

        <label className="field field--full">
          <span>Описание</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
            placeholder="Кратко опишите результат и критерии готовности…"
          />
        </label>

        <label className="field">
          <span>
            Исполнитель <i>*</i>
          </span>
          <select
            value={form.assigneeId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                assigneeId: event.target.value,
              }))
            }
            required
          >
            {employees.length === 0 && <option value="">Нет сотрудников</option>}
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.fullName} — {employee.position}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Приоритет</span>
          <select
            value={form.priority}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                priority: event.target.value as TaskPriority,
              }))
            }
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {TASK_PRIORITY_META[priority].label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>
            Статус <i>*</i>
          </span>
          <select
            value={form.status}
            onChange={(event) => {
              const status = event.target.value as TaskStatus
              setForm((current) => ({
                ...current,
                status,
                progress: progressForStatus(status, current.progress),
              }))
            }}
          >
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_META[status].label}
              </option>
            ))}
          </select>
        </label>

        <div className="field">
          <span>Прогресс</span>
          <div className="range-field">
            <input
              type="range"
              min={bounds.min}
              max={bounds.max}
              step={5}
              value={progressForStatus(form.status, form.progress)}
              disabled={form.status === 'done'}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  progress: Number(event.target.value),
                }))
              }
              aria-label="Прогресс выполнения задачи"
            />
            <strong>{progressForStatus(form.status, form.progress)}%</strong>
          </div>
        </div>

        <label className="field">
          <span>
            Дата начала <i>*</i>
          </span>
          <input
            type="date"
            value={form.startDate}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                startDate: event.target.value,
              }))
            }
            required
          />
        </label>

        <label className="field">
          <span>
            Срок выполнения <i>*</i>
          </span>
          <input
            type="date"
            value={form.dueDate}
            min={form.startDate}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                dueDate: event.target.value,
              }))
            }
            required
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

/** Страница задач: канбан-доска с drag-and-drop, поиском и фильтрами. */
export function Tasks() {
  const {
    tasks,
    employees,
    timeEntries,
    addTask,
    updateTask,
    moveTask,
    deleteTask,
  } = useAppData()
  const { notify } = useToast()

  const [search, setSearch] = useState('')
  const [assignee, setAssignee] = useState('all')
  const [priority, setPriority] = useState('all')
  const [dueFilter, setDueFilter] = useState<DueFilter>('all')
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [createStatus, setCreateStatus] = useState<TaskStatus>('todo')
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    const today = todayISO()
    const weekThreshold = addDays(today, 7)

    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        `${task.title} ${task.description}`.toLowerCase().includes(query)
      const matchesAssignee =
        assignee === 'all' || task.assigneeId === assignee
      const matchesPriority = priority === 'all' || task.priority === priority

      let matchesDue = true
      if (dueFilter === 'overdue') {
        matchesDue = isTaskOverdue(task)
      } else if (dueFilter === 'today') {
        matchesDue = task.status !== 'done' && task.dueDate === today
      } else if (dueFilter === 'week') {
        matchesDue =
          task.status !== 'done' &&
          task.dueDate >= today &&
          task.dueDate <= weekThreshold
      }

      return matchesSearch && matchesAssignee && matchesPriority && matchesDue
    })
  }, [tasks, search, assignee, priority, dueFilter])

  const columns = useMemo(
    () =>
      TASK_STATUSES.map((status) => ({
        status,
        meta: TASK_STATUS_META[status],
        items: filtered
          .filter((task) => task.status === status)
          .sort((a, b) => {
            const byPriority =
              TASK_PRIORITY_META[b.priority].weight -
              TASK_PRIORITY_META[a.priority].weight
            return byPriority !== 0
              ? byPriority
              : a.dueDate.localeCompare(b.dueDate)
          }),
      })),
    [filtered],
  )

  const hasFilters =
    Boolean(search.trim()) ||
    assignee !== 'all' ||
    priority !== 'all' ||
    dueFilter !== 'all'
  const activeCount = tasks.filter((task) => task.status !== 'done').length
  const deleteTargetTime = deleteTarget
    ? timeEntries.filter((entry) => entry.taskId === deleteTarget.id).length
    : 0

  function openCreate(status: TaskStatus = 'todo') {
    setEditing(null)
    setCreateStatus(status)
    setModalOpen(true)
  }

  function openEdit(task: Task) {
    setEditing(task)
    setModalOpen(true)
  }

  function handleSubmit(input: TaskInput, task: Task | null) {
    if (task) {
      updateTask(task.id, input)
      notify('Задача обновлена')
    } else {
      addTask(input)
      notify('Задача создана и добавлена на доску')
    }
    setModalOpen(false)
    setEditing(null)
  }

  function handleDuplicate(task: Task) {
    addTask({
      title: `${task.title} (копия)`,
      description: task.description,
      assigneeId: task.assigneeId,
      status: task.status,
      priority: task.priority,
      startDate: task.startDate,
      dueDate: task.dueDate,
      progress: task.progress,
      tags: [...task.tags],
    })
    notify('Задача продублирована — копия добавлена на доску')
    setModalOpen(false)
    setEditing(null)
  }

  function handleDragStart(taskId: string, event: DragEvent<HTMLElement>) {
    setDraggingId(taskId)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', taskId)
  }

  function handleDragEnd() {
    setDraggingId(null)
    setDragOver(null)
  }

  function handleDragOver(event: DragEvent<HTMLElement>, status: TaskStatus) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (dragOver !== status) setDragOver(status)
  }

  function handleDrop(event: DragEvent<HTMLElement>, status: TaskStatus) {
    event.preventDefault()

    const taskId = event.dataTransfer.getData('text/plain') || draggingId
    const task = tasks.find((item) => item.id === taskId)

    setDraggingId(null)
    setDragOver(null)

    if (!task || task.status === status) return

    moveTask(task.id, status)
    notify(`Задача перемещена в колонку «${TASK_STATUS_META[status].label}»`, 'info')
  }

  function resetFilters() {
    setSearch('')
    setAssignee('all')
    setPriority('all')
    setDueFilter('all')
  }

  return (
    <div className="page-stack">
      <section className="page-toolbar card page-toolbar--tasks" aria-label="Фильтры задач">
        <div className="search-field">
          <Search size={18} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск по названию или описанию…"
            aria-label="Поиск задач"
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
          value={assignee}
          onChange={(event) => setAssignee(event.target.value)}
          aria-label="Фильтр по исполнителю"
        >
          <option value="all">Все исполнители</option>
          {employees.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.fullName}
            </option>
          ))}
        </select>

        <select
          className="select-control select-control--compact"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          aria-label="Фильтр по приоритету"
        >
          <option value="all">Любой приоритет</option>
          {TASK_PRIORITIES.map((item) => (
            <option key={item} value={item}>
              {TASK_PRIORITY_META[item].label}
            </option>
          ))}
        </select>

        <select
          className="select-control select-control--compact"
          value={dueFilter}
          onChange={(event) => setDueFilter(event.target.value as DueFilter)}
          aria-label="Фильтр по сроку"
        >
          <option value="all">Все сроки</option>
          <option value="overdue">Просроченные</option>
          <option value="today">Срок сегодня</option>
          <option value="week">Ближайшие 7 дней</option>
        </select>

        <button
          type="button"
          className="button button--primary"
          onClick={() => openCreate('todo')}
          disabled={employees.length === 0}
          title={
            employees.length === 0
              ? 'Сначала добавьте хотя бы одного сотрудника'
              : undefined
          }
        >
          <Plus size={18} />
          Создать задачу
        </button>
      </section>

      <div className="board-meta">
        <p>
          <strong>{filtered.length}</strong> {pluralize(filtered.length, ['задача', 'задачи', 'задач'])}
          <span className="board-meta__dot">·</span>
          <strong>{activeCount}</strong> активных
        </p>
        <span className="board-meta__hint">
          <GripVertical size={15} />
          Перетаскивайте карточки между колонками
        </span>
      </div>

      {tasks.length === 0 ? (
        <section className="card">
          <EmptyState
            icon={SlidersHorizontal}
            title="Задач пока нет"
            description="Создайте первую задачу, назначьте исполнителя и установите срок — она появится на доске."
            action={
              <button
                type="button"
                className="button button--primary"
                onClick={() => openCreate('todo')}
                disabled={employees.length === 0}
              >
                <Plus size={18} />
                Создать задачу
              </button>
            }
          />
        </section>
      ) : filtered.length === 0 ? (
        <section className="card">
          <EmptyState
            icon={Search}
            title="Под фильтры ничего не подходит"
            description="Измените поисковый запрос, исполнителя или приоритет."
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
        </section>
      ) : (
        <div className="kanban-board">
          {columns.map((column) => (
            <section
              key={column.status}
              className={`kanban-column ${
                dragOver === column.status ? 'kanban-column--drag-over' : ''
              }`}
              onDragOver={(event) => handleDragOver(event, column.status)}
              onDrop={(event) => handleDrop(event, column.status)}
              aria-label={`Колонка ${column.meta.label}`}
            >
              <header className="kanban-column__header">
                <div className="kanban-column__title">
                  <span
                    className="kanban-column__dot"
                    style={{ backgroundColor: column.meta.color }}
                  />
                  <h3>{column.meta.label}</h3>
                  <span
                    className="kanban-column__count"
                    style={{
                      color: column.meta.color,
                      backgroundColor: column.meta.soft,
                    }}
                  >
                    {column.items.length}
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-button icon-button--sm"
                  onClick={() => openCreate(column.status)}
                  disabled={employees.length === 0}
                  aria-label={`Создать задачу в колонке ${column.meta.label}`}
                  title="Добавить задачу"
                >
                  <Plus size={17} />
                </button>
              </header>

              <div className="kanban-column__body">
                {column.items.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    employee={employees.find(
                      (employee) => employee.id === task.assigneeId,
                    )}
                    isDragging={draggingId === task.id}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onMove={(taskId, status) => {
                      moveTask(taskId, status)
                      notify(
                        `Задача перемещена в колонку «${TASK_STATUS_META[status].label}»`,
                        'info',
                      )
                    }}
                  />
                ))}

                {column.items.length === 0 && (
                  <div className="kanban-empty">
                    <span>Здесь пока пусто</span>
                    <small>
                      {hasFilters
                        ? 'В этой колонке нет задач под выбранные фильтры'
                        : 'Перетащите задачу сюда или нажмите «+»'}
                    </small>
                  </div>
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {hasFilters && filtered.length > 0 && (
        <div className="filters-reset-row">
          <span>Фильтры активны</span>
          <button type="button" className="text-button" onClick={resetFilters}>
            Сбросить фильтры
          </button>
        </div>
      )}

      <TaskModal
        open={modalOpen}
        task={editing}
        initialStatus={createStatus}
        employees={employees}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSubmit={handleSubmit}
        onDuplicate={handleDuplicate}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить задачу?"
        message={
          deleteTarget
            ? `Задача «${deleteTarget.title}» будет удалена без возможности восстановления.${
                deleteTargetTime > 0
                  ? ` Также удалятся ${deleteTargetTime} ${pluralize(
                      deleteTargetTime,
                      ['запись', 'записи', 'записей'],
                    )} учёта времени.`
                  : ''
              }`
            : ''
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteTask(deleteTarget.id)
          notify('Задача удалена', 'info')
          setDeleteTarget(null)
        }}
      />

      {/* Короткая подсказка для скринридеров и на случай, если фильтры скрыли часть задач. */}
      <span className="sr-only" aria-live="polite">
        {hasFilters
          ? `Найдено ${filtered.length} ${pluralize(filtered.length, ['задача', 'задачи', 'задач'])}`
          : ''}
      </span>
    </div>
  )
}
