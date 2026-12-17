import { MAX_WORKLOAD_POINTS, TASK_PRIORITY_META } from '../constants'
import type { Task } from '../types'
import { clampPercent } from './format'

/** Активные задачи сотрудника — всё, что ещё не завершено. */
export function getActiveTasks(employeeId: string, tasks: Task[]): Task[] {
  return tasks.filter(
    (task) => task.assigneeId === employeeId && task.status !== 'done',
  )
}

/**
 * Загрузка сотрудника в процентах.
 * Каждая активная задача имеет вес по приоритету, сумма весов делится на 6.
 * Такая модель учитывает не только количество, но и сложность задач.
 */
export function calculateWorkload(employeeId: string, tasks: Task[]): number {
  const points = getActiveTasks(employeeId, tasks).reduce(
    (sum, task) => sum + TASK_PRIORITY_META[task.priority].weight,
    0,
  )
  return clampPercent((points / MAX_WORKLOAD_POINTS) * 100)
}

/** Пересекающиеся задачи одного сотрудника (для диаграммы Ганта). */
export function findConflictingTaskIds(tasks: Task[]): Set<string> {
  const conflicting = new Set<string>()

  tasks.forEach((first, firstIndex) => {
    tasks.slice(firstIndex + 1).forEach((second) => {
      if (first.assigneeId !== second.assigneeId) return

      const overlaps =
        first.startDate <= second.dueDate && second.startDate <= first.dueDate

      if (overlaps) {
        conflicting.add(first.id)
        conflicting.add(second.id)
      }
    })
  })

  return conflicting
}

/** Среднее время выполнения задач в днях (от старта до фактического завершения). */
export function averageCompletionDays(tasks: Task[]): number | null {
  const completed = tasks.filter(
    (task) => task.status === 'done' && task.completedAt,
  )

  if (completed.length === 0) return null

  const total = completed.reduce((sum, task) => {
    const start = new Date(`${task.startDate}T00:00:00`).getTime()
    const end = new Date(`${task.completedAt}T00:00:00`).getTime()
    return sum + Math.max(0, Math.round((end - start) / 86_400_000))
  }, 0)

  return Math.round((total / completed.length) * 10) / 10
}
