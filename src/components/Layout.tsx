import { NavLink, Outlet } from 'react-router-dom'
import { useState } from 'react'
import { mediaUrl } from '../api/client'
import { useLiveClock } from '../hooks/useLiveClock'
import { useSettings } from '../context/SettingsContext'
import { useLanguage } from '../context/LanguageContext'
import { requestPwaInstall } from '../lib/pwa'

const navItems = [
  { kind: 'route' as const, to: '/', labelKey: 'home' as const, icon: HomeIcon },
  { kind: 'route' as const, to: '/2d', label: '2D', icon: TwoDIcon },
  { kind: 'install' as const, labelKey: 'installApp' as const, icon: InstallIcon },
  { kind: 'route' as const, to: '/calendar', labelKey: 'calendar' as const, icon: CalendarIcon },
]

export default function Layout() {
  const settings = useSettings()
  const { language, setLanguage, t } = useLanguage()
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false)
  const bg = mediaUrl(settings.backgroundImageUrl)
  const logo = mediaUrl(settings.logoUrl)
  const overlay = Math.min(90, Math.max(0, settings.backgroundOverlay ?? 65))

  const installApp = async () => {
    const result = await requestPwaInstall()
    if (result === 'unavailable') window.alert(t('installHelp'))
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-surface">
      {bg && (
        <>
          <div
            className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${bg})` }}
          />
          <div
            className="pointer-events-none fixed inset-0 z-0"
            style={{ backgroundColor: settings.backgroundColor, opacity: overlay / 100 }}
          />
        </>
      )}

      <header className="sticky top-0 z-50 border-b border-slate-700/50 bg-surface/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-lg grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {logo ? (
              <img
                src={logo}
                alt={settings.appName}
                className="h-9 w-9 rounded-lg object-cover ring-1 ring-brand-gold/40"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-gold/20 ring-1 ring-brand-gold/40">
                <span className="text-sm font-bold text-brand-gold">2D</span>
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold leading-tight text-white">{settings.appName}</h1>
              <p className="truncate text-[11px] text-slate-400">{settings.appSubtitle}</p>
            </div>
          </div>
          <Clock />
          <div
            className="relative justify-self-end"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setLanguageMenuOpen(false)
            }}
          >
            <button
              type="button"
              onClick={() => setLanguageMenuOpen((open) => !open)}
              className="flex items-center gap-1.5 rounded-lg bg-surface-elevated px-2.5 py-1.5 text-[10px] font-semibold text-slate-200 ring-1 ring-slate-600 hover:text-white"
              aria-label={t('language')}
              aria-haspopup="menu"
              aria-expanded={languageMenuOpen}
            >
              <span>{language === 'mm' ? 'မြန်မာ' : 'English'}</span>
              <ChevronDown open={languageMenuOpen} />
            </button>
            {languageMenuOpen && (
              <div role="menu" className="absolute right-0 top-full z-[60] mt-2 w-32 overflow-hidden rounded-xl bg-surface-card p-1 shadow-2xl ring-1 ring-slate-600">
                <LanguageOption
                  label="မြန်မာ"
                  selected={language === 'mm'}
                  onSelect={() => {
                    setLanguage('mm')
                    setLanguageMenuOpen(false)
                  }}
                />
                <LanguageOption
                  label="English"
                  selected={language === 'en'}
                  onSelect={() => {
                    setLanguage('en')
                    setLanguageMenuOpen(false)
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-lg flex-1 px-4 py-4 pb-24">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-700/50 bg-surface-card/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg">
          {navItems.map((item) => {
            const Icon = item.icon
            if (item.kind === 'install') {
              return (
                <button
                  key="install"
                  type="button"
                  onClick={() => void installApp()}
                  className="flex flex-1 flex-col items-center gap-0.5 py-2.5 text-slate-400 transition-colors hover:text-slate-200"
                >
                  <Icon active={false} />
                  <span className="text-[10px] font-medium">{t(item.labelKey)}</span>
                </button>
              )
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-1 flex-col items-center gap-0.5 py-2.5 transition-colors ${
                    isActive ? 'text-brand-gold' : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon active={isActive} />
                    <span className="text-[10px] font-medium">{'label' in item ? item.label : t(item.labelKey)}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

function Clock() {
  const time = useLiveClock()

  return (
    <div className="whitespace-nowrap text-center">
      <p className="text-sm font-semibold tabular-nums text-slate-200">{time}</p>
      <p className="text-[10px] text-slate-500">MMT (UTC+6:30)</p>
    </div>
  )
}

function LanguageOption({ label, selected, onSelect }: { label: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs ${
        selected ? 'bg-brand-gold/10 text-brand-gold' : 'text-slate-300 hover:bg-surface-elevated'
      }`}
    >
      <span>{label}</span>
      {selected && <span aria-hidden="true">✓</span>}
    </button>
  )
}

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
    </svg>
  )
}

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg className={`h-5 w-5 ${active ? 'fill-brand-gold' : 'fill-none stroke-current'}`} viewBox="0 0 24 24" strokeWidth={active ? 0 : 1.5}>
      {!active && <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />}
      {active && <path d="M11.47 3.841a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />}
    </svg>
  )
}

function TwoDIcon({ active }: { active: boolean }) {
  return (
    <div className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${active ? 'bg-brand-gold text-surface' : 'border border-current'}`}>
      2D
    </div>
  )
}

function InstallIcon({ active }: { active: boolean }) {
  return (
    <svg className={`h-5 w-5 ${active ? 'text-brand-gold' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M5 15v4a2 2 0 002 2h10a2 2 0 002-2v-4" />
    </svg>
  )
}

function CalendarIcon({ active }: { active: boolean }) {
  return (
    <svg className={`h-5 w-5 ${active ? 'text-brand-gold' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
  )
}

