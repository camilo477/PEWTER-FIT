import { useEffect, useState } from 'react'
import {
  observeSession,
  toggleSessionChecks,
  type CheckChange,
  type SessionResult,
} from '../db/workoutSessions'
import type { Workout } from '../types/workout'

export function useWorkoutSession(date: string, template: Workout) {
  const [result, setResult] = useState<SessionResult>()
  const [attempt, setAttempt] = useState(0)
  const [failedChanges, setFailedChanges] = useState<CheckChange[]>([])

  useEffect(() => observeSession(date, setResult), [date, attempt])

  // Una lectura pendiente o fallida no equivale a una fecha sin sesión.
  const current = result?.date === date ? result : undefined
  const ready = current?.status === 'ready'
  const workout = ready ? current.session?.workoutSnapshot ?? template : undefined
  const completed = new Set(ready ? current.session?.completedIds : undefined)
  const blocked = failedChanges.some((change) => change.date === date)

  async function save(change: CheckChange) {
    try {
      await toggleSessionChecks(change)
    } catch {
      setFailedChanges((changes) => [...changes, change])
    }
  }

  function toggleChecks(ids: string[]) {
    if (workout && !blocked) void save({ date, workout, ids })
  }

  function retrySave() {
    setFailedChanges([])
    for (const change of failedChanges) void save(change)
  }

  return {
    workout,
    completed,
    toggleChecks,
    readFailed: current?.status === 'error',
    retryRead: () => setAttempt((value) => value + 1),
    failedDate: failedChanges[0]?.date,
    blocked,
    retrySave,
  }
}
