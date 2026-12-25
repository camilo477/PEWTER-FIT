import Dexie, { liveQuery } from 'dexie'
import { weeklyRoutine } from '../data/weeklyRoutine'
import { checkIds, reconcileProgress } from '../exercises'
import { addDays, dateId, localDate } from '../localDate'
import type { WeeklyPlan, Workout, WorkoutSession } from '../types/workout'
import { db, sessions, templateVersions, videoAssociations } from './database'
import { readWeeklyPlan, saveTemplateVersion } from './workoutTemplates'

export type SessionResult =
  | { date: string; status: 'ready'; workout: Workout; completedIds: string[]; plan: WeeklyPlan }
  | { date: string; status: 'error' }

function followsTemplate(session: WorkoutSession) {
  return session.followsTemplate && !session.completedIds.length
}

async function readDay(date: string) {
  const weekday = localDate(date).getDay()
  const original = weeklyRoutine.find((day) => day.weekday === weekday)!
  const [session, plan] = await Promise.all([sessions.get(date), readWeeklyPlan(date, original)])
  const pinned = session && !followsTemplate(session) ? session : undefined
  return {
    plan,
    workout: pinned?.workoutSnapshot ?? plan.usual,
    completedIds: pinned?.completedIds ?? [],
  }
}

export interface CopySource {
  date: string
  workout: Workout
  hasVideo: boolean
}

export function readCopyWeek(monday: Date, destination: string) {
  return db.transaction('r', sessions, templateVersions, videoAssociations, async () => {
    const dates = Array.from({ length: 7 }, (_, index) => dateId(addDays(monday, index)))
    const choices = await Promise.all(dates.filter((date) => date !== destination).map(async (date) => {
      const { workout } = await readDay(date)
      if (workout.isRest) return
      const video = await videoAssociations.get(`workout:${workout.id}`)
      return { date, workout, hasVideo: !!video }
    }))
    return choices.filter((choice): choice is CopySource => !!choice)
  })
}

export function observeSession(date: string, receive: (result: SessionResult) => void) {
  const failure: SessionResult = { date, status: 'error' }
  if (!Dexie.dependencies.indexedDB) {
    receive(failure)
    return
  }

  const subscription = liveQuery(async (): Promise<SessionResult> => {
    try {
      if (!db.isOpen()) await db.open()
      const day = await db.transaction('r', sessions, templateVersions, () => readDay(date))
      return { date, status: 'ready', ...day }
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
    // Una sustitución en otra pestaña puede haber retirado el ejercicio.
    if (session && !followsTemplate(session)) {
      const available = new Set(session.workoutSnapshot.groups.flatMap((group) => group.exercises.flatMap(checkIds)))
      if (ids.some((id) => !available.has(id))) return
    }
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

export type SaveScope = 'date' | 'weekly' | 'follow' | 'nextWeek'

interface SaveOptions {
  confirmedLoss?: string[]
  copyVideoFrom?: string
}

export async function saveWorkoutSession(
  date: string, workout: Workout, scope: SaveScope = 'date', options: SaveOptions = {},
) {
  const selected = localDate(date)
  if (workout.weekday !== selected.getDay() || !workout.name.trim() ||
    (workout.isRest ? workout.groups.length > 0 : !workout.groups.some((group) => group.exercises.length))) {
    throw new Error('El entrenamiento no es válido para esta fecha.')
  }

  if (!db.isOpen()) await db.open()
  return db.transaction('rw', sessions, templateVersions, videoAssociations, async () => {
    const now = new Date().toISOString()
    if (scope === 'nextWeek') {
      const next = dateId(addDays(selected, 7))
      if (!workout.isRest || await templateVersions.get([workout.weekday, next])) {
        throw new Error('Ya hay una rutina programada para esa fecha.')
      }
      await saveTemplateVersion(next, workout, now)
      return
    }

    // Puede haber nuevas marcas desde que se abrió el editor.
    const current = await sessions.get(date)
    const snapshot = structuredClone(workout)
    const exercises = snapshot.groups.flatMap((group) => group.exercises)
    // Al restaurar, conserva también las marcas por estiramiento de sesiones antiguas.
    for (const old of current?.workoutSnapshot.groups.flatMap((group) => group.exercises) ?? []) {
      if (!old.rounds || current?.workoutId !== snapshot.id) continue
      const match = exercises.find((exercise) => exercise.id === old.id)
      if (match) match.rounds = old.rounds
    }
    const { retained, lost } = reconcileProgress(
      current?.workoutSnapshot ?? workout, new Set(current?.completedIds), snapshot,
    )
    // Ninguna escritura hasta confirmar las marcas que se perderían, incluso entre pestañas.
    if (lost.some((id) => !options.confirmedLoss?.includes(id))) return { lost }

    await sessions.put({
      date,
      workoutId: snapshot.id,
      workoutSnapshot: snapshot,
      completedIds: retained,
      ...(scope === 'follow' && !current?.completedIds.length && { followsTemplate: true }),
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
    })
    if (scope === 'weekly') await saveTemplateVersion(date, workout, now)
    if (options.copyVideoFrom && !workout.isRest) {
      const video = await videoAssociations.get(`workout:${options.copyVideoFrom}`)
      if (video) await videoAssociations.add({ ...video, target: `workout:${workout.id}` })
    }
  })
}
