import Dexie, { liveQuery } from 'dexie'
import { allDone, compatible, defaultSettings, hasValues, kindOf, plannedSets, usesWeight } from '../performance'
import type { ExercisePerformance, SetAction, SetExercise, WeightSettings } from '../types/performance'
import { performances, weightPreferences } from './database'

export interface SetReference {
  preferences: WeightSettings
  previous?: ExercisePerformance
}

export function observeReference(date: string, exercise: SetExercise, receive: (data: SetReference | null) => void) {
  const id = exercise.id
  const subscription = liveQuery(async () => {
    const [preferences, previous] = await Promise.all([
      weightPreferences.get(id),
      performances.where('[exerciseId+date]').between([id, Dexie.minKey], [id, date], true, false)
        .reverse().filter((record) => compatible(record, exercise) && record.sets.some((set) => set.completed))
        .first(),
    ])
    return { preferences: preferences ?? defaultSettings(exercise), previous }
  }).subscribe({ next: receive, error: () => receive(null) })
  return () => subscription.unsubscribe()
}

// Participa en la transacción que fija la sesión y sus marcas manuales.
export async function applySetAction(date: string, exercise: SetExercise, action: SetAction, now: string) {
  const exerciseId = exercise.id
  const current = await performances.get([date, exerciseId])
  const preferences = await weightPreferences.get(exerciseId) ?? defaultSettings(exercise)
  if (action.type === 'settings') {
    const { mode, unit } = { ...preferences, ...action.change }
    await weightPreferences.put({ exerciseId, mode, unit })
    if (current && !current.sets.some(hasValues)) {
      await performances.update([date, exerciseId], { mode, unit, updatedAt: now })
    }
    return
  }

  const record: ExercisePerformance = current ?? {
    date, exerciseId, kind: kindOf(exercise), per: exercise.per,
    mode: preferences.mode, unit: preferences.unit, sets: plannedSets(exercise.sets), updatedAt: now,
  }
  if (!compatible(record, exercise)) return
  let reopen = false
  if (action.type === 'add') {
    record.sets.push({ id: crypto.randomUUID(), additional: true, completed: false })
    reopen = true
  } else {
    const row = record.sets.find((set) => set.id === action.id)
    if (!row) return
    switch (action.type) {
      case 'weight':
        if (!usesWeight(record)) return
        row.weight = action.value
        break
      case 'amount':
        row.amount = action.value
        break
      case 'toggle':
        row.completed = !row.completed
        if (row.completed) {
          row.amount ??= action.amount
          if (usesWeight(record) && row.weight === undefined) row.weight = action.weight
        } else {
          reopen = true
        }
        break
      case 'remove':
        if (!row.additional || (row.completed && !action.confirmed)) return
        record.sets = record.sets.filter((set) => set.id !== action.id)
    }
  }
  record.updatedAt = now
  await performances.put(record)
  return { clearManual: reopen || allDone(record) }
}
