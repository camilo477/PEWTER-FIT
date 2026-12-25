import Dexie, { liveQuery } from 'dexie'
import type { Workout, WorkoutSession } from '../types/workout'
import { db, sessions } from './database'

export type SessionResult =
  | { date: string; status: 'ready'; session: WorkoutSession | undefined }
  | { date: string; status: 'error' }

export function observeSession(date: string, receive: (result: SessionResult) => void) {
  const failure: SessionResult = { date, status: 'error' }
  if (!Dexie.dependencies.indexedDB) {
    receive(failure)
    return
  }

  const subscription = liveQuery(async (): Promise<SessionResult> => {
    try {
      if (!db.isOpen()) await db.open()
      return { date, status: 'ready', session: await sessions.get(date) }
    } catch {
      return failure
    }
  }).subscribe({ next: receive, error: () => receive(failure) })

  return () => subscription.unsubscribe()
}

export interface CheckChange {
  date: string
  workout: Workout
  ids: string[]
}

export async function toggleSessionChecks({ date, workout, ids }: CheckChange) {
  if (workout.isRest || ids.length === 0) return
  if (!db.isOpen()) await db.open()

  // Cada cambio parte de la última escritura confirmada, incluso entre pestañas.
  await db.transaction('rw', sessions, async () => {
    const session = await sessions.get(date)
    const completed = new Set(session?.completedIds)
    const clear = ids.every((id) => completed.has(id))
    for (const id of ids) {
      if (clear) completed.delete(id)
      else completed.add(id)
    }

    const now = new Date().toISOString()
    const progress = { completedIds: [...completed], updatedAt: now }
    if (session) {
      await sessions.update(date, progress)
    } else {
      await sessions.add({
        date,
        workoutId: workout.id,
        workoutSnapshot: structuredClone(workout),
        createdAt: now,
        ...progress,
      })
    }
  })
}
