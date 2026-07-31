import { useEffect, useState } from 'react'
import type { Hourly2DResult } from '../types/live2d'
import { formatDate } from '../utils/format'
import { useLanguage } from '../context/LanguageContext'
import { SCHEDULE_HOURS } from '../constants/hourly2d'

export default function Hourly2DBoard({
  date,
  results,
  showHero = true,
}: {
  date: string
  results: Hourly2DResult[]
  showHero?: boolean
}) {
  const { language, t } = useLanguage()
  const minuteKey = useMinuteKey()
  const now = myanmarNow()
  const latest = results
    .filter((result) => date < now.date || (date === now.date && result.hour <= now.hour))
    .sort((a, b) => b.hour - a.hour)[0]
  const nextUpcomingHour = date === now.date ? SCHEDULE_HOURS.find((hour) => hour > now.hour) : undefined
  const heroPreviewNumber =
    nextUpcomingHour === undefined ? undefined : previewNumber(date, nextUpcomingHour, minuteKey)

  return (
    <div className="space-y-4">
      {showHero && (
        <section className="overflow-hidden rounded-2xl bg-slate-900/90 text-center shadow-xl shadow-black/30 ring-1 ring-slate-700/70 backdrop-blur-md">
          <div className="px-5 py-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              {heroPreviewNumber ? t('upcoming') : t('latestWinner')}
            </p>
            <p className="mt-1 text-xs text-slate-500">{formatDate(date, language)}</p>
            <p
              key={heroPreviewNumber ? minuteKey : 'latest-winner'}
              className={`py-5 text-8xl font-black tabular-nums tracking-wider ${
                heroPreviewNumber ? 'animate-random-update text-brand-gold' : 'text-brand-gold'
              }`}
            >
              {heroPreviewNumber ?? latest?.number ?? '--'}
            </p>
            <p className="text-xs font-medium text-slate-400">
              {nextUpcomingHour !== undefined
                ? `${t('scheduledFor')} ${hourLabel(nextUpcomingHour)} MMT`
                : latest
                  ? `${t('releasedAt')} ${hourLabel(latest.hour)} MMT`
                  : t('waitingFirst')}
            </p>
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-end justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-200">
              {date === now.date ? t('todayWinners') : t('winners')}
            </h2>
            <p className="text-[11px] text-slate-500">{t('hourly2D')}</p>
          </div>
          <span className="text-[10px] text-slate-500">{t('myanmarTime')}</span>
        </div>

        <div className="grid gap-2">
          {SCHEDULE_HOURS.map((hour) => {
            const scheduledResult = results.find((item) => item.hour === hour)
            const isReleased = date < now.date || (date === now.date && hour <= now.hour)
            const result = isReleased ? scheduledResult : undefined
            const isCurrent = date === now.date && hour === now.hour
            const isFuture = date > now.date || (date === now.date && hour > now.hour)
            const isPreview = hour === nextUpcomingHour
            const displayNumber = result?.number ?? (isPreview ? previewNumber(date, hour, minuteKey) : '--')

            return (
              <div
                key={hour}
                className={`grid min-h-24 grid-cols-[minmax(5rem,0.75fr)_auto_minmax(0,1.25fr)] items-center gap-4 rounded-xl px-4 py-3 ring-1 ${
                  isCurrent
                    ? 'bg-brand-gold/10 ring-brand-gold/40'
                    : 'bg-surface-card ring-slate-700/50'
                }`}
              >
                <p
                  key={isPreview ? minuteKey : 'published'}
                  className={`text-center text-3xl font-black tabular-nums ${
                    result ? 'text-slate-300' : isPreview ? 'text-brand-gold' : 'text-slate-700'
                  } ${isPreview ? 'animate-random-update' : ''}`}
                >
                  {displayNumber}
                </p>
                <span className="h-14 w-px bg-slate-600" aria-hidden="true" />
                <div className="grid gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-300">{hourLabel(hour)}</p>
                    <span className={`text-[9px] font-semibold uppercase ${result ? 'text-brand-green' : 'text-slate-500'}`}>
                      {result ? t('winner') : isFuture ? t('upcoming') : t('pending')}
                    </span>
                  </div>
                  <p className="border-t border-slate-700/70 pt-2 text-[9px] text-slate-500">
                    {result
                      ? `${t('released')} ${hourLabel(hour)}`
                      : isFuture
                        ? `${t('scheduledFor')} ${hourLabel(hour)}`
                        : t('notPublished')}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function useMinuteKey(): number {
  const [minuteKey, setMinuteKey] = useState(() => Math.floor(Date.now() / 60_000))

  useEffect(() => {
    let interval = 0
    const delay = 60_000 - (Date.now() % 60_000) + 50
    const boundary = window.setTimeout(() => {
      setMinuteKey(Math.floor(Date.now() / 60_000))
      interval = window.setInterval(() => {
        setMinuteKey(Math.floor(Date.now() / 60_000))
      }, 60_000)
    }, delay)

    return () => {
      window.clearTimeout(boundary)
      window.clearInterval(interval)
    }
  }, [])

  return minuteKey
}

function previewNumber(date: string, hour: number, minuteKey: number): string {
  let seed = 0
  for (const character of `${date}:${hour}`) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 0x45d9f3b)
  }

  const value = ((minuteKey * 37 + (seed >>> 0)) % 100 + 100) % 100
  return String(value).padStart(2, '0')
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

