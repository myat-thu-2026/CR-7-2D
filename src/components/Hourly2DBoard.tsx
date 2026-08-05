import { useEffect, useState } from 'react'
import type { Hourly2DResult } from '../types/live2d'
import { mediaUrl } from '../api/client'
import { useSettings } from '../context/SettingsContext'
import { useLanguage } from '../context/LanguageContext'
import { SCHEDULE_HOURS } from '../constants/hourly2d'
import { formatHourLabel, formatUpdateStamp } from '../utils/format'

const DEFAULT_EMBLEM = '/buffalo-emblem.png'

const DIGIT_COLORS = [
  '#7CFC98', // mint green
  '#5AD4FF', // sky blue
  '#FF6BB5', // hot pink
  '#FFE566', // yellow
  '#FF8A5B', // coral
  '#B8FF66', // lime
] as const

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
  const settings = useSettings()
  const cardEmblem = mediaUrl(settings.cardEmblemUrl) || DEFAULT_EMBLEM
  const minuteKey = useMinuteKey()
  const now = myanmarNow()
  const latest = results
    .filter((result) => date < now.date || (date === now.date && result.hour <= now.hour))
    .sort((a, b) => b.hour - a.hour)[0]
  const nextUpcomingHour = date === now.date ? findPreviewHour(now, results) : undefined
  const heroPreviewNumber =
    nextUpcomingHour === undefined ? undefined : previewNumber(date, nextUpcomingHour, minuteKey)
  const heroNumber = heroPreviewNumber ?? latest?.number ?? '--'
  const updateStamp = formatUpdateStamp(latest?.capturedAt, language)

  return (
    <div>
      {showHero && (
        <section className="buffalo-hero-card">
          <span className="buffalo-hero-card-mask" aria-hidden="true" />
          <div className="buffalo-hero-card-content text-center">
            <p
              key={heroPreviewNumber ? minuteKey : `latest-${heroNumber}`}
              className={`buffalo-hero-number ${heroPreviewNumber ? 'animate-random-update' : 'animate-number-pop'}`}
              aria-label={heroPreviewNumber ? t('upcoming') : t('latestWinner')}
            >
              {heroNumber.padStart(2, ' ').slice(-2).split('').map((digit, index) => (
                <span
                  key={`${index}-${digit}`}
                  className="buffalo-hero-digit"
                  style={{
                    color:
                      digit === ' ' || digit === '-'
                        ? 'rgba(255,255,255,0.35)'
                        : DIGIT_COLORS[(index + Number(digit || 0)) % DIGIT_COLORS.length],
                  }}
                >
                  {digit === ' ' ? '-' : digit}
                </span>
              ))}
            </p>
            <div className="mx-auto mt-3 flex max-w-md items-center justify-center gap-2 rounded-md bg-black/55 px-3 py-1.5 backdrop-blur-sm">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-green shadow-[0_0_10px_rgba(34,197,94,0.55)]">
                <CheckIcon />
              </span>
              <p className="text-[12px] font-semibold tracking-wide text-white drop-shadow">
                {t('update')} : {updateStamp}
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="buffalo-results-grid grid grid-cols-2 gap-2.5 sm:gap-3">
        {SCHEDULE_HOURS.map((hour, index) => {
          const scheduledResult = results.find((item) => item.hour === hour)
          const isReleased = date < now.date || (date === now.date && hour <= now.hour)
          const result = isReleased ? scheduledResult : undefined
          const isUpcoming = hour === nextUpcomingHour
          const displayNumber = result?.number ?? (isUpcoming || (isReleased && !scheduledResult) ? '...' : '--')
          const isCurrent = Boolean(result && latest && result.hour === latest.hour && result.number === latest.number)
          const isWaiting = !result && (isUpcoming || (isReleased && !scheduledResult))

          return (
            <ResultPlaque
              key={hour}
              hour={hour}
              number={displayNumber}
              emblemUrl={cardEmblem}
              colorSeed={index}
              isWaiting={isWaiting}
              isCurrent={isCurrent}
              status={result ? t('winner') : isUpcoming ? t('upcoming') : isReleased ? t('pending') : t('pending')}
            />
          )
        })}
      </section>
    </div>
  )
}

function ResultPlaque({
  hour,
  number,
  emblemUrl,
  colorSeed,
  isWaiting,
  isCurrent,
  status,
}: {
  hour: number
  number: string
  emblemUrl: string
  colorSeed: number
  isWaiting: boolean
  isCurrent: boolean
  status: string
}) {
  const { language } = useLanguage()
  const timeLabel = formatHourLabel(hour, language)
  const isDots = number === '...'
  const digits = number.padStart(2, ' ').slice(-2).split('')

  return (
    <article
      className={`buffalo-plaque relative overflow-visible ${isCurrent ? 'buffalo-plaque-current' : ''} ${
        isWaiting ? 'buffalo-plaque-waiting' : ''
      }`}
      aria-label={`${timeLabel} ${status} ${number}`}
    >
      <div className="buffalo-plaque-face">
        {isDots ? (
          <p className="buffalo-plaque-number buffalo-plaque-dots">...</p>
        ) : (
          <p className="buffalo-plaque-number">
            {digits.map((digit, index) => (
              <span
                key={`${index}-${digit}`}
                className="buffalo-digit"
                style={{
                  color:
                    digit === ' ' || digit === '-'
                      ? 'rgba(0,0,0,0.35)'
                      : DIGIT_COLORS[(colorSeed * 2 + index + Number(digit || 0)) % DIGIT_COLORS.length],
                }}
              >
                {digit === ' ' ? '-' : digit}
              </span>
            ))}
          </p>
        )}
        <p className="buffalo-plaque-time">{timeLabel}</p>
      </div>
      <span className="buffalo-plaque-emblem pointer-events-none select-none" aria-hidden="true">
        <img src={emblemUrl} alt="" className="buffalo-plaque-emblem-img" />
      </span>
    </article>
  )
}

function CheckIcon() {
  return (
    <svg className="h-3 w-3 text-white" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
        clipRule="evenodd"
      />
    </svg>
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

function findPreviewHour(now: { date: string; hour: number }, results: Hourly2DResult[]): number | undefined {
  const passedWithoutResult = SCHEDULE_HOURS.find(
    (hour) => hour <= now.hour && !results.some((result) => result.hour === hour),
  )
  if (passedWithoutResult !== undefined) return passedWithoutResult
  return SCHEDULE_HOURS.find((hour) => hour > now.hour)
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
