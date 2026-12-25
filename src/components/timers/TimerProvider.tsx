import { liveQuery } from 'dexie'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { timerPreferences, timers } from '../../db/database'
import { changeTimer, startExercise } from '../../db/timers'
import { dismissAt, initialPreferences } from '../../timer'
import type { ExerciseTimer, Timer, TimerCommand, TimerPreferences } from '../../types/timer'
import { Confirmation } from '../editor/RoutineDialog'
import { enableAudio, notify } from './alerts'

interface TimerContextValue {
  timer?: Timer
  preferences: TimerPreferences
  start: (target: ExerciseTimer, seconds: number) => void
  control: (command: TimerCommand) => void
  error: string
  clearError: () => void
}

const TimerContext = createContext<TimerContextValue | null>(null)

export function useTimer() {
  return useContext(TimerContext)!
}

interface Replacement {
  target: ExerciseTimer
  seconds: number
  current: Timer
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const [timer, setTimer] = useState<Timer>()
  const [preferences, setPreferences] = useState(initialPreferences)
  const [replacement, setReplacement] = useState<Replacement>()
  const [error, setError] = useState('')

  useEffect(() => {
    const subscription = liveQuery(async () => ({
      current: await timers.get('active'),
      settings: await timerPreferences.get('global') ?? initialPreferences,
    })).subscribe({
      next: ({ current, settings }) => {
        setTimer(current)
        setPreferences(settings)
      },
      error: () => setError('No se pudo leer el temporizador.'),
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!preferences.sound) return
    window.addEventListener('pointerdown', enableAudio)
    window.addEventListener('keydown', enableAudio)
    return () => {
      window.removeEventListener('pointerdown', enableAudio)
      window.removeEventListener('keydown', enableAudio)
    }
  }, [preferences.sound])

  async function start(target: ExerciseTimer, seconds: number, replaceId?: string) {
    setReplacement(undefined)
    setError('')
    try {
      const current = await startExercise(target, seconds, replaceId)
      if (current) setReplacement({ target, seconds, current })
    } catch {
      setError('No se pudo iniciar el temporizador. Inténtalo de nuevo.')
    }
  }

  const control = useCallback(async (command: TimerCommand) => {
    if (!timer) return
    try {
      const alert = await changeTimer(timer.id, command)
      if (alert) notify(preferences)
    } catch {
      setError('No se pudo actualizar el temporizador. Inténtalo de nuevo.')
    }
  }, [timer, preferences])

  // Solo se programa el vencimiento. El reloj visual se actualiza aparte.
  useEffect(() => {
    if (!timer || timer.status === 'paused') return
    const deadline = timer.status === 'finished' ? dismissAt(timer) : timer.endsAt
    let timeout: number
    function schedule() {
      window.clearTimeout(timeout)
      const delay = deadline - Date.now()
      if (delay <= 0) void control('expire')
      else timeout = window.setTimeout(schedule, Math.min(delay, 2_147_483_647))
    }
    schedule()
    window.addEventListener('pageshow', schedule)
    window.addEventListener('focus', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('pageshow', schedule)
      window.removeEventListener('focus', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [timer, control])

  return (
    <TimerContext.Provider value={{ timer, preferences, start, control, error, clearError: () => setError('') }}>
      {children}
      {replacement && (
        <Confirmation
          title="¿Reemplazar el temporizador?"
          confirm="Reemplazar"
          onClose={() => setReplacement(undefined)}
          onConfirm={() => start(replacement.target, replacement.seconds, replacement.current.id)}
        >
          <p className="text-sm text-muted wrap-anywhere">
            Se cerrará la cuenta de {replacement.current.name} sin registrar resultados.
          </p>
        </Confirmation>
      )}
    </TimerContext.Provider>
  )
}
