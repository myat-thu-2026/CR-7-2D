import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { mediaUrl } from '../api/client'
import { useSettings } from '../context/SettingsContext'
import { useLanguage } from '../context/LanguageContext'
import { requestPwaInstall } from '../lib/pwa'

const DEFAULT_BG = '/buffalo-bg.png'

const navItems = [
  { kind: 'route' as const, to: '/', label: '2D', icon: TwoDIcon, paths: ['/', '/2d'] as string[] },
  { kind: 'route' as const, to: '/calendar', labelKey: 'calendar' as const, icon: CalendarIcon, paths: ['/calendar'] as string[] },
  { kind: 'install' as const, labelKey: 'installApp' as const, icon: InstallIcon },
]

export default function Layout() {
  const settings = useSettings()
  const { language, setLanguage, t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const bg = mediaUrl(settings.backgroundImageUrl) || DEFAULT_BG
  const overlay = Math.min(90, Math.max(0, settings.backgroundOverlay ?? 65))

  const installApp = async () => {
    const result = await requestPwaInstall()
    if (result === 'unavailable') window.alert(t('installHelp'))
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-black">
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bg})` }}
      />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{ backgroundColor: settings.backgroundColor, opacity: overlay / 100 }}
      />

      <header className="sticky top-0 z-50 bg-black">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-w-0 text-left"
            aria-label={settings.appName}
          >
            <h1 className="truncate text-[1.15rem] font-bold italic tracking-wide text-white">
              {settings.appName || 'Buffalo 2D'}
            </h1>
          </button>

          <div className="flex items-center gap-2">
            <LanguageSwitcher
              language={language}
              onChange={setLanguage}
              label={t('language')}
            />

            <NavLink
              to="/calendar"
              className="rounded-md p-1.5 text-white transition-colors hover:bg-white/10"
              aria-label={t('calendar')}
            >
              <HeaderCalendarIcon />
            </NavLink>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-lg flex-1 px-3 py-3 pb-24 sm:px-4">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg">
          {navItems.map((item) => {
            const Icon = item.icon
            if (item.kind === 'install') {
              return (
                <button
                  key="install"
                  type="button"
                  onClick={() => void installApp()}
                  className="flex flex-1 flex-col items-center gap-0.5 py-2.5 text-white/55 transition-colors hover:text-white"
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
                className={() => {
                  const isActive = item.paths.includes(location.pathname)
                  return `flex flex-1 flex-col items-center gap-0.5 py-2.5 transition-colors ${
                    isActive ? 'text-nav-active' : 'text-white/55 hover:text-white'
                  }`
                }}
              >
                {(() => {
                  const isActive = item.paths.includes(location.pathname)
                  const Icon = item.icon
                  return (
                    <>
                      <Icon active={isActive} />
                      <span className="text-[10px] font-medium">{'label' in item ? item.label : t(item.labelKey)}</span>
                    </>
                  )
                })()}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

function LanguageSwitcher({
  language,
  onChange,
  label,
}: {
  language: 'mm' | 'en'
  onChange: (language: 'mm' | 'en') => void
  label: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function closeOnOutside(event: MouseEvent | TouchEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutside)
    document.addEventListener('touchstart', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutside)
      document.removeEventListener('touchstart', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="rounded-md p-1.5 text-white transition-colors hover:bg-white/10"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <GlobeIcon />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-[60] mt-2 w-36 overflow-hidden rounded-xl bg-black p-1 shadow-2xl ring-1 ring-white/15"
        >
          <LanguageOption
            label="မြန်မာ"
            selected={language === 'mm'}
            onSelect={() => {
              onChange('mm')
              setOpen(false)
            }}
          />
          <LanguageOption
            label="English"
            selected={language === 'en'}
            onSelect={() => {
              onChange('en')
              setOpen(false)
            }}
          />
        </div>
      )}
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
        selected ? 'bg-brand-gold/15 text-brand-gold' : 'text-white/80 hover:bg-white/10'
      }`}
    >
      <span>{label}</span>
      {selected && <span aria-hidden="true">✓</span>}
    </button>
  )
}

function GlobeIcon() {
  return (
    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5a17.92 17.92 0 01-8.716-2.247m0 0A8.966 8.966 0 013 12c0-1.105.168-2.17.48-3.147"
      />
    </svg>
  )
}

function HeaderCalendarIcon() {
  return (
    <svg className="h-7 w-7" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="22" height="20" rx="3" fill="#f8fafc" />
      <rect x="3" y="5" width="22" height="6" rx="2" fill="#ef4444" />
      <rect x="3" y="9" width="22" height="2" fill="#2563eb" />
      <circle cx="9" cy="15.5" r="1.2" fill="#334155" />
      <circle cx="14" cy="15.5" r="1.2" fill="#334155" />
      <circle cx="19" cy="15.5" r="1.2" fill="#334155" />
      <circle cx="9" cy="20" r="1.2" fill="#334155" />
      <circle cx="14" cy="20" r="1.2" fill="#334155" />
      <circle cx="19" cy="20" r="1.2" fill="#94a3b8" />
    </svg>
  )
}

function TwoDIcon({ active }: { active: boolean }) {
  return (
    <div
      className={`flex h-5 w-5 items-center justify-center rounded text-[9px] font-bold ${
        active ? 'bg-nav-active text-black' : 'border border-current'
      }`}
    >
      2D
    </div>
  )
}

function InstallIcon({ active }: { active: boolean }) {
  return (
    <svg className={`h-5 w-5 ${active ? 'text-nav-active' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M5 15v4a2 2 0 002 2h10a2 2 0 002-2v-4" />
    </svg>
  )
}

function CalendarIcon({ active }: { active: boolean }) {
  return (
    <svg className={`h-5 w-5 ${active ? 'text-nav-active' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
  )
}
