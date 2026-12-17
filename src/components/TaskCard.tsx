import type { DragEvent } from 'react'
import {
  AlertCircle,
  CalendarDays,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react'
import { TASK_PRIORITY_META } from '../constants'
import type { Employee, Task } from '../types'
import { formatShortDate, isTaskOverdue } from '../utils/date'
import { getShortName } from '../utils/format'
import { Avatar } from './Avatar'

interface TaskCardProps {
  task: Task
  employee?: Employee
  isDragging: boolean
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onDragStart: (taskId: string, event: DragEvent<HTMLElement>) => void
  onDragEnd: () => void
  onMove: (taskId: string, status: Task['status']) => void
}

/** Карточка задачи на канбан-доске. Перетаскивается между колонками. */
export function TaskCard({
  task,
  employee,
  isDragging,
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
  onMove,
}: TaskCardProps) {
  const priority = TASK_PRIORITY_META[task.priority]
  const overdue = isTaskOverdue(task)

  return (
    <article
      className={`task-card ${isDragging ? 'task-card--dragging' : ''} ${
        overdue ? 'task-card--overdue' : ''
      }`}
      draggable
      onDragStart={(event) => onDragStart(task.id, event)}
      onDragEnd={onDragEnd}
      aria-label={`Задача: ${task.title}`}
    >
      <div className="task-card__top">
        <span
          className="priority-badge"
          style={{ color: priority.color, backgroundColor: priority.soft }}
        >
          <i style={{ backgroundColor: priority.color }} />
          {priority.label}
        </span>

        <div className="task-card__actions">
          <span className="task-card__grip" title="Перетащите, чтобы изменить статус">
            <GripVertical size={15} />
          </span>
          <button
            type="button"
            className="icon-button icon-button--xs"
            onClick={() => onEdit(task)}
            aria-label={`Редактировать задачу ${task.title}`}
            title="Редактировать"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="icon-button icon-button--xs icon-button--danger"
            onClick={() => onDelete(task)}
            aria-label={`Удалить задачу ${task.title}`}
            title="Удалить"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <button
        type="button"
        className="task-card__title"
        onClick={() => onEdit(task)}
      >
        {task.title}
      </button>

      {task.description && <p className="task-card__description">{task.description}</p>}

      <div className="task-card__meta">
        <div className="task-card__assignee">
          {employee ? (
            <>
              <Avatar
                name={employee.fullName}
                color={employee.color}
                size="xs"
              />
              <span>{getShortName(employee.fullName)}</span>
            </>
          ) : (
            <span className="task-card__unassigned">Без исполнителя</span>
          )}
        </div>
        <span className={`task-card__date ${overdue ? 'is-overdue' : ''}`}>
          <CalendarDays size={14} />
          {formatShortDate(task.dueDate)}
        </span>
      </div>

      {overdue && (
        <div className="task-card__warning">
          <AlertCircle size={14} />
          Срок истёк
        </div>
      )}

      <div className="task-card__progress">
        <div className="task-card__progress-head">
          <span>Прогресс</span>
          <strong>{task.progress}%</strong>
        </div>
        <div
          className="progress-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={task.progress}
          aria-label={`Выполнение задачи ${task.title}`}
        >
          <span
            className={task.status === 'done' ? 'is-done' : ''}
            style={{ width: `${task.progress}%` }}
          />
        </div>
      </div>

      {/* На планшетах без drag-and-drop статус можно сменить из выпадающего списка. */}
      <label className="task-card__status-mobile">
        <span className="sr-only">Статус задачи</span>
        <select
          value={task.status}
          onChange={(event) =>
            onMove(task.id, event.target.value as Task['status'])
          }
          aria-label="Изменить статус задачи"
        >
          <option value="todo">К выполнению</option>
          <option value="in_progress">В процессе</option>
          <option value="review">На проверке</option>
          <option value="done">Завершено</option>
        </select>
      </label>
    </article>
  )
}
