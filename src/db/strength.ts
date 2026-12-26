import Dexie from 'dexie'
import { weeklyRoutine } from '../data/weeklyRoutine'
import { canTrack } from '../performance'
import { strengthTrends } from '../strength'
import type { Workout } from '../types/workout'
import { db, modeTemplates, performances, sessions, templateVersions } from './database'

export interface StrengthExercise {
  id: string
  name: string
  workout: string
  date: string
}

export function readStrengthExercises(today: string) {
  const exercises = new Map<string, StrengthExercise>()
  function collect(workout: Workout, date: string) {
    for (const group of workout.groups) {
      for (const exercise of group.exercises) {
        if (!canTrack(exercise)) continue
        const { id, name } = exercise
        const previous = exercises.get(id)
        // Preferir el nombre más reciente sin anticipar cambios programados.
        if (previous && previous.date <= today && (date > today || date < previous.date)) continue
        exercises.set(id, { id, name, workout: workout.name, date })
      }
    }
  }

  return db.transaction('r', sessions, templateVersions, modeTemplates, async () => {
    for (const workout of weeklyRoutine) collect(workout, '')
    await templateVersions.each(({ workout, effectiveFrom }) => collect(workout, effectiveFrom))
    await modeTemplates.each(({ workout, effectiveFrom }) => collect(workout, effectiveFrom))
    // Cada registro de series fija una copia de su rutina con el nombre del ejercicio.
    await sessions.each(({ workoutSnapshot, date }) => collect(workoutSnapshot, date))
    return [...exercises.values()]
  })
}

export async function readStrengthHistory(id: string, today: string) {
  const records = await performances.where('[exerciseId+date]')
    .between([id, Dexie.minKey], [id, today], true, true).reverse().toArray()
  return strengthTrends(records)
}
