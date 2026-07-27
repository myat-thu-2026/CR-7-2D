import type { Live2DData, LiveDraw } from '../types/live2d'
import { formatDate, formatNumber, slotLabel } from '../utils/format'

export default function Live2DBoard({ data }: { data: Live2DData }) {
  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-2xl bg-slate-50 text-slate-900 shadow-xl shadow-black/20">
        <div className="px-5 pb-5 pt-7 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Current 2D</p>
          <p className="mt-1 text-xs text-slate-500">{formatDate(data.date)}</p>
          <div className="py-5 text-8xl font-black tabular-nums tracking-wider text-slate-950">
            {data.currentNumber ?? '--'}
          </div>
          <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-600">
            <span className={`h-2.5 w-2.5 rounded-full ${data.isLive ? 'animate-pulse-live bg-emerald-500' : 'bg-blue-500'}`} />
            <span>{data.isLive ? 'Updating live' : 'Latest final result'}</span>
            <span className="text-slate-400">·</span>
            <span>{formatSourceTimestamp(data.updatedAt)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 border-t border-slate-200 bg-slate-100">
          <MarketStat label="SET" value={formatNumber(data.setIndex)} />
          <MarketStat label="Value" value={formatNumber(data.value)} />
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-200">Today&apos;s draws</h2>
            <p className="text-[11px] text-slate-500">ယနေ့ ၂D ရလဒ်များ</p>
          </div>
          <span className="text-[10px] text-slate-500">Refreshes every 10 seconds</span>
        </div>
        <div className="space-y-2">
          {data.draws.map((draw) => <DrawRow key={draw.slot} draw={draw} />)}
        </div>
      </section>
    </div>
  )
}

function DrawRow({ draw }: { draw: LiveDraw }) {
  const state = {
    final: { label: 'Final', classes: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20' },
    live: { label: 'In progress', classes: 'bg-amber-400/10 text-amber-300 ring-amber-400/30' },
    waiting: { label: 'Waiting', classes: 'bg-slate-500/10 text-slate-500 ring-slate-600/20' },
  }[draw.state]

  return (
    <div className={`flex items-center justify-between rounded-xl p-4 ring-1 ${
      draw.state === 'live'
        ? 'bg-brand-gold/10 ring-brand-gold/40'
        : 'bg-surface-card ring-slate-700/50'
    }`}>
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-slate-200">{slotLabel(draw.slot)}</p>
          <span className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide ring-1 ${state.classes}`}>
            {state.label}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {draw.set !== null && draw.value !== null
            ? `SET ${formatNumber(draw.set)} · Value ${formatNumber(draw.value)}`
            : 'Result not available yet'}
        </p>
      </div>
      <p className={`text-4xl font-black tabular-nums ${draw.state === 'waiting' ? 'text-slate-600' : 'text-brand-gold'}`}>
        {draw.number ?? '--'}
      </p>
    </div>
  )
}

function MarketStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-r border-slate-200 px-4 py-3 text-center last:border-r-0">
      <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-800">{value}</p>
    </div>
  )
}

function formatSourceTimestamp(timestamp: string): string {
  const match = timestamp.match(/(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2}):(\d{2})/)
  if (!match) return timestamp || 'Just now'
  const hour = Number(match[2])
  const minute = match[3]
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${match[1]} · ${hour12}:${minute} ${suffix}`
}
