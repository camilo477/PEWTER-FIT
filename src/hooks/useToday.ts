import { useEffect, useState } from 'react'
import { dateId } from '../localDate'

export function useToday() {
  const [today, setToday] = useState(() => dateId(new Date()))

  useEffect(() => {
    let timeout: number

    function refresh() {
      const now = new Date()
      setToday(dateId(now))
      const midnight = new Date(now).setHours(24, 0, 0, 0)
      window.clearTimeout(timeout)
      timeout = window.setTimeout(refresh, midnight - now.getTime())
    }

    refresh()
    window.addEventListener('focus', refresh)
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return today
}
