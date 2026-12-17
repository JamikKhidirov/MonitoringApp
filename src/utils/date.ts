import type { Task } from '../types'
import { pluralize } from './format'

const MS_IN_DAY = 86_400_000

/** Локальная дата без сдвига часового пояса. */
export function formatISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseISODate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function todayISO(): string {
  return formatISODate(new Date())
}

export function addDays(isoDate: string, days: number): string {
  const date = parseISODate(isoDate)
  date.setDate(date.getDate() + days)
  return formatISODate(date)
}

export function diffInDays(fromISO: string, toISO: string): number {
  return Math.round(
    (parseISODate(toISO).getTime() - parseISODate(fromISO).getTime()) / MS_IN_DAY,
  )
}

export function formatShortDate(isoDate: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
  })
    .format(parseISODate(isoDate))
    .replace('.', '')
}

export function formatDateWithYear(isoDate: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseISODate(isoDate))
}

export function formatWeekdayShort(isoDate: string): string {
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'short' })
    .format(parseISODate(isoDate))
    .replace('.', '')
}

export function formatMonthShort(isoDate: string): string {
  return new Intl.DateTimeFormat('ru-RU', { month: 'short' })
    .format(parseISODate(isoDate))
    .replace('.', '')
}

export function isWeekend(isoDate: string): boolean {
  const day = parseISODate(isoDate).getDay()
  return day === 0 || day === 6
}

/** Массив дат включительно: eachDay('2026-01-01', '2026-01-03') → 3 даты. */
export function eachDay(fromISO: string, toISO: string): string[] {
  const days: string[] = []
  let cursor = fromISO
  let guard = 0

  while (cursor <= toISO && guard < 370) {
    days.push(cursor)
    cursor = addDays(cursor, 1)
    guard += 1
  }

  return days
}

export function lastNDays(count: number, endISO = todayISO()): string[] {
  return Array.from({ length: count }, (_, index) =>
    addDays(endISO, index - count + 1),
  )
}

/** Задача просрочена, если срок прошёл, а статус ещё не «Завершено». */
export function isTaskOverdue(task: Task): boolean {
  return task.status !== 'done' && task.dueDate < todayISO()
}

/** Задача выполнена с опозданием (используется в отчётах). */
export function isTaskLate(task: Task): boolean {
  if (task.status === 'done') {
    return Boolean(task.completedAt && task.completedAt > task.dueDate)
  }
  return task.dueDate < todayISO()
}

/** Человекопонятная подпись к сроку задачи. */
export function formatDueLabel(dueDate: string): string {
  const days = diffInDays(todayISO(), dueDate)

  if (days < 0) {
    const overdue = Math.abs(days)
    return `Просрочено на ${overdue} ${pluralize(overdue, ['день', 'дня', 'дней'])}`
  }
  if (days === 0) return 'Срок сегодня'
  if (days === 1) return 'Срок завтра'
  if (days <= 4) return `Осталось ${days} ${pluralize(days, ['день', 'дня', 'дней'])}`

  return `До ${formatShortDate(dueDate)}`
}

export function startOfMonthISO(date = new Date()): string {
  return formatISODate(new Date(date.getFullYear(), date.getMonth(), 1))
}

export function endOfMonthISO(date = new Date()): string {
  return formatISODate(new Date(date.getFullYear(), date.getMonth() + 1, 0))
}

export function startOfQuarterISO(date = new Date()): string {
  const quarterStartMonth = Math.floor(date.getMonth() / 3) * 3
  return formatISODate(new Date(date.getFullYear(), quarterStartMonth, 1))
}

export function endOfQuarterISO(date = new Date()): string {
  const quarterEndMonth = Math.floor(date.getMonth() / 3) * 3 + 2
  return formatISODate(new Date(date.getFullYear(), quarterEndMonth + 1, 0))
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate)
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
