import { dateId } from '../localDate'
import { defaultRest, dismissAt, initialPreferences, remaining } from '../timer'
import type { SetExercise } from '../types/performance'
import type { ExerciseTimer, Timer, TimerCommand, TimerPreferences } from '../types/timer'
import { db, exerciseRests, timerPreferences, timers } from './database'

export function updatePreferences(change: Partial<TimerPreferences>) {
  return db.transaction('rw', timerPreferences, async () => {
    const current = await timerPreferences.get('global') ?? initialPreferences
    await timerPreferences.put({ ...current, ...change }, 'global')
  })
}

function countdown(durationMs: number) {
  return {
    id: crypto.randomUUID(), status: 'running' as const, durationMs,
    endsAt: Date.now() + durationMs, remainingMs: durationMs,
  }
}

function protectsExercise(timer: Timer) {
  return timer.kind === 'set' || (timer.kind === 'duration' && timer.status !== 'finished')
}

export function startExercise(target: ExerciseTimer, seconds: number, replaceId?: string) {
  return db.transaction('rw', timers, async () => {
    const active = await timers.get('active')
    if (active && protectsExercise(active) && active.id !== replaceId) return active
    await timers.put({ ...target, ...countdown(seconds * 1000) }, 'active')
  })
}

// Solo se invoca para una transición real a completada. La serie y el descanso
// se publican juntos al confirmar la transacción de saveProgress.
export async function onSetCompleted(date: string, exercise: SetExercise, setId: string, hasPending: boolean) {
  const active = await timers.get('active')
  const sameExercise = active?.date === date && active.exerciseId === exercise.id
  // Un registro paralelo nunca interrumpe la cuenta de otro ejercicio.
  if (active && protectsExercise(active) &&
      !(sameExercise && active.kind === 'set' && active.setId === setId)) return

  if (hasPending && date === dateId(new Date())) {
    const preferences = await timerPreferences.get('global') ?? initialPreferences
    const seconds = await exerciseRests.get(exercise.id) ?? defaultRest(exercise)
    if (preferences.automatic && seconds > 0) {
      await timers.put({
        kind: 'rest', date, exerciseId: exercise.id, name: exercise.name, ...countdown(seconds * 1000),
      }, 'active')
      return
    }
  }
  if (sameExercise) await timers.delete('active')
}

// Comprobar de nuevo la identidad y el plazo dentro de la transacción evita
// que una pestaña venza una cuenta que otra acaba de pausar o reemplazar.
export function changeTimer(id: string, command: TimerCommand) {
  return db.transaction('rw', timers, async () => {
    const timer = await timers.get('active')
    if (!timer || timer.id !== id) return
    const now = Date.now()
    if (command === 'cancel' || (command === 'expire' && timer.status !== 'paused' && now >= dismissAt(timer))) {
      await timers.delete('active')
      return
    }
    if (command === 'restart' || command === 'repeat') {
      if (timer.kind === 'set' && command === 'repeat') timer.otherSide = true
      await timers.put({ ...timer, ...countdown(timer.durationMs) }, 'active')
      return
    }
    if (timer.status === 'finished') return

    let left = remaining(timer, now)
    if (command === 'expire' && left > 0) return
    if (left > 0 && (command === 'add' || command === 'subtract')) {
      const delta = command === 'add' ? 15000 : -15000
      left = Math.max(0, left + delta)
      timer.durationMs = Math.max(left, timer.durationMs + delta)
    }
    if (left === 0 || command === 'finish') {
      timer.status = 'finished'
      if (left > 0 || command === 'subtract') timer.endsAt = now
    } else {
      if (command === 'pause') timer.status = 'paused'
      if (command === 'resume') timer.status = 'running'
      timer.endsAt = now + left
    }
    timer.remainingMs = left
    await timers.put(timer, 'active')
    // Solo la transacción que lo finalizó puede emitir un aviso.
    return timer.status === 'finished' && now - timer.endsAt < 10000
  })
}
