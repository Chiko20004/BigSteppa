import { useEffect, useState } from 'react'
import { toLocalDate } from '../logic/dates'
import type { LocalDate } from '../model/types'

/** Today's date, kept current if the app stays open past midnight or is reopened the next day. */
export function useToday(): LocalDate {
  const [today, setToday] = useState(() => toLocalDate())

  useEffect(() => {
    const refresh = () => setToday(toLocalDate())
    const timer = window.setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return today
}
