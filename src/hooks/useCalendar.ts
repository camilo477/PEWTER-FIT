import { useState } from 'react'
import { readCalendarMonth, readTrackingStart } from '../db/calendar'
import { useLocalQuery } from './useLocalQuery'

export function useCalendar(month: string, today: string) {
  const [attempt, setAttempt] = useState(0)
  // Cambiar de mes no vuelve a buscar el primer registro del usuario.
  const tracking = useLocalQuery(today, readTrackingStart, attempt)
  const days = useLocalQuery(month, readCalendarMonth, attempt)
  return {
    days: days?.data,
    trackingStart: tracking?.data,
    failed: tracking?.failed || days?.failed,
    retry: () => setAttempt((value) => value + 1),
  }
}
