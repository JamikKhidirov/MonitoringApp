import {
  APP_DATA_VERSION,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../constants'
import type {
  AppData,
  Employee,
  Task,
  TaskPriority,
  TaskStatus,
  TimeEntry,
} from '../types'
import { todayISO } from './date'

const BACKUP_APP = 'teampulse'

interface BackupEnvelope {
  app: typeof BACKUP_APP
  version: number
  exportedAt: string
  data: AppData
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string'
}

function isEmployee(value: unknown): value is Employee {
  if (!isRecord(value)) return false
  return (
    isText(value.id) &&
    isText(value.fullName) &&
    isText(value.position) &&
    isText(value.department) &&
    isText(value.email) &&
    isText(value.phone) &&
    isText(value.color) &&
    isText(value.createdAt)
  )
}

function isTask(value: unknown): value is Task {
  if (!isRecord(value)) return false
  return (
    isText(value.id) &&
    isText(value.title) &&
    isText(value.description) &&
    isText(value.assigneeId) &&
    TASK_STATUSES.includes(value.status as TaskStatus) &&
    TASK_PRIORITIES.includes(value.priority as TaskPriority) &&
    isText(value.startDate) &&
    isText(value.dueDate) &&
    typeof value.progress === 'number' &&
    Number.isFinite(value.progress) &&
    value.progress >= 0 &&
    value.progress <= 100 &&
    isText(value.createdAt) &&
    (value.completedAt === undefined || isText(value.completedAt)) &&
    Array.isArray(value.tags) &&
    value.tags.every(isText)
  )
}

function isTimeEntry(value: unknown): value is TimeEntry {
  if (!isRecord(value)) return false
  return (
    isText(value.id) &&
    isText(value.employeeId) &&
    isText(value.taskId) &&
    isText(value.date) &&
    typeof value.hours === 'number' &&
    Number.isFinite(value.hours) &&
    value.hours > 0 &&
    isText(value.comment) &&
    isText(value.createdAt)
  )
}

function hasUniqueIds(items: Array<{ id: string }>): boolean {
  return new Set(items.map((item) => item.id)).size === items.length
}

/** Проверяем структуру данных из localStorage или резервной копии. */
export function isValidAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false
  if (value.version !== APP_DATA_VERSION) return false
  if (
    !Array.isArray(value.employees) ||
    !Array.isArray(value.tasks) ||
    !Array.isArray(value.timeEntries)
  ) {
    return false
  }
  if (!value.employees.every(isEmployee)) return false
  if (!value.tasks.every(isTask)) return false
  if (!value.timeEntries.every(isTimeEntry)) return false
  if (value.seededAt !== undefined && !isText(value.seededAt)) return false

  if (
    !hasUniqueIds(value.employees) ||
    !hasUniqueIds(value.tasks) ||
    !hasUniqueIds(value.timeEntries)
  ) {
    return false
  }

  const employeeIds = new Set(value.employees.map((employee) => employee.id))
  const taskIds = new Set(value.tasks.map((task) => task.id))

  // Ссылки не должны вести на несуществующих сотрудников и задачи.
  if (value.tasks.some((task) => !employeeIds.has(task.assigneeId))) return false
  if (
    value.timeEntries.some(
      (entry) =>
        !employeeIds.has(entry.employeeId) || !taskIds.has(entry.taskId),
    )
  ) {
    return false
  }

  return true
}

/** Собирает резервную копию всех данных приложения в формате JSON. */
export function buildBackup(data: AppData): BackupEnvelope {
  return {
    app: BACKUP_APP,
    version: APP_DATA_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  }
}

/** Скачивает резервную копию в формате JSON и возвращает имя файла. */
export function downloadBackup(data: AppData): string {
  const filename = `teampulse-backup-${todayISO()}.json`
  const blob = new Blob([JSON.stringify(buildBackup(data), null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return filename
}

/**
 * Разбирает и проверяет резервную копию.
 * Поддерживает как новый формат с обёрткой { app, version, data }, так и «сырой» объект AppData.
 */
export function parseBackup(text: string): AppData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('Не удалось прочитать файл: это не корректный JSON.')
  }

  if (isRecord(parsed) && parsed.app === BACKUP_APP && 'data' in parsed) {
    if (parsed.version !== APP_DATA_VERSION) {
      throw new Error(
        `Версия резервной копии не поддерживается (ожидается v${APP_DATA_VERSION}).`,
      )
    }
    if (isValidAppData(parsed.data)) return parsed.data
    throw new Error(
      'Файл повреждён или создан в другой версии приложения. Проверьте структуру данных.',
    )
  }

  if (isValidAppData(parsed)) return parsed

  throw new Error(
    'Файл не похож на резервную копию TeamPulse. Выберите JSON, сохранённый кнопкой «Экспорт данных».',
  )
}
