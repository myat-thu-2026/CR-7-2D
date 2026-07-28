import { useCallback, useEffect, useState } from 'react'
import { fetchHourly2D } from '../api/hourly2d'
import { supabase } from '../lib/supabase'
import type { Hourly2DResult } from '../types/live2d'

export function useHourly2D(date: string | undefined) {
  const [results, setResults] = useState<Hourly2DResult[]>([])
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!date) return
    try {
      setResults(await fetchHourly2D(date))
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load hourly results')
    }
  }, [date])

  useEffect(() => {
    if (!date) return
    void refresh()
    const timer = window.setInterval(() => void refresh(), 30_000)
    let boundaryTimer = 0
    let boundaryRetry = 0

    const scheduleHourBoundary = () => {
      const now = new Date()
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Yangon',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(now)
      const value = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
      const elapsedMs = (value('minute') * 60 + value('second')) * 1_000 + now.getMilliseconds()
      const delayMs = 60 * 60 * 1_000 - elapsedMs + 250

      boundaryTimer = window.setTimeout(() => {
        void refresh()
        boundaryRetry = window.setTimeout(() => void refresh(), 2_000)
        scheduleHourBoundary()
      }, delayMs)
    }
    scheduleHourBoundary()

    const channel = supabase
      .channel(`hourly-2d-${date}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hourly_results', filter: `date=eq.${date}` },
        () => void refresh(),
      )
      .subscribe()
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(boundaryTimer)
      window.clearTimeout(boundaryRetry)
      void supabase.removeChannel(channel)
    }
  }, [date, refresh])

  return { results, error, refresh }
}
