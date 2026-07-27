import { useCallback, useEffect, useState } from 'react'
import { fetchLive2D } from '../api/live2d'
import type { Live2DData } from '../types/live2d'

export function useLive2D(pollMs = 10_000) {
  const [data, setData] = useState<Live2DData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      const next = await fetchLive2D(signal)
      setData(next)
      setError(null)
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') return
      setError(cause instanceof Error ? cause.message : 'Could not load live 2D data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    const timer = window.setInterval(() => void refresh(controller.signal), pollMs)
    return () => {
      controller.abort()
      window.clearInterval(timer)
    }
  }, [pollMs, refresh])

  return { data, loading, error, refresh: () => refresh() }
}
