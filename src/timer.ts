import type { SetExercise } from './types/performance'
import type { Timer, TimerPreferences } from './types/timer'

export const initialPreferences: TimerPreferences = { automatic: true, vibration: true, sound: false }

export function defaultRest(exercise: SetExercise) {
  return 'seconds' in exercise || exercise.category === 'stability' || exercise.id === 'knee-raise' ? 60 : 90
}

export function remaining(timer: Timer, now: number) {
  if (timer.status === 'finished') return 0
  return timer.status === 'paused' ? timer.remainingMs : Math.max(0, timer.endsAt - now)
}

export function clockText(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  return String(minutes).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
}

export function dismissAt(timer: Timer) {
  // Dejar tiempo para corregir una serie, sin recuperar avisos de hace horas.
  return timer.endsAt + (timer.kind === 'set' ? 60 * 60_000 : 2800)
}
