import Dexie, { liveQuery } from 'dexie'
import { includesCardio, type CardioRecord } from '../cardio'
import { weeklyRoutine } from '../data/weeklyRoutine'
import { defaultMode, wednesdaySwap } from '../data/workoutModes'
import { checkIds, reconcileProgress } from '../exercises'
import { addDays, dateId, localDate } from '../localDate'
import { nativeCardio } from '../nativeCardio'
import { allDone, canTrack, kindOf, reconcileSets } from '../performance'
import { nextStopwatch, type StopwatchAction } from '../stopwatch'
import type { ExercisePerformance, ProgressLoss, SetAction, SetExercise } from '../types/performance'
import type { SetTimer } from '../types/timer'
import type { WeeklyPlan, Workout, WorkoutMode, WorkoutSession } from '../types/workout'
import {
  cardioRecords, db, exerciseRests, modeTemplates, performances, sessions, templateVersions, timerPreferences, timers,
  videoAssociations, weightPreferences,
} from './database'
import { applySetAction } from './performances'
import { onSetCompleted } from './timers'
import { readWeeklyPlan, saveTemplateVersion } from './workoutTemplates'

export type SessionResult =
  | {
    date: string; status: 'ready'; workout: Workout; completedIds: string[]; plan: WeeklyPlan
    records: ExercisePerformance[]; cardio: CardioRecord[]; stopwatch?: WorkoutSession['stopwatch']; activeDate?: string
  }
  | { date: string; status: 'error' }

function followsTemplate(session: WorkoutSession, hasRecords: boolean) {
  return session.followsTemplate && !session.stopwatch && !session.completedIds.length && !hasRecords
}

async function activeStopwatchDate() {
  const [date] = await sessions.where('stopwatch.status').anyOf('running', 'paused').limit(1).primaryKeys()
  return date
}

export function resolveDay(usual: Workout, session: WorkoutSession | undefined, records: ExercisePerformance[]) {
  const pinned = session && !followsTemplate(session, records.length > 0) ? session : undefined
  return {
    records,
    workout: pinned?.workoutSnapshot ?? usual,
    completedIds: pinned?.completedIds ?? [],
    stopwatch: pinned?.stopwatch,
  }
}

export const dayTables = [sessions, templateVersions, modeTemplates, performances]

export async function readDay(date: string) {
  const weekday = localDate(date).getDay()
  const original = weeklyRoutine.find((day) => day.weekday === weekday)!
  const [session, records] = await Promise.all([
    sessions.get(date), performances.where('date').equals(date).toArray(),
  ])
  const plan = await readWeeklyPlan(date, original, session?.alternative)
  return { plan, ...resolveDay(plan.usual, session, records) }
}

export interface CopySource {
  date: string
  workout: Workout
  hasVideo: boolean
}

export function readCopyWeek(monday: Date, destination: string) {
  return db.transaction('r', [...dayTables, videoAssociations], async () => {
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
      const [day, activeDate, cardio] = await db.transaction('r', [...dayTables, cardioRecords],
        () => Promise.all([readDay(date), activeStopwatchDate(), cardioRecords.where('date').equals(date).sortBy('createdAt')]))
      return { date, status: 'ready', ...day, activeDate, cardio }
    } catch {
      return failure
    }
  }).subscribe({ next: receive, error: () => receive(failure) })

  return () => subscription.unsubscribe()
}

