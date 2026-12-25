import { datesInMonth, hasRecordedTime, type CalendarDay } from '../calendar'
import { localDate } from '../localDate'
import { workoutProgress } from '../performance'
import type { ExercisePerformance } from '../types/performance'
import { db, performances, sessions, templateVersions } from './database'
import { resolveDay } from './workoutSessions'
import { readMonthTemplates } from './workoutTemplates'

// Ambos cursores avanzan por fecha y se detienen en la primera actividad.
// Una serie confirmada limita el tramo en el que hace falta buscar marcas anteriores.
export function readTrackingStart(today: string) {
  return db.transaction('r', sessions, performances, async () => {
    const firstSet = await performances.where('date').belowOrEqual(today)
      .filter((record) => record.sets.some((set) => set.completed)).first()
    const firstSession = await sessions.where('date').belowOrEqual(firstSet?.date ?? today)
      .filter(({ workoutSnapshot, completedIds, stopwatch }) => {
        if (workoutSnapshot.isRest) return false
        return hasRecordedTime(stopwatch) ||
          (completedIds.length > 0 && workoutProgress(workoutSnapshot, completedIds, []).count > 0)
      }).first()
    return firstSession?.date ?? firstSet?.date ?? null
  })
}

export function readCalendarMonth(month: string) {
  const dates = datesInMonth(month)
  const first = dates[0]!
  const last = dates[dates.length - 1]!
  return db.transaction('r', sessions, performances, templateVersions, async () => {
    const [saved, results, usualFor] = await Promise.all([
      sessions.where('date').between(first, last, true, true).toArray(),
      performances.where('date').between(first, last, true, true).toArray(),
      readMonthTemplates(first, last),
    ])
    const byDate = new Map(saved.map((session) => [session.date, session]))
    const records = new Map<string, ExercisePerformance[]>()
    for (const record of results) {
      const group = records.get(record.date) ?? []
      group.push(record)
      records.set(record.date, group)
    }

    return dates.map((date): CalendarDay => {
      const usual = usualFor(date, localDate(date).getDay())
      const day = resolveDay(usual, byDate.get(date), records.get(date) ?? [])
      const { count, total, completedSets } = workoutProgress(day.workout, day.completedIds, day.records)
      const { name, location, isRest } = day.workout
      return { date, name, location, isRest, stopwatch: day.stopwatch, count, total, completedSets }
    })
  })
}
