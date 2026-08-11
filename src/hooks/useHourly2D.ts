import { useCallback, useEffect, useState } from 'react'
import { fetchPublicHourly2D } from '../api/hourly2d'
import { msUntilNextScheduleBoundary } from '../constants/hourly2d'
import { supabase } from '../lib/supabase'
import type { Hourly2DResult } from '../types/live2d'

export function useHourly2D(date: string | undefined) {
  const [results, setResults] = useState<Hourly2DResult[]>([])
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!date) return
    try {
      setResults(await fetchPublicHourly2D(date))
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

    const scheduleReleaseBoundary = () => {
      const delayMs = msUntilNextScheduleBoundary()

      boundaryTimer = window.setTimeout(() => {
        void refresh()
        boundaryRetry = window.setTimeout(() => void refresh(), 2_000)
        scheduleReleaseBoundary()
      }, delayMs)
    }
    scheduleReleaseBoundary()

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