export function saveStopwatch(date: string, action: StopwatchAction) {
  const now = Date.now()
  const updatedAt = new Date(now).toISOString()
  return db.transaction('rw', [...dayTables, timers], async () => {
    // La comprobación y la escritura se serializan también entre pestañas.
    if (action === 'start' || action === 'reopen') {
      if (date !== dateId(new Date(now)) || await activeStopwatchDate()) return false
    }
    const session = await sessions.get(date)
    const stopwatch = nextStopwatch(session?.stopwatch, action, now)
    if (!stopwatch) return false

    if (action === 'start' && (!session || session.followsTemplate)) {
      const { workout, completedIds } = await readDay(date)
      if (workout.isRest) return false
      await sessions.put({
        date, workoutId: workout.id, workoutSnapshot: workout, completedIds, stopwatch,
        otherWorkouts: session?.otherWorkouts,
        createdAt: session?.createdAt ?? updatedAt, updatedAt,
      })
    } else {
      if (!session || session.workoutSnapshot.isRest) return false
      await sessions.update(date, { stopwatch, updatedAt })
    }
    if (action === 'finish') {
      const timer = await timers.get('active')
      if (timer?.date === date && timer.kind === 'rest') await timers.delete('active')
    }
    return true
  })
}

export type ProgressChange = { date: string } & (
  | { workout: Workout; ids: string[] }
  | { workout: Workout; exercise: SetExercise; action: SetAction }
  | { timer: SetTimer; amount: number }
)

async function toggleSessionChecks(date: string, ids: string[], completed: Set<string>, now: string) {
  const record = ids.length === 1 ? await performances.get([date, ids[0]!]) : undefined
  if (record && allDone(record)) {
    // Desmarcar una finalización automática conserva los valores para corregirlos.
    for (const set of record.sets) set.completed = false
    await performances.put({ ...record, updatedAt: now })
    completed.delete(record.exerciseId)
    return
  }
  const clear = ids.every((id) => completed.has(id))
  for (const id of ids) {
    if (clear) completed.delete(id)
    else completed.add(id)
  }
}

export async function saveProgress(change: ProgressChange) {
  const { date } = change
  if (!db.isOpen()) await db.open()
  const tables = [...dayTables, weightPreferences, timers, timerPreferences, exerciseRests]
  return db.transaction('rw', tables, async () => {
    if ('timer' in change) {
      const active = await timers.get('active')
      if (active?.id !== change.timer.id || active.status !== 'finished' || active.date !== date) return
    }
    const session = await sessions.get(date)
    const hasRecords = session?.followsTemplate && await performances.where('date').equals(date).first()
    const pinned = session && !followsTemplate(session, !!hasRecords)
    // El temporizador puede confirmarse desde otra fecha o después de recargar.
    const snapshot = pinned ? session.workoutSnapshot :
      'workout' in change ? change.workout : (await readDay(date)).workout
    const exercises = snapshot.groups.flatMap((group) => group.exercises)
    const completed = new Set(session?.completedIds)
    const now = new Date().toISOString()
    if ('ids' in change) {
      const available = new Set(exercises.flatMap(checkIds))
      if (!change.ids.length || change.ids.some((id) => !available.has(id))) return
      await toggleSessionChecks(date, change.ids, completed, now)
    } else {
      // Otra pestaña puede haber sustituido el ejercicio mientras se editaba.
      const target = 'timer' in change
        ? { id: change.timer.exerciseId, per: change.timer.per, kind: 'seconds' }
        : { ...change.exercise, kind: kindOf(change.exercise) }
      const exercise = exercises.find((item) => item.id === target.id)
      if (!exercise || !canTrack(exercise) || kindOf(exercise) !== target.kind || exercise.per !== target.per) {
        if ('timer' in change) return 'unavailable'
        return
      }
      const action: SetAction = 'timer' in change
        ? { type: 'confirmTime', id: change.timer.setId, amount: change.amount, weight: change.timer.weight }
        : change.action
      const result = await applySetAction(date, exercise, action, now)
      if (!result) return 'timer' in change ? 'unavailable' : undefined
      if (result.clearManual) completed.delete(exercise.id)
      if (result.completedSetId) {
        await onSetCompleted(date, exercise, result.completedSetId, result.hasPending)
      }
    }

    const progress = { completedIds: [...completed], updatedAt: now }
    if (pinned) {
      await sessions.update(date, progress)
    } else {
      // La primera marca vuelve a fijar la rutina visible para esta fecha.
      await sessions.put({
        date,
        workoutId: snapshot.id,
        workoutSnapshot: structuredClone(snapshot),
        otherWorkouts: session?.otherWorkouts,
        createdAt: session?.createdAt ?? now,
        ...progress,
      })
    }
  })
}

