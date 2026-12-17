import type { TaskPriority, TaskStatus } from './types'

/** Ключ и версия локального хранилища. При изменении структуры данных версию нужно увеличить. */
export const STORAGE_KEY = 'monitoring-app-data-v1'
export const APP_DATA_VERSION = 1
export const THEME_KEY = 'monitoring-theme'

/** Сколько дней до дедлайна считается «приближающимся сроком». */
export const UPCOMING_DAYS = 3

/** Максимальная «стоимость» активных задач для расчёта загрузки сотрудника. */
export const MAX_WORKLOAD_POINTS = 6

export const DEPARTMENTS = [
  'Проектный офис',
  'Разработка',
  'Дизайн',
  'Тестирование',
  'Аналитика',
  'HR',
] as const

export const TASK_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'review', 'done']

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; shortLabel: string; color: string; soft: string }
> = {
  todo: {
    label: 'К выполнению',
    shortLabel: 'К выполнению',
    color: '#94a3b8',
    soft: 'rgba(148, 163, 184, 0.14)',
  },
  in_progress: {
    label: 'В процессе',
    shortLabel: 'В процессе',
    color: '#6366f1',
    soft: 'rgba(99, 102, 241, 0.14)',
  },
  review: {
    label: 'На проверке',
    shortLabel: 'На проверке',
    color: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.15)',
  },
  done: {
    label: 'Завершено',
    shortLabel: 'Завершено',
    color: '#10b981',
    soft: 'rgba(16, 185, 129, 0.14)',
  },
}

export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'critical']

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; color: string; soft: string; weight: number }
> = {
  low: {
    label: 'Низкий',
    color: '#0ea5e9',
    soft: 'rgba(14, 165, 233, 0.13)',
    weight: 1,
  },
  medium: {
    label: 'Средний',
    color: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.14)',
    weight: 1.5,
  },
  high: {
    label: 'Высокий',
    color: '#f97316',
    soft: 'rgba(249, 115, 22, 0.14)',
    weight: 2,
  },
  critical: {
    label: 'Критический',
    color: '#ef4444',
    soft: 'rgba(239, 68, 68, 0.14)',
    weight: 3,
  },
}

/** Палитра для аватаров сотрудников. */
export const AVATAR_COLORS = [
  '#6366f1',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
  '#ef4444',
  '#3b82f6',
]
