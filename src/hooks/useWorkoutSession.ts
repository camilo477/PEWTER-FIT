import { useEffect, useRef, useState } from 'react'
import {
  observeSession,
  saveProgress,
  type ProgressChange,
  type SessionResult,
} from '../db/workoutSessions'
import { allDone } from '../performance'
import type { SetAction, SetExercise } from '../types/performance'

export function useWorkoutSession(date: string) {
  const [result, setResult] = useState<SessionResult>()
  const [attempt, setAttempt] = useState(0)
  const pending = useRef<ProgressChange[]>([])
  const writing = useRef(false)
  const [failedDate, setFailedDate] = useState<string>()

  useEffect(() => observeSession(date, setResult), [date, attempt])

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
  const completed = new Set(ready ? current.completedIds : undefined)
  for (const record of records) {
    if (allDone(record)) completed.add(record.exerciseId)
  }

  // Un desenfoque seguido de un check debe escribir el valor antes de confirmar la serie.
  async function flush() {
    if (writing.current) return
    writing.current = true
    setFailedDate(undefined)
    try {
      while (pending.current[0]) {
        await saveProgress(pending.current[0])
        pending.current.shift()
      }
    } catch {
      setFailedDate(pending.current[0]?.date)
    } finally {
      writing.current = false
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

  return {
    workout,
    plan,
    completed,
    records,
    recordSet,
    toggleChecks,
    readFailed: current?.status === 'error',
    retryRead: () => setAttempt((value) => value + 1),
    failedDate,
    blocked: !!failedDate,
    retrySave: flush,
  }
}