export type SaveScope = 'date' | 'weekly' | 'follow' | 'nextWeek'

interface SaveOptions {
  confirmedLoss?: ProgressLoss
  copyVideoFrom?: string
  alternative?: WorkoutMode
  switchTo?: WorkoutMode
  swapCardio?: string
}

export class WorkoutChangeError extends Error {}

// Esta lectura y la conciliación del progreso se hacen en la misma transacción.
async function resolveChange(
  date: string, draft: Workout, current: WorkoutSession | undefined, scope: SaveScope, options: SaveOptions,
) {
  const { alternative, otherWorkouts } = current ?? {}
  const { switchTo, swapCardio } = options
  if (alternative !== options.alternative) {
    throw new WorkoutChangeError('La modalidad cambió. Vuelve a abrir la fecha.')
  }
  if (!switchTo && !swapCardio) return { workout: draft, alternative, otherWorkouts }

  const base = weeklyRoutine.find((day) => day.weekday === draft.weekday)!
  const usualMode = defaultMode(base.weekday)
  const from = alternative ?? usualMode
  if (scope !== 'date' || base.isRest || draft.isRest || from === switchTo) {
    throw new WorkoutChangeError('Revisa la modalidad de esta fecha.')
  }
  if (current?.stopwatch && current.stopwatch.status !== 'finished') {
    throw new WorkoutChangeError('Finaliza el cronómetro del entrenamiento antes de cambiar de modalidad.')
  }
  if ((await timers.get('active'))?.date === date) {
    throw new WorkoutChangeError('Finaliza o cierra el temporizador de esta fecha antes de cambiar de modalidad.')
  }

  const source = current && !current.followsTemplate ? current.workoutSnapshot :
    (await readWeeklyPlan(date, base, alternative)).usual
  if (source.isRest || source.id !== draft.id) throw new WorkoutChangeError('La rutina cambió. Revisa la fecha.')
  if (switchTo) {
    const target = switchTo === usualMode ? undefined : switchTo
    const copies = { ...otherWorkouts, [from]: source }
    const workout = copies[switchTo] ?? (await readWeeklyPlan(date, base, target)).usual
    delete copies[switchTo]
    return { workout, alternative: target, otherWorkouts: copies }
  }

  // El trote original y la marcha en casa tienen vídeos y registros distintos.
  const workout = structuredClone(source)
  const items = workout.groups.flatMap((group) => group.exercises)
  const item = items.find((item) => item.id === swapCardio && item.category === 'cardio')
  const replacement = item && wednesdaySwap(item)
  if (base.weekday !== 3 || alternative || !item || !replacement || items.some((e) => e.id === replacement.id)) {
    throw new WorkoutChangeError('Revisa el cardio programado para esta fecha.')
  }
  Object.assign(item, replacement)
  return { workout, alternative, otherWorkouts }
}

