import { useEffect, useState } from 'react'
import { fetch2DResults } from '../api/client'
import Live2DBoard from '../components/Live2DBoard'
import { Result2DCard } from '../components/NumberDisplay'
import { useLive2D } from '../hooks/useLive2D'
import type { Result2D } from '../types/lottery'
import { formatDate, groupByDate } from '../utils/format'

export default function TwoDPage() {
  const { data: live, error: liveError } = useLive2D()
  const [results, setResults] = useState<Result2D[]>([])

  useEffect(() => {
    fetch2DResults().then(setResults).catch(() => {})
  }, [])

  const grouped = groupByDate(results)
  const dates = [...grouped.keys()]

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">2D Results</h2>
          <p className="text-xs text-slate-400">၂D ရလဒ်များ</p>
        </div>
        <span className="text-[10px] text-slate-500">Live API + Supabase history</span>
      </div>

      {live && <Live2DBoard data={live} />}
      {liveError && !live && (
        <p className="rounded-xl bg-brand-red/10 p-4 text-sm text-brand-red ring-1 ring-brand-red/30">
          {liveError}
        </p>
      )}

      <section>
        <h3 className="mb-3 text-sm font-semibold text-slate-300">Saved history</h3>
        <div className="space-y-4">
          {results.length === 0 && (
            <p className="rounded-xl bg-surface-card/40 py-8 text-center text-sm text-slate-500">
              No saved results yet
            </p>
          )}
          {dates.map((date) => (
            <div key={date}>
              <p className="mb-2 text-xs font-medium text-slate-400">
                {formatDate(date)} · {formatDate(date, 'mm')}
              </p>
              <div className="space-y-2">
                {(grouped.get(date) ?? []).map((result) => (
                  <Result2DCard key={result.id} result={result} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
