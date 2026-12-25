import Dexie from 'dexie'
import { withoutRounds } from '../exercises'
import type { WeeklyPlan, Workout } from '../types/workout'
import { templateVersions } from './database'

export async function readWeeklyPlan(date: string, original: Workout): Promise<WeeklyPlan> {
  const { weekday } = original
  const key = [weekday, date]
  // Las fechas locales YYYY-MM-DD se ordenan cronológicamente dentro de cada día.
  const [active, [next]] = await Promise.all([
    templateVersions.where(':id').between([weekday, Dexie.minKey], key, true, true).last(),
    templateVersions.where(':id').between(key, [weekday, Dexie.maxKey], false, true)
      .limit(1).primaryKeys(),
  ])

  return { original, usual: active?.workout ?? original, nextEffectiveFrom: next?.[1] }
}

// Se ejecuta en la misma transacción que la escritura de la sesión.
export async function saveTemplateVersion(date: string, workout: Workout, now: string) {
  const { weekday } = workout
  const previous = await templateVersions.get([weekday, date])
  await templateVersions.put({
    weekday,
    effectiveFrom: date,
    workout: withoutRounds(workout),
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  })
}