export async function saveWorkoutSession(
  date: string, draft: Workout, scope: SaveScope = 'date', options: SaveOptions = {},
) {
  const selected = localDate(date)
  if (draft.weekday !== selected.getDay() || !draft.name.trim() ||
    (draft.isRest ? draft.groups.length > 0 : !draft.groups.some((group) => group.exercises.length))) {
    throw new Error('El entrenamiento no es válido para esta fecha.')
  }

  const { switchTo, swapCardio } = options
  if ((switchTo || swapCardio) && nativeCardio) {
    const { route } = await nativeCardio.getTrackingState()
    if (route?.date === date) {
      throw new WorkoutChangeError('Finaliza y guarda o descarta el recorrido GPS antes de cambiar de modalidad.')
    }
  }
  if (!db.isOpen()) await db.open()
  return db.transaction('rw', [...dayTables, videoAssociations, cardioRecords, timers], async () => {
    const now = new Date().toISOString()
    const current = await sessions.get(date)
    const { workout, alternative, otherWorkouts } = await resolveChange(date, draft, current, scope, options)
    if (alternative && workout.isRest && scope !== 'date') {
      throw new WorkoutChangeError('El descanso solo se puede guardar para esta fecha desde una modalidad alternativa.')
    }
    if (scope === 'nextWeek') {
      const next = dateId(addDays(selected, 7))
      if (!workout.isRest || await templateVersions.get([workout.weekday, next])) {
        throw new Error('Ya hay una rutina programada para esa fecha.')
      }
      await saveTemplateVersion(next, workout, now)
      return
    }

    // Puede haber nuevas marcas desde que se abrió el editor.
    const snapshot = structuredClone(workout)
    const exercises = snapshot.groups.flatMap((group) => group.exercises)
    // Al restaurar, conserva también las marcas por estiramiento de sesiones antiguas.
    for (const old of current?.workoutSnapshot.groups.flatMap((group) => group.exercises) ?? []) {
      if (!old.rounds || (!switchTo && current?.workoutId !== snapshot.id)) continue
      const match = exercises.find((exercise) => exercise.id === old.id)
      if (match) match.rounds = old.rounds
    }
    const { retained, lost: checks } = reconcileProgress(
      current?.workoutSnapshot ?? workout, new Set(current?.completedIds), snapshot, !!switchTo,
    )
    const records = await performances.where('date').equals(date).toArray()
    const { removed, resized, lost: sets, affected } = reconcileSets(records, snapshot, !!switchTo)
    const routes = await cardioRecords.where('date').equals(date).toArray()
    const removedRoutes = routes.filter((route) => !includesCardio(snapshot, route.exerciseId))
    const cardio = removedRoutes.map(({ id, updatedAt }) => JSON.stringify([id, updatedAt]))
    // El tiempo pertenece a la fecha y se conserva en cualquier edición del entrenamiento.
    const lostTime = snapshot.isRest && current?.stopwatch ? JSON.stringify(current.stopwatch) : undefined
    if (checks.some((id) => !options.confirmedLoss?.checks.includes(id)) ||
        sets.some((key) => !options.confirmedLoss?.sets.includes(key)) ||
        cardio.some((key) => !options.confirmedLoss?.cardio.includes(key)) ||
        (lostTime && lostTime !== options.confirmedLoss?.stopwatch)) {
      const names = current?.workoutSnapshot.groups.flatMap((group) => group.exercises)
        .filter((item) => checkIds(item).some((id) => checks.includes(id)) || affected.has(item.id) ||
          removedRoutes.some((route) => route.exerciseId === item.id))
        .map((item) => item.name)
      return { lost: { checks, sets, cardio, stopwatch: lostTime, names } }
    }

    for (const route of removedRoutes) await cardioRecords.delete(route.id)
    for (const record of removed) await performances.delete([date, record.exerciseId])
    for (const record of resized) await performances.put({ ...record, updatedAt: now })
    await sessions.put({
      date,
      workoutId: snapshot.id,
      workoutSnapshot: snapshot,
      ...(!snapshot.isRest && { alternative, otherWorkouts }),
      completedIds: retained,
      ...(!snapshot.isRest && current?.stopwatch && { stopwatch: current.stopwatch }),
      ...(scope === 'follow' && !alternative && !current?.stopwatch && !current?.completedIds.length && !records.length && !routes.length &&
        { followsTemplate: true }),
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
    })
    if (scope === 'weekly') await saveTemplateVersion(date, workout, now, alternative)
    if (options.copyVideoFrom && !workout.isRest) {
      const video = await videoAssociations.get(`workout:${options.copyVideoFrom}`)
      if (video) await videoAssociations.add({ ...video, target: `workout:${workout.id}` })
    }
  })
}
