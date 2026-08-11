import { useEffect, useState } from 'react'
import type { Hourly2DResult } from '../types/live2d'
import { mediaUrl } from '../api/client'
import { useSettings } from '../context/SettingsContext'
import { useLanguage } from '../context/LanguageContext'
import {
  buildPreviewNumber,
  filterReleasedHourlyResults,
  findNextPreviewHour,
  isInFinalPreviewWindow,
  isInWinnerCelebrateWindow,
  isScheduleSlotReleased,
  myanmarNow,
  SCHEDULE_HOURS,
} from '../constants/hourly2d'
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
  const previewTick = usePreviewTick()
  const now = myanmarNow()
  const releasedResults = filterReleasedHourlyResults(results, now)
  const latest = releasedResults.sort((a, b) => b.hour - a.hour)[0]
  const nextUpcomingHour = date === now.date ? findNextPreviewHour(now, releasedResults) : undefined
  const celebratingWinner = Boolean(
    latest &&
      /^\d{2}$/.test(latest.number) &&
      date === now.date &&
      isInWinnerCelebrateWindow(latest.hour, now, date),
  )
  const showPreview = !celebratingWinner && nextUpcomingHour !== undefined
  const lockFirstDigit =
    showPreview && nextUpcomingHour !== undefined && isInFinalPreviewWindow(nextUpcomingHour, now)
  const upcomingStored = results.find((item) => item.hour === nextUpcomingHour)
  const lockedTensDigit =
    lockFirstDigit && upcomingStored?.previewTensOnly && /^\d/.test(upcomingStored.number)
      ? Number(upcomingStored.number.charAt(0))
      : undefined
  const excludedOnesDigit =
    lockFirstDigit && lockedTensDigit !== undefined ? upcomingStored?.excludedPreviewOnes : undefined
  const heroPreviewNumber =
    showPreview && nextUpcomingHour !== undefined
      ? buildPreviewNumber(
          date,
          nextUpcomingHour,
          previewTick,
          lockFirstDigit,
          lockedTensDigit,
          excludedOnesDigit,
        )
      : undefined
  const heroNumber = heroPreviewNumber ?? latest?.number ?? '--'
  const updateStamp = formatUpdateStamp(latest?.capturedAt, language)
  const heroDigits = heroNumber.padStart(2, ' ').slice(-2).split('')

  return (
    <div>
      {showHero && (
        <section className={`buffalo-hero-card ${celebratingWinner ? 'buffalo-hero-celebrate' : ''}`}>
          <span className="buffalo-hero-card-mask" aria-hidden="true" />
          <div className="buffalo-hero-card-content text-center">
            <p
              key={heroPreviewNumber ? 'preview' : `latest-${heroNumber}`}
              className={`buffalo-hero-number ${
                heroPreviewNumber ? '' : celebratingWinner ? 'animate-winner-celebrate' : 'animate-number-pop'
              }`}
              aria-label={heroPreviewNumber ? t('upcoming') : t('latestWinner')}
            >
              {heroDigits.map((digit, index) => {
                const rollingDigit = Boolean(heroPreviewNumber) && (!lockFirstDigit || index === 1)
                return (
                  <span
                    key={rollingDigit ? `${index}-${digit}-${previewTick}` : `${index}-${digit}`}
                    className={`buffalo-hero-digit ${
                      rollingDigit ? 'animate-random-update' : celebratingWinner ? 'animate-winner-digit' : ''
                    }`}
                    style={{
                      color:
                        digit === ' ' || digit === '-'
                          ? 'rgba(255,255,255,0.35)'
                          : DIGIT_COLORS[(index + Number(digit || 0)) % DIGIT_COLORS.length],
                    }}
                  >
                    {digit === ' ' ? '-' : digit}
                  </span>
                )
              })}
            </p>
            <div className="mx-auto mt-3 flex max-w-md items-center justify-center gap-2 rounded-md bg-[#5c3d08]/70 px-3 py-1.5 ring-1 ring-[#f2d56a]/40 backdrop-blur-sm">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-green shadow-[0_0_10px_rgba(34,197,94,0.55)]">
                <CheckIcon />
              </span>
              <p className="text-[12px] font-semibold tracking-wide text-[#fff8e7] drop-shadow">
                {t('update')} : {updateStamp}
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="buffalo-results-grid grid grid-cols-2 gap-2.5 sm:gap-3">
        {SCHEDULE_HOURS.map((hour, index) => {
          const scheduledResult = releasedResults.find((item) => item.hour === hour)
          const isReleased = isScheduleSlotReleased(hour, now, date)
          // Once released with a stored winner, that plaque is permanently locked.
          const wonNumber =
            isReleased && scheduledResult?.number && /^\d{2}$/.test(scheduledResult.number)
              ? scheduledResult.number
              : undefined
          const isUpcoming = !wonNumber && hour === nextUpcomingHour
          const displayNumber =
            wonNumber ?? (isUpcoming || (isReleased && !scheduledResult) ? '...' : '--')
          const isCurrent = Boolean(
            wonNumber && latest && latest.hour === hour && latest.number === wonNumber,
          )
          const isWaiting = !wonNumber && (isUpcoming || (isReleased && !scheduledResult))

          return (
            <ResultPlaque
              key={hour}
              hour={hour}
              number={displayNumber}
              emblemUrl={cardEmblem}
              colorSeed={index}
              isWaiting={isWaiting}
              isCurrent={isCurrent}
              isLocked={Boolean(wonNumber)}
              status={wonNumber ? t('winner') : isUpcoming ? t('upcoming') : isReleased ? t('pending') : t('pending')}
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
  isLocked,
  status,
}: {
  hour: number
  number: string
  emblemUrl: string
  colorSeed: number
  isWaiting: boolean
  isCurrent: boolean
  isLocked: boolean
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
      } ${isLocked ? 'buffalo-plaque-locked' : ''}`}
      aria-label={`${timeLabel} ${status} ${number}`}
    >
      <div className="buffalo-plaque-face">
        {isDots ? (
          <p className="buffalo-plaque-number buffalo-plaque-dots" aria-hidden="true">
            <span className="buffalo-dot" />
            <span className="buffalo-dot" />
            <span className="buffalo-dot" />
          </p>
        ) : (
          <p
            key={isLocked ? `won-${number}` : `static-${number}`}
            className={`buffalo-plaque-number ${isLocked && isCurrent ? 'animate-number-pop' : ''}`}
          >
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

const PREVIEW_TICK_MS = 15_000

function usePreviewTick(): number {
  const [tick, setTick] = useState(() => Math.floor(Date.now() / PREVIEW_TICK_MS))

  useEffect(() => {
    let interval = 0
    const delay = PREVIEW_TICK_MS - (Date.now() % PREVIEW_TICK_MS) + 50
    const boundary = window.setTimeout(() => {
      setTick(Math.floor(Date.now() / PREVIEW_TICK_MS))
      interval = window.setInterval(() => {
        setTick(Math.floor(Date.now() / PREVIEW_TICK_MS))
      }, PREVIEW_TICK_MS)
    }, delay)

    return () => {
      window.clearTimeout(boundary)
      window.clearInterval(interval)
    }
  }, [])

  return tick
}
