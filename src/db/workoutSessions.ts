import Dexie, { liveQuery } from 'dexie'
import { checkIds } from '../exercises'
import type { WeeklyPlan, Workout, WorkoutSession } from '../types/workout'
import { db, sessions, templateVersions } from './database'
import { readWeeklyPlan, saveTemplateVersion } from './workoutTemplates'

export type SessionResult =
  | { date: string; status: 'ready'; session: WorkoutSession | undefined; plan: WeeklyPlan }
  | { date: string; status: 'error' }

function followsTemplate(session: WorkoutSession) {
  return session.followsTemplate && !session.completedIds.length
}

export function observeSession(date: string, original: Workout, receive: (result: SessionResult) => void) {
  const failure: SessionResult = { date, status: 'error' }
  if (!Dexie.dependencies.indexedDB) {
    receive(failure)
    return
  }

  const subscription = liveQuery(async (): Promise<SessionResult> => {
    try {
      if (!db.isOpen()) await db.open()
      return await db.transaction('r', sessions, templateVersions, async (): Promise<SessionResult> => {
        const [session, plan] = await Promise.all([sessions.get(date), readWeeklyPlan(date, original)])
        return {
          date, status: 'ready', plan,
          session: session && !followsTemplate(session) ? session : undefined,
        }
      })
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
    if (session && !followsTemplate(session)) {
      await sessions.update(date, progress)
    } else {
      // La primera marca vuelve a fijar la rutina visible para esta fecha.
      await sessions.put({
        date,
        workoutId: workout.id,
        workoutSnapshot: structuredClone(workout),
        createdAt: session?.createdAt ?? now,
        ...progress,
      })
    }
  })
}

export type SaveScope = 'date' | 'weekly' | 'follow'

export async function saveWorkoutSession(date: string, workout: Workout, scope: SaveScope = 'date') {
  if (workout.isRest || !workout.groups.some((group) => group.exercises.length)) {
    throw new Error('Se requiere al menos un ejercicio.')
  }

  if (!db.isOpen()) await db.open()
  await db.transaction('rw', sessions, templateVersions, async () => {
    // Puede haber nuevas marcas desde que se abrió el editor.
    const current = await sessions.get(date)
    const snapshot = structuredClone(workout)
    const exercises = snapshot.groups.flatMap((group) => group.exercises)
    // Al restaurar, conserva también las marcas por estiramiento de sesiones antiguas.
    for (const old of current?.workoutSnapshot.groups.flatMap((group) => group.exercises) ?? []) {
      if (!old.rounds) continue
      const match = exercises.find((exercise) => exercise.id === old.id)
      if (match) match.rounds = old.rounds
    }
    const retained = new Set(exercises.flatMap(checkIds))
    const now = new Date().toISOString()
    await sessions.put({
      date,
      workoutId: current?.workoutId ?? workout.id,
      workoutSnapshot: snapshot,
      completedIds: current?.completedIds.filter((id) => retained.has(id)) ?? [],
      ...(scope === 'follow' && !current?.completedIds.length && { followsTemplate: true }),
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
    })
    if (scope === 'weekly') await saveTemplateVersion(date, workout, now)
  })
}
