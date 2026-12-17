/** Склонение русских существительных: 1 задача, 2 задачи, 5 задач. */
export function pluralize(count: number, forms: [string, string, string]): string {
  const abs = Math.abs(count)
  const lastTwo = abs % 100
  const lastOne = abs % 10

  if (lastTwo >= 11 && lastTwo <= 14) return forms[2]
  if (lastOne === 1) return forms[0]
  if (lastOne >= 2 && lastOne <= 4) return forms[1]
  return forms[2]
}

/** Число часов в русском формате: 4,5 ч. */
export function formatHours(hours: number): string {
  return `${new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 1,
  }).format(hours)} ч`
}

/** Инициалы для аватара: «Анна Смирнова» → «АС». */
export function getInitials(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/** Короткое имя: «Анна Смирнова» → «Анна С.». */
export function getShortName(fullName: string): string {
  const [first, second] = fullName.trim().split(/\s+/)
  return second ? `${first} ${second[0]}.` : first
}

/** Процент с защитой от некорректных значений. */
export function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}
