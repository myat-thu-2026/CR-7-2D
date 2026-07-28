import Hourly2DBoard from '../components/Hourly2DBoard'
import { useLanguage } from '../context/LanguageContext'
import { useHourly2D } from '../hooks/useHourly2D'

export default function TwoDPage() {
  const date = todayMMT()
  const { results, error } = useHourly2D(date)
  const { t } = useLanguage()

  return (
    <div className="space-y-4 animate-slide-up">
      <div>
        <h2 className="text-lg font-bold text-white">{t('twoDTitle')}</h2>
        <p className="text-xs text-slate-400">{t('twoDSubtitle')}</p>
      </div>
      <Hourly2DBoard date={date} results={results} />
      {error && <p className="rounded-xl bg-brand-red/10 p-4 text-sm text-brand-red ring-1 ring-brand-red/30">{error}</p>}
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
