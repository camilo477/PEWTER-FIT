import { addDays, dateId, localDate } from './localDate'
import type { WorkoutStopwatch } from './types/workout'

export interface CalendarDay {
  date: string
  name: string
  location: string | null
  isRest: boolean
  stopwatch?: WorkoutStopwatch
  count: number
  total: number
  completedSets: number
  hasCardio: boolean
}

export const statusLabels = {
  complete: 'Completado',
  partial: 'Parcial',
  missing: 'Sin registro',
  rest: 'Descanso',
  pending: 'Pendiente',
  planned: 'Programado',
}

export function datesInMonth(month: string) {
  const first = localDate(`${month}-01`)
  const last = new Date(first)
  last.setMonth(first.getMonth() + 1, 0)
  return Array.from({ length: last.getDate() }, (_, index) => dateId(addDays(first, index)))
}

export function moveMonth(date: string, step: number) {
  const target = localDate(date)
  const day = target.getDate()
  target.setMonth(target.getMonth() + step + 1, 0)
  target.setDate(Math.min(day, target.getDate()))
  return dateId(target)
}

export function hasRecordedTime(watch?: WorkoutStopwatch) {
  return !!watch && (watch.status === 'running' || watch.elapsedMs > 0)
}

export function dayStatus(day: CalendarDay, today: string, trackingStart: string | null): keyof typeof statusLabels {
  if (day.isRest) return 'rest'
  if (day.date > today) return 'planned'
  if (day.total > 0 && day.count === day.total) return 'complete'
  if (day.count || day.completedSets || day.hasCardio || hasRecordedTime(day.stopwatch)) return 'partial'
  if (day.date === today) return 'pending'
  return trackingStart && day.date >= trackingStart ? 'missing' : 'planned'
}
