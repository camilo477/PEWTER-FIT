import Dexie from 'dexie'
import { weeklyRoutine } from '../data/weeklyRoutine'
import { originalForMode } from '../data/workoutModes'
import { withoutRounds } from '../exercises'
import type { WeeklyPlan, Workout, WorkoutMode } from '../types/workout'
import { modeTemplates, templateVersions } from './database'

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

export async function readWeeklyPlan(date: string, day: Workout, alternative?: WorkoutMode): Promise<WeeklyPlan> {
  const original = alternative ? originalForMode(day, alternative) : day
  const { weekday } = original
  const versions = alternative ? modeTemplates : templateVersions
  const prefix = alternative ? [weekday, alternative] : [weekday]
  const key = [...prefix, date]
  // Las fechas locales YYYY-MM-DD se ordenan cronológicamente dentro de cada día.
  const [active, next] = await Promise.all([
    versions.where(':id').between([...prefix, Dexie.minKey], key, true, true).last(),
    versions.where(':id').between(key, [...prefix, Dexie.maxKey], false, true).first(),
  ])

  return { original, alternative, usual: active?.workout ?? original, nextEffectiveFrom: next?.effectiveFrom }
}

// Se ejecuta en la misma transacción que la escritura de la sesión.
export async function saveTemplateVersion(date: string, workout: Workout, now: string, mode?: WorkoutMode) {
  const { weekday } = workout
  const previous = mode ? await modeTemplates.get([weekday, mode, date]) : await templateVersions.get([weekday, date])
  const version = {
    weekday,
    effectiveFrom: date,
    workout: withoutRounds(workout),
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  }
  if (mode) await modeTemplates.put({ ...version, mode })
  else await templateVersions.put(version)
}
