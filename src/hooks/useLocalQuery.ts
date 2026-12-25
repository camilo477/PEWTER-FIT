import Dexie, { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'
import { db } from '../db/database'

export function useLocalQuery<T>(key: string | undefined, read: (key: string) => Promise<T>, attempt: number) {
  const [result, setResult] = useState<{ key: string; data?: T; failed?: boolean }>()
  useEffect(() => {
    if (key === undefined) return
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
