import { useEffect, useState } from 'react'
import {
  observeSession,
  toggleSessionChecks,
  type CheckChange,
  type SessionResult,
} from '../db/workoutSessions'
import type { Workout } from '../types/workout'

export function useWorkoutSession(date: string, original: Workout) {
  const [result, setResult] = useState<SessionResult>()
  const [attempt, setAttempt] = useState(0)
  const [failedChanges, setFailedChanges] = useState<CheckChange[]>([])

  useEffect(() => observeSession(date, original, setResult), [date, original, attempt])

  // Una lectura pendiente o fallida no equivale a una fecha sin sesión.
  const current = result?.date === date ? result : undefined
  const ready = current?.status === 'ready'
  const plan = ready ? current.plan : undefined
  const workout = ready ? current.session?.workoutSnapshot ?? current.plan.usual : undefined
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
    plan,
    completed,
    toggleChecks,
    readFailed: current?.status === 'error',
    retryRead: () => setAttempt((value) => value + 1),
    failedDate: failedChanges[0]?.date,
    blocked,
    retrySave,
  }
}
