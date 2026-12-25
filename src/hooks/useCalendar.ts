import Dexie, { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'
import { readCalendarMonth, readTrackingStart } from '../db/calendar'
import { db } from '../db/database'

function useCalendarQuery<T>(key: string, read: (key: string) => Promise<T>, attempt: number) {
  const [result, setResult] = useState<{ key: string; data?: T; failed?: boolean }>()
  useEffect(() => {
    const failure = { key, failed: true }
    if (!Dexie.dependencies.indexedDB) {
      setResult(failure)
      return
    }
    const subscription = liveQuery(async () => {
      try {
        if (!db.isOpen()) await db.open()
        return { key, data: await read(key) }
      } catch {
        return failure
      }
    }).subscribe({ next: setResult, error: () => setResult(failure) })
    return () => subscription.unsubscribe()
  }, [key, read, attempt])
  return result?.key === key ? result : undefined
}

export function useCalendar(month: string, today: string) {
  const [attempt, setAttempt] = useState(0)
  // Cambiar de mes no vuelve a buscar el primer registro del usuario.
  const tracking = useCalendarQuery(today, readTrackingStart, attempt)
  const days = useCalendarQuery(month, readCalendarMonth, attempt)
  return {
    days: days?.data,
    trackingStart: tracking?.data,
    failed: tracking?.failed || days?.failed,
    retry: () => setAttempt((value) => value + 1),
  }
}
