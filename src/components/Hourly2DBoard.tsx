import type { Hourly2DResult, Live2DData } from '../types/live2d'
import { formatNumber } from '../utils/format'

const HOURS = Array.from({ length: 13 }, (_, index) => index + 9)

export default function Hourly2DBoard({
  date,
  results,
  live,
}: {
  date: string
  results: Hourly2DResult[]
  live: Live2DData
}) {
  const now = myanmarNow()

  return (
    <section>
      <div className="mb-2 flex items-end justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-200">Hourly winning numbers</h2>
          <p className="text-[11px] text-slate-500">နာရီအလိုက် ၂D · 9 AM–9 PM</p>
        </div>
        <span className="text-[10px] text-slate-500">Myanmar time</span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {HOURS.map((hour) => {
          const captured = results.find((result) => result.hour === hour)
          const apiDraw = live.draws.find((draw) => drawHour(draw.slot) === hour && draw.number)
          const isCurrent = date === now.date && hour === now.hour
          const isFuture = date > now.date || (date === now.date && hour > now.hour)
          const currentLive = isCurrent && !captured && !apiDraw ? live : null
          const number = captured?.number ?? apiDraw?.number ?? currentLive?.currentNumber ?? null
          const setIndex = captured?.setIndex ?? apiDraw?.set ?? currentLive?.setIndex ?? null
          const sourceLabel = captured
            ? 'Captured'
            : apiDraw?.state === 'final'
              ? 'API final'
              : apiDraw?.state === 'live'
                ? 'API live'
                : currentLive
                  ? 'Live'
                  : isFuture
                    ? 'Upcoming'
                    : 'No capture'

          return (
            <div
              key={hour}
              className={`rounded-xl p-3 ring-1 ${
                isCurrent
                  ? 'bg-brand-gold/10 ring-brand-gold/40'
                  : 'bg-surface-card ring-slate-700/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-300">{hourLabel(hour)}</p>
                <span className={`text-[8px] font-semibold uppercase ${
                  captured || apiDraw?.state === 'final'
                    ? 'text-brand-green'
                    : currentLive || apiDraw?.state === 'live'
                      ? 'text-brand-gold'
                      : 'text-slate-600'
                }`}>
                  {sourceLabel}
                </span>
              </div>
              <p className={`mt-2 text-3xl font-black tabular-nums ${number ? 'text-brand-gold' : 'text-slate-700'}`}>
                {number ?? '--'}
              </p>
              <p className="mt-1 truncate text-[9px] text-slate-500">
                {setIndex !== null ? `SET ${formatNumber(setIndex)}` : 'Waiting for snapshot'}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function myanmarNow(): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yangon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return {
    date: `${value('year')}-${value('month')}-${value('day')}`,
    hour: Number(value('hour')),
  }
}

function hourLabel(hour: number): string {
  if (hour === 12) return '12 PM'
  if (hour > 12) return `${hour - 12} PM`
  return `${hour} AM`
}

function drawHour(slot: Live2DData['draws'][number]['slot']): number {
  if (slot === '09:30') return 9
  if (slot === '12:01') return 12
  if (slot === '14:00') return 14
  return 16
}
