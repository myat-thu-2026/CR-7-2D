import { useEffect, useState } from 'react'
import { fetch2DResults, fetch3DResults } from '../api/client'
import Hourly2DBoard from '../components/Hourly2DBoard'
import Live2DBoard from '../components/Live2DBoard'
import { Result3DCard } from '../components/NumberDisplay'
import { useSettings } from '../context/SettingsContext'
import { useHourly2D } from '../hooks/useHourly2D'
import { useLive2D } from '../hooks/useLive2D'
import type { SiteSettings } from '../types/api'
import type { Result2D, Result3D } from '../types/lottery'
import { formatDate, slotLabel } from '../utils/format'

export default function HomePage() {
  const { data: live, loading, error } = useLive2D()
  const { results: hourlyResults, error: hourlyError } = useHourly2D(live?.date)
  const settings = useSettings()
  const [history2D, setHistory2D] = useState<Result2D[]>([])
  const [history3D, setHistory3D] = useState<Result3D[]>([])

  useEffect(() => {
    void fetch2DResults(8).then(setHistory2D).catch(() => {})
    void fetch3DResults(5).then(setHistory3D).catch(() => {})
  }, [])

  return (
    <div className="space-y-5 animate-slide-up">
      {settings.announcement && (
        <div className="rounded-xl bg-brand-gold/10 px-4 py-3 text-sm text-brand-gold ring-1 ring-brand-gold/30">
          {settings.announcement}
        </div>
      )}

      {loading && !live && <LoadingState />}
      {error && !live && <LiveError message={error} />}
      {live && (
        <>
          {error && (
            <p className="rounded-lg bg-brand-red/10 px-3 py-2 text-xs text-brand-red">
              Live refresh failed. Showing the last successful update.
            </p>
          )}
          <Live2DBoard data={live} />
          <Hourly2DBoard date={live.date} results={hourlyResults} live={live} />
          {hourlyError && (
            <p className="rounded-lg bg-brand-red/10 px-3 py-2 text-xs text-brand-red">{hourlyError}</p>
          )}
        </>
      )}

      <PreviousWinningNumbers history2D={history2D} history3D={history3D} />

      {history3D[0] && (
        <section>
          <SectionHeader title="3D Latest" subtitle="နောက်ဆုံးရ ၃D" />
          <Result3DCard
            number={history3D[0].number}
            date={history3D[0].date}
            drawDay={history3D[0].drawDay}
            variant="hero"
          />
        </section>
      )}

      <DrawSchedule />
      <ContactSection settings={settings} />
    </div>
  )
}

function PreviousWinningNumbers({
  history2D,
  history3D,
}: {
  history2D: Result2D[]
  history3D: Result3D[]
}) {
  return (
    <section className="rounded-xl bg-surface-card/40 p-4 ring-1 ring-slate-700/30">
      <SectionHeader title="Saved history" subtitle="သိမ်းထားသော ရလဒ်များ" />
      {history2D.length === 0 && history3D.length === 0 ? (
        <p className="text-xs text-slate-400">No saved results yet. Live data is shown above without writing from the public browser.</p>
      ) : (
        <div className="space-y-2">
          {history2D.slice(0, 6).map((result) => (
            <div key={`2d-${result.id}`} className="flex items-center justify-between rounded-lg bg-surface-elevated/40 px-3 py-2">
              <div>
                <p className="text-xs text-slate-400">
                  2D · {formatDate(result.date, 'mm')} · {slotLabel(result.slot)}
                </p>
                <p className="text-lg font-bold text-brand-gold">{result.number}</p>
              </div>
              <p className="text-xs text-slate-500">SET {result.setIndex.toFixed(2)} · {result.value}</p>
            </div>
          ))}
          {history3D.slice(0, 3).map((result) => (
            <div key={`3d-${result.id}`} className="flex items-center justify-between rounded-lg bg-surface-elevated/40 px-3 py-2">
              <div>
                <p className="text-xs text-slate-400">3D · {formatDate(result.date, 'mm')}</p>
                <p className="text-lg font-bold text-brand-gold">{result.number}</p>
              </div>
              <p className="text-xs text-slate-500">Draw day {result.drawDay}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-2 flex items-baseline gap-2">
      <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
      <span className="text-[11px] text-slate-500">{subtitle}</span>
    </div>
  )
}

function DrawSchedule() {
  const slots = [
    { time: '09:30 AM', session: 'Morning', sessionMm: 'မနက်' },
    { time: '12:01 PM', session: 'Morning', sessionMm: 'မနက်' },
    { time: '02:00 PM', session: 'Evening', sessionMm: 'ညနေ' },
    { time: '04:30 PM', session: 'Evening', sessionMm: 'ညနေ' },
  ]

  return (
    <section className="rounded-xl bg-surface-card/40 p-4 ring-1 ring-slate-700/30">
      <h3 className="mb-3 text-sm font-semibold text-slate-300">Draw schedule</h3>
      <p className="mb-3 text-[11px] text-slate-500">Thailand working days · Myanmar display times</p>
      <div className="grid grid-cols-2 gap-2">
        {slots.map(({ time, session, sessionMm }) => (
          <div key={time} className="rounded-lg bg-surface-elevated/50 px-3 py-2 text-center">
            <p className="text-sm font-semibold text-brand-gold">{time}</p>
            <p className="text-[10px] text-slate-400">{session} · {sessionMm}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function ContactSection({ settings }: { settings: SiteSettings }) {
  const contacts = [
    settings.contactPhone && { label: 'Phone', value: settings.contactPhone, href: `tel:${settings.contactPhone}` },
    settings.contactEmail && { label: 'Email', value: settings.contactEmail, href: `mailto:${settings.contactEmail}` },
    settings.contactTelegram && {
      label: 'Telegram',
      value: settings.contactTelegram,
      href: settings.contactTelegram.startsWith('http')
        ? settings.contactTelegram
        : `https://t.me/${settings.contactTelegram.replace(/^@/, '')}`,
    },
    settings.contactFacebook && { label: 'Facebook', value: 'Open page', href: settings.contactFacebook },
    settings.contactViber && { label: 'Viber', value: settings.contactViber, href: `viber://chat?number=${encodeURIComponent(settings.contactViber)}` },
  ].filter((contact): contact is { label: string; value: string; href: string } => Boolean(contact))

  if (!contacts.length) return null

  return (
    <section className="rounded-xl bg-surface-card/40 p-4 ring-1 ring-slate-700/30">
      <SectionHeader title="Contact us" subtitle="ဆက်သွယ်ရန်" />
      <div className="grid gap-2 sm:grid-cols-2">
        {contacts.map((contact) => (
          <a key={contact.label} href={contact.href} target={contact.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="rounded-lg bg-surface-elevated/50 px-3 py-2 hover:bg-surface-elevated">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">{contact.label}</p>
            <p className="truncate text-sm font-medium text-slate-200">{contact.value}</p>
          </a>
        ))}
      </div>
    </section>
  )
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <div className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-brand-gold border-t-transparent" />
      <p className="text-sm">Connecting to live 2D…</p>
    </div>
  )
}

function LiveError({ message }: { message: string }) {
  return (
    <div className="rounded-xl bg-brand-red/10 p-5 text-center ring-1 ring-brand-red/30">
      <p className="text-sm font-medium text-brand-red">Live 2D is temporarily unavailable</p>
      <p className="mt-1 text-xs text-slate-400">{message}</p>
    </div>
  )
}
