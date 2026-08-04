import { useEffect, useMemo, useState } from 'react'
import { fetchHourlyArchive } from '../api/hourly2d'
import Hourly2DBoard from '../components/Hourly2DBoard'
import { useLanguage, type Language } from '../context/LanguageContext'
import { useHourly2D } from '../hooks/useHourly2D'
import type { Hourly2DResult } from '../types/live2d'
import { formatDate, formatMonthYear, WEEKDAY_LABELS } from '../utils/format'

export default function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState(todayMMT)
  const [archive, setArchive] = useState<Hourly2DResult[]>([])
  const [archiveError, setArchiveError] = useState('')
  const { results, error } = useHourly2D(selectedDate)
  const { language, t } = useLanguage()

  useEffect(() => {
    void fetchHourlyArchive()
      .then((results) => setArchive(results.filter(isResultReleased)))
      .catch((cause) => setArchiveError(cause instanceof Error ? cause.message : 'Could not load history'))
  }, [])

  const dates = useMemo(() => [...new Set(archive.map((result) => result.date))], [archive])
  const calendarDays = useMemo(() => buildCalendarDays(selectedDate), [selectedDate])
  const latestDate = [...dates].sort().reverse()[0] ?? null

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="rounded-xl bg-black/45 px-3 py-2 ring-1 ring-white/10 backdrop-blur-sm">
        <h2 className="text-lg font-bold text-white">{t('historyTitle')}</h2>
        <p className="text-xs text-white/60">{t('historySubtitle')}</p>
      </div>

      <MonthNavigator selectedDate={selectedDate} onChange={setSelectedDate} availableDates={dates} language={language} />

      <section className="rounded-xl bg-black/75 p-3 ring-1 ring-white/10 backdrop-blur-md sm:p-4">
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAY_LABELS[language].map((day) => (
            <div
              key={day}
              className={
                language === 'mm'
                  ? 'flex min-h-[2.4rem] items-center justify-center px-0.5 py-1 text-center text-[7px] font-medium leading-[1.15] text-white/55 sm:text-[8px]'
                  : 'py-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-white/55'
              }
            >
              {day}
            </div>
          ))}
          {calendarDays.map((day, index) => (
            <CalendarDay
              key={index}
              day={day}
              isSelected={day.date === selectedDate}
              hasResults={day.date ? dates.includes(day.date) : false}
              onSelect={() => day.date && setSelectedDate(day.date)}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-3 rounded-lg bg-black/55 px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/10 backdrop-blur-sm">
          {formatDate(selectedDate, language)}
        </h3>
        <Hourly2DBoard date={selectedDate} results={results} showHero={false} />
        {(error || archiveError) && (
          <p className="mt-3 rounded-xl bg-brand-red/10 p-4 text-sm text-brand-red ring-1 ring-brand-red/30">
            {error || archiveError}
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold text-white/80">{t('historyStats')}</h3>
        <div className="grid grid-cols-3 gap-2">
          <StatCard label={t('winners')} value={String(archive.length)} />
          <StatCard label={t('days')} value={String(dates.length)} />
          <StatCard label={t('latest')} value={latestDate ? formatDate(latestDate, language).split(' ').slice(0, 2).join(' ') : '-'} />
        </div>
      </section>
    </div>
  )
}

interface CalendarDayData {
  date: string | null
  dayNum: number | null
}

function buildCalendarDays(selectedDate: string): CalendarDayData[] {
  const selected = new Date(`${selectedDate}T00:00:00`)
  const year = selected.getFullYear()
  const month = selected.getMonth()
  const startPad = new Date(year, month, 1).getDay()
  const lastDay = new Date(year, month + 1, 0).getDate()
  const days: CalendarDayData[] = []

  for (let index = 0; index < startPad; index++) days.push({ date: null, dayNum: null })
  for (let day = 1; day <= lastDay; day++) {
    days.push({
      date: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      dayNum: day,
    })
  }
  return days
}

function MonthNavigator({
  selectedDate,
  onChange,
  availableDates,
  language,
}: {
  selectedDate: string
  onChange: (date: string) => void
  availableDates: string[]
  language: Language
}) {
  const { t } = useLanguage()
  const selected = new Date(`${selectedDate}T00:00:00`)

  function navigate(delta: number) {
    const next = new Date(selected)
    next.setDate(1)
    next.setMonth(next.getMonth() + delta)
    const month = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`
    const available = availableDates.find((date) => date.startsWith(month))
    onChange(available ?? `${month}-01`)
  }

  return (
    <div className="flex items-center justify-between rounded-xl bg-black/75 px-4 py-3 ring-1 ring-white/10 backdrop-blur-md">
      <button type="button" onClick={() => navigate(-1)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label={t('previousMonth')}>‹</button>
      <span className="text-sm font-semibold text-white">
        {formatMonthYear(selectedDate, language)}
      </span>
      <button type="button" onClick={() => navigate(1)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label={t('nextMonth')}>›</button>
    </div>
  )
}

function CalendarDay({
  day,
  isSelected,
  hasResults,
  onSelect,
}: {
  day: CalendarDayData
  isSelected: boolean
  hasResults: boolean
  onSelect: () => void
}) {
  if (!day.dayNum) return <div className="aspect-square rounded-lg bg-white/5" />
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex aspect-square flex-col items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
        isSelected
          ? 'bg-brand-gold text-black shadow-[0_0_12px_rgba(251,191,36,0.35)]'
          : hasResults
            ? 'bg-white/14 text-white ring-1 ring-white/15 hover:bg-white/20'
            : 'bg-white/8 text-white/70 ring-1 ring-white/8 hover:bg-white/14 hover:text-white'
      }`}
    >
      {day.dayNum}
      {hasResults && !isSelected && <span className="mt-0.5 block h-1 w-1 rounded-full bg-brand-gold" />}
    </button>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/75 px-3 py-3 text-center ring-1 ring-white/10 backdrop-blur-md">
      <p className="text-lg font-bold text-brand-gold">{value}</p>
      <p className="text-[10px] text-white/50">{label}</p>
    </div>
  )
}

function todayMMT(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yangon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${value('year')}-${value('month')}-${value('day')}`
}

function isResultReleased(result: Hourly2DResult): boolean {
  const now = myanmarDateAndHour()
  return result.date < now.date || (result.date === now.date && result.hour <= now.hour)
}

function myanmarDateAndHour(): { date: string; hour: number } {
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
