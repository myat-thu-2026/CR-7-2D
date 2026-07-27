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
    const channel = supabase
      .channel(`hourly-2d-${date}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hourly_results', filter: `date=eq.${date}` },
        () => void refresh(),
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [date, refresh])

  return { results, error, refresh }
}
