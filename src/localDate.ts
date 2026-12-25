export function dateId(date: Date) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Mediodía local evita interpretar una fecha sin hora como medianoche UTC.
export function localDate(id: string) {
  return new Date(`${id}T12:00:00`)
}

export function isMeasurementDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && dateId(localDate(date)) === date && date <= dateId(new Date())
}

export function addDays(date: Date, days: number) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function formatDate(date: Date) {
  const text = date.toLocaleDateString('es-ES', { dateStyle: 'full' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}
