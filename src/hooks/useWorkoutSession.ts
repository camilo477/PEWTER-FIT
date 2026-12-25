import { useEffect, useRef, useState } from 'react'
import {
  observeSession,
  saveProgress,
  type ProgressChange,
  type SessionResult,
} from '../db/workoutSessions'
import { workoutProgress } from '../performance'
import type { SetAction, SetExercise } from '../types/performance'
import type { SetTimer } from '../types/timer'

export function useWorkoutSession(date: string, observing: boolean) {
  const [result, setResult] = useState<SessionResult>()
  const [attempt, setAttempt] = useState(0)
  const pending = useRef<ProgressChange[]>([])
  const writing = useRef(false)
  const [savingProgress, setSavingProgress] = useState(false)
  const [failedDate, setFailedDate] = useState<string>()
  const [unavailableTimer, setUnavailableTimer] = useState<string>()

  // La cola de escrituras sigue disponible al consultar Calendario o Progreso.
  useEffect(() => {
    if (observing) return observeSession(date, setResult)
    setResult(undefined)
  }, [date, attempt, observing])

  useEffect(() => {
    if (!failedDate) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [failedDate])

  // Una lectura pendiente o fallida no equivale a una fecha sin sesión.
  const current = result?.date === date ? result : undefined
  const ready = current?.status === 'ready'
  const plan = ready ? current.plan : undefined
  const workout = ready ? current.workout : undefined
  const records = ready ? current.records : []
  const progress = ready ? workoutProgress(current.workout, current.completedIds, records) :
    { completed: new Set<string>(), count: 0, total: 0, completedSets: 0 }

  // Un desenfoque seguido de un check debe escribir el valor antes de confirmar la serie.
  async function flush() {
    if (writing.current) return
    writing.current = true
    setSavingProgress(true)
    setFailedDate(undefined)
    try {
      while (pending.current[0]) {
        const change = pending.current[0]
        const result = await saveProgress(change)
        if (result === 'unavailable' && 'timer' in change) setUnavailableTimer(change.timer.id)
        pending.current.shift()
      }
    } catch {
      setFailedDate(pending.current[0]?.date)
    } finally {
      writing.current = false
      setSavingProgress(false)
    }
  }

  function toggleChecks(ids: string[]) {
    if (!workout || failedDate) return
    pending.current.push({ date, workout, ids })
    void flush()
  }

  function recordSet(exercise: SetExercise, action: SetAction) {
    if (!workout || failedDate) return
    pending.current.push({ date, workout, exercise, action })
    void flush()
  }

  function confirmTime(timer: SetTimer, amount: number) {
    if (failedDate) return
    pending.current.push({ date: timer.date, timer, amount })
    void flush()
  }

  return {
    workout,
    plan,
    stopwatch: ready ? current.stopwatch : undefined,
    activeDate: ready ? current.activeDate : undefined,
    savingProgress,
    ...progress,
    records,
    cardio: ready ? current.cardio : [],
    confirmTime,
    unavailableTimer,
    recordSet,
    toggleChecks,
    readFailed: current?.status === 'error',
    retryRead: () => setAttempt((value) => value + 1),
    failedDate,
    blocked: !!failedDate,
    retrySave: flush,
  }
}
