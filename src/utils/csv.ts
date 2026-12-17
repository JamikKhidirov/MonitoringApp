/** Экранирование значения для CSV с разделителем «;» (удобно для Excel в RU-локали). */
function escapeCsvValue(value: string | number): string {
  const text = String(value)
  if (/[;"\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

/**
 * Скачивание CSV-файла.
 * BOM в начале нужен, чтобы Excel корректно распознал кириллицу в UTF-8.
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>,
): void {
  const content = [headers, ...rows]
    .map((row) => row.map(escapeCsvValue).join(';'))
    .join('\r\n')

  const blob = new Blob([`\uFEFF${content}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
