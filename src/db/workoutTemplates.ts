import Dexie from 'dexie'
import { weeklyRoutine } from '../data/weeklyRoutine'
import { withoutRounds } from '../exercises'
import type { WeeklyPlan, Workout } from '../types/workout'
import { templateVersions } from './database'

// Para cada día semanal basta la versión vigente al inicio y los cambios del mes.
export async function readMonthTemplates(first: string, last: string) {
  const plans = await Promise.all(weeklyRoutine.map(async (original) => {
    const { weekday } = original
    const versions = await templateVersions.where(':id')
      .between([weekday, Dexie.minKey], [weekday, last], true, true)
      .reverse().until((version) => version.effectiveFrom <= first, true).toArray()
    return { original, versions }
  }))

  return (date: string, weekday: number) => {
    const { original, versions } = plans.find((plan) => plan.original.weekday === weekday)!
    return versions.find((version) => version.effectiveFrom <= date)?.workout ?? original
  }
}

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
