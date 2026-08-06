import Hourly2DBoard from '../components/Hourly2DBoard'
import { useSettings } from '../context/SettingsContext'
import { useLanguage } from '../context/LanguageContext'
import { useHourly2D } from '../hooks/useHourly2D'
import type { SiteSettings } from '../types/api'

export default function HomePage() {
  const date = todayMMT()
  const { results, error } = useHourly2D(date)
  const settings = useSettings()

  return (
    <div className="space-y-4 animate-slide-up">
      {settings.announcement && (
        <div className="rounded-lg bg-black/55 px-3 py-2 text-sm text-brand-gold ring-1 ring-brand-gold/35 backdrop-blur-sm">
          {settings.announcement}
        </div>
      )}

      <Hourly2DBoard date={date} results={results} />
      {error && <p className="rounded-lg bg-brand-red/15 px-3 py-2 text-xs text-brand-red ring-1 ring-brand-red/30">{error}</p>}

      <ContactSection settings={settings} />
    </div>
  )
}

function ContactSection({ settings }: { settings: SiteSettings }) {
  const { t } = useLanguage()
  const contacts = [
    settings.contactPhone && { label: t('phone'), value: settings.contactPhone, href: `tel:${settings.contactPhone}` },
    settings.contactEmail && { label: t('email'), value: settings.contactEmail, href: `mailto:${settings.contactEmail}` },
    settings.contactTelegram && {
      label: t('telegram'),
      value: settings.contactTelegram,
      href: settings.contactTelegram.startsWith('http')
        ? settings.contactTelegram
        : `https://t.me/${settings.contactTelegram.replace(/^@/, '')}`,
    },
    settings.contactFacebook && { label: t('facebook'), value: t('openPage'), href: settings.contactFacebook },
    settings.contactViber && { label: t('viber'), value: settings.contactViber, href: `viber://chat?number=${encodeURIComponent(settings.contactViber)}` },
  ].filter((contact): contact is { label: string; value: string; href: string } => Boolean(contact))

  if (!contacts.length) return null

  return (
    <section className="rounded-xl bg-black/45 p-4 ring-1 ring-white/10 backdrop-blur-sm">
      <div className="mb-2 flex items-baseline gap-2">
        <h3 className="text-sm font-semibold text-white">{t('contactUs')}</h3>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {contacts.map((contact) => (
          <a
            key={contact.label}
            href={contact.href}
            target={contact.href.startsWith('http') ? '_blank' : undefined}
            rel="noreferrer"
            className="rounded-lg bg-white/5 px-3 py-2 hover:bg-white/10"
          >
            <p className="text-[10px] uppercase tracking-wide text-white/50">{contact.label}</p>
            <p className="truncate text-sm font-medium text-white">{contact.value}</p>
          </a>
        ))}
      </div>
    </section>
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
