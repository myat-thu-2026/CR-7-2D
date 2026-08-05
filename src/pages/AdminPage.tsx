import { useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { fetchSettings, mediaUrl, saveSettings, uploadImage, uploadPwaIcon } from '../api/client'
import { fetchHourly2D, saveHourlySchedule } from '../api/hourly2d'
import { useSettings, useSettingsContext } from '../context/SettingsContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { createPwaIcons } from '../lib/pwa'
import type { SiteSettings, UploadKind } from '../types/api'
import { SCHEDULE_HOURS } from '../constants/hourly2d'

type Section = 'winning' | 'branding' | 'images' | 'contact'

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCheckingAuth(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setCheckingAuth(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) {
      setAuthorized(null)
      return
    }
    let active = true
    setAuthorized(null)
    setAuthError('')
    void supabase.rpc('claim_first_admin').then(({ data, error }) => {
      if (!active) return
      if (error) {
        setAuthError(error.message.includes('claim_first_admin')
          ? 'Run the latest supabase/schema.sql migration, then reload this page.'
          : error.message)
        setAuthorized(false)
      } else {
        setAuthorized(Boolean(data))
      }
    })
    return () => {
      active = false
    }
  }, [session])

  if (!isSupabaseConfigured) return <SetupRequired />
  if (checkingAuth) return <Status text="Checking your session…" />
  if (!session) return <Login />
  if (authorized === null) return <Status text="Verifying admin access…" />
  if (!authorized) return <AccessDenied error={authError} />
  return <SiteDashboard email={session.user.email ?? 'Admin'} />
}

function Login() {
  const siteSettings = useSettings()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [checkingSetup, setCheckingSetup] = useState(true)
  const [canSetup, setCanSetup] = useState(false)
  const [mode, setMode] = useState<'login' | 'setup'>('login')

  useEffect(() => {
    void supabase.rpc('has_admin').then(({ data, error: setupError }) => {
      if (setupError) {
        setError('Run the latest supabase/schema.sql migration, then reload this page.')
      } else {
        const firstSetup = !data
        setCanSetup(firstSetup)
        setMode(firstSetup ? 'setup' : 'login')
      }
      setCheckingSetup(false)
    })
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setMessage('')
    if (mode === 'setup') {
      const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
      if (signUpError) setError(signUpError.message)
      else if (!data.session) {
        setMessage('Confirm the account from your email, then return and sign in.')
        setMode('login')
      }
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) setError(signInError.message)
    }
    setSubmitting(false)
  }

  if (checkingSetup) return <Status text="Checking admin setup…" />

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-4xl items-center py-4 sm:py-8">
      <div className="grid w-full overflow-hidden rounded-2xl bg-surface-card shadow-2xl ring-1 ring-slate-700 md:grid-cols-[0.9fr_1.1fr]">
        <aside className="hidden flex-col justify-between border-r border-slate-700 bg-gradient-to-br from-slate-800 to-slate-900 p-8 md:flex lg:p-10">
          <div>
            <LogoMark logoUrl={siteSettings.logoUrl} appName={siteSettings.appName} />
            <h2 className="mt-6 text-3xl font-black leading-tight text-white">{siteSettings.appName}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              {siteSettings.appSubtitle}
            </p>
          </div>
          <div className="space-y-3">
            <Feature text="Schedule six 2D winning numbers every two hours from 10 AM to 8 PM" />
            <Feature text="Release each number automatically at its scheduled hour" />
            <Feature text="Manage branding, app logo, colors, and contact details" />
          </div>
        </aside>

        <form onSubmit={submit} className="space-y-5 p-5 sm:p-8 lg:p-10">
          <div>
            <div className="mb-4 md:hidden">
              <LogoMark logoUrl={siteSettings.logoUrl} appName={siteSettings.appName} />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Secure administration</p>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              {mode === 'setup' ? 'Create first admin' : 'Welcome back'}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {mode === 'setup'
                ? 'Set up the owner account for hourly results and site management.'
                : 'Sign in with your authorized administrator account.'}
            </p>
          </div>
          <div className="space-y-4">
            <Input label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} required />
            <Input label="Password" type="password" autoComplete={mode === 'setup' ? 'new-password' : 'current-password'} minLength={8} value={password} onChange={setPassword} required />
          </div>
          {message && <Alert tone="success">{message}</Alert>}
          {error && <Alert tone="error">{error}</Alert>}
          <button disabled={submitting} className="w-full rounded-xl bg-slate-100 py-3.5 font-semibold text-slate-900 hover:bg-white disabled:opacity-50">
            {submitting ? 'Please wait…' : mode === 'setup' ? 'Create admin account' : 'Sign in'}
          </button>
          {canSetup && (
            <button type="button" onClick={() => setMode((value) => value === 'setup' ? 'login' : 'setup')} className="w-full text-xs text-slate-400 hover:text-white">
              {mode === 'setup' ? 'Already created the account? Sign in' : 'Create the first admin account'}
            </button>
          )}
        </form>
      </div>
    </div>
  )
}

function SiteDashboard({ email }: { email: string }) {
  const [section, setSection] = useState<Section>('winning')
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<UploadKind | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const { refreshSettings } = useSettingsContext()

  useEffect(() => {
    void fetchSettings()
      .then(setSettings)
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not load settings'))
      .finally(() => setLoading(false))
  }, [])

  async function persist(next: SiteSettings, success: string) {
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await saveSettings(next)
      setSettings(next)
      await refreshSettings()
      setMessage(success)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (settings) await persist(settings, 'Site settings saved')
  }

  async function handleUpload(kind: UploadKind, file?: File) {
    if (!settings || !file) return
    setUploading(kind)
    try {
      const url = await uploadImage(kind, file)
      const key = imageKey(kind)
      let next = { ...settings, [key]: url }
      if (kind === 'logo') {
        const { icon192, icon512 } = await createPwaIcons(file)
        const [pwaIcon192Url, pwaIcon512Url] = await Promise.all([
          uploadPwaIcon(icon192, 192),
          uploadPwaIcon(icon512, 512),
        ])
        next = { ...next, pwaIcon192Url, pwaIcon512Url }
      }
      await persist(next, `${imageLabel(kind)} updated`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload failed')
    } finally {
      setUploading(null)
    }
  }

  async function removeImage(kind: UploadKind) {
    if (!settings) return
    const next = { ...settings, [imageKey(kind)]: '' }
    if (kind === 'logo') {
      next.pwaIcon192Url = ''
      next.pwaIcon512Url = ''
    }
    await persist(next, `${imageLabel(kind)} removed`)
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">Site administration</p>
          <h1 className="text-xl font-bold text-white sm:text-2xl">Appearance & contact</h1>
          <p className="text-xs text-slate-400">{email}</p>
        </div>
        <button onClick={() => supabase.auth.signOut()} className="rounded-lg bg-surface-elevated px-3 py-2 text-xs text-slate-300 ring-1 ring-slate-600">
          Sign out
        </button>
      </header>

      <nav className="grid grid-cols-4 gap-1 rounded-xl bg-surface-card p-1 ring-1 ring-slate-700/60">
        {([
          ['winning', 'Winning'],
          ['branding', 'Branding'],
          ['images', 'Images'],
          ['contact', 'Contact'],
        ] as const).map(([key, label]) => (
          <button key={key} onClick={() => setSection(key)} className={`rounded-lg px-2 py-2.5 text-xs font-medium ${section === key ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-white'}`}>
            {label}
          </button>
        ))}
      </nav>

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {loading && <Status text="Loading site settings…" />}

      {section === 'winning' && <WinningSchedule />}
      {section !== 'winning' && settings && (
        <form onSubmit={submit}>
          {section === 'branding' && <BrandingFields settings={settings} setSettings={setSettings} />}
          {section === 'images' && (
            <ImageFields
              settings={settings}
              uploading={uploading}
              onUpload={handleUpload}
              onRemove={removeImage}
            />
          )}
          {section === 'contact' && <ContactFields settings={settings} setSettings={setSettings} />}
          <button disabled={saving || uploading !== null} className="mt-4 w-full rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-900 hover:bg-white disabled:opacity-50">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      )}
    </div>
  )
}

function WinningSchedule() {
  const [date, setDate] = useState(todayMMT)
  const [numbers, setNumbers] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    void fetchHourly2D(date)
      .then((results) => {
        if (!active) return
        setNumbers(Object.fromEntries(
          results
            .filter((result) => SCHEDULE_HOURS.some((hour) => hour === result.hour))
            .map((result) => [result.hour, result.number]),
        ))
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load schedule')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [date])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const saved = await saveHourlySchedule(date, numbers)
      setNumbers(Object.fromEntries(saved.map((result) => [result.hour, result.number])))
      setMessage('Winning-number schedule saved')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save schedule')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <Panel
        title="Hourly winning-number schedule"
        description="Enter six two-digit winners at two-hour intervals from 10 AM through 8 PM. Each number stays private until its Myanmar release hour."
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <Input label="Schedule date" type="date" value={date} onChange={setDate} required />
          <button type="button" onClick={() => setNumbers({})} className="rounded-lg px-3 py-2 text-xs text-brand-red hover:bg-brand-red/10">
            Clear this date
          </button>
        </div>

        {loading ? <Status text="Loading schedule…" /> : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {SCHEDULE_HOURS.map((hour) => (
              <label key={hour} className="rounded-xl bg-surface-elevated/40 p-3 text-xs text-slate-400 ring-1 ring-slate-700">
                <span className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">{hourLabel(hour)}</span>
                  <span className="text-[9px] uppercase text-slate-500">MMT</span>
                </span>
                <input
                  value={numbers[hour] ?? ''}
                  onChange={(event) => {
                    const number = event.target.value.replace(/\D/g, '').slice(0, 2)
                    setNumbers((current) => ({ ...current, [hour]: number }))
                  }}
                  inputMode="numeric"
                  pattern="\d{2}"
                  maxLength={2}
                  placeholder="--"
                  aria-label={`${hourLabel(hour)} winning number`}
                  className="mt-3 w-full rounded-lg bg-slate-900/50 px-3 py-3 text-center text-2xl font-black tracking-widest text-brand-gold ring-1 ring-slate-600 focus:outline-none focus:ring-slate-400"
                />
                <p className="mt-2 text-center text-[9px] text-slate-500">
                  Releases at {hourLabel(hour)}
                </p>
              </label>
            ))}
          </div>
        )}

        {message && <div className="mt-4"><Alert tone="success">{message}</Alert></div>}
        {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}
      </Panel>
      <button disabled={saving || loading} className="mt-4 w-full rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-900 hover:bg-white disabled:opacity-50">
        {saving ? 'Saving schedule…' : 'Save winning numbers'}
      </button>
    </form>
  )
}

function BrandingFields({ settings, setSettings }: SettingsFieldsProps) {
  return (
    <Panel title="Branding & appearance" description="These values update the public app immediately after saving.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Site name" value={settings.appName} onChange={(appName) => setSettings({ ...settings, appName })} required />
        <Input label="Subtitle" value={settings.appSubtitle} onChange={(appSubtitle) => setSettings({ ...settings, appSubtitle })} />
        <label className="sm:col-span-2 text-xs text-slate-400">
          Announcement
          <textarea value={settings.announcement} onChange={(event) => setSettings({ ...settings, announcement: event.target.value })} rows={3} className={fieldClasses} />
        </label>
        <ColorInput label="Primary color" value={settings.primaryColor} onChange={(primaryColor) => setSettings({ ...settings, primaryColor })} />
        <ColorInput label="Accent color" value={settings.accentColor} onChange={(accentColor) => setSettings({ ...settings, accentColor })} />
        <ColorInput label="Background color" value={settings.backgroundColor} onChange={(backgroundColor) => setSettings({ ...settings, backgroundColor })} />
        <ColorInput label="Card color" value={settings.cardColor} onChange={(cardColor) => setSettings({ ...settings, cardColor })} />
        <label className="sm:col-span-2 text-xs text-slate-400">
          Background darkness: {settings.backgroundOverlay}%
          <input type="range" min={0} max={90} value={settings.backgroundOverlay} onChange={(event) => setSettings({ ...settings, backgroundOverlay: Number(event.target.value) })} className="mt-3 w-full accent-slate-200" />
        </label>
      </div>
    </Panel>
  )
}

function ImageFields({ settings, uploading, onUpload, onRemove }: {
  settings: SiteSettings
  uploading: UploadKind | null
  onUpload: (kind: UploadKind, file?: File) => Promise<void>
  onRemove: (kind: UploadKind) => Promise<void>
}) {
  return (
    <Panel title="Images" description="Upload JPG, PNG, WebP, or GIF files up to 5MB.">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(['logo', 'loading', 'background', 'emblem'] as UploadKind[]).map((kind) => {
          const url = settings[imageKey(kind)]
          return (
            <div key={kind} className="overflow-hidden rounded-xl bg-surface-elevated/40 ring-1 ring-slate-700">
              <div className="flex aspect-video items-center justify-center bg-slate-900/50">
                {url ? (
                  <img
                    src={url}
                    alt=""
                    className={kind === 'emblem' ? 'h-full w-full object-contain p-4' : 'h-full w-full object-cover'}
                  />
                ) : (
                  <span className="text-xs text-slate-500">No image</span>
                )}
              </div>
              <div className="space-y-3 p-3">
                <p className="text-sm font-medium text-slate-200">{imageLabel(kind)}</p>
                <label className="block cursor-pointer rounded-lg bg-slate-100 px-3 py-2 text-center text-xs font-semibold text-slate-900">
                  {uploading === kind ? 'Uploading…' : 'Choose image'}
                  <input type="file" accept="image/*" disabled={uploading !== null} onChange={(event) => void onUpload(kind, event.target.files?.[0])} className="hidden" />
                </label>
                {url && <button type="button" onClick={() => void onRemove(kind)} className="w-full text-xs text-brand-red">Remove</button>}
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function ContactFields({ settings, setSettings }: SettingsFieldsProps) {
  return (
    <Panel title="Contact information" description="Only filled fields are displayed publicly.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Phone" type="tel" value={settings.contactPhone} onChange={(contactPhone) => setSettings({ ...settings, contactPhone })} placeholder="+95…" />
        <Input label="Support email" type="email" value={settings.contactEmail} onChange={(contactEmail) => setSettings({ ...settings, contactEmail })} placeholder="support@example.com" />
        <Input label="Telegram URL or username" value={settings.contactTelegram} onChange={(contactTelegram) => setSettings({ ...settings, contactTelegram })} placeholder="https://t.me/…" />
        <Input label="Facebook URL" value={settings.contactFacebook} onChange={(contactFacebook) => setSettings({ ...settings, contactFacebook })} placeholder="https://facebook.com/…" />
        <Input label="Viber number or URL" value={settings.contactViber} onChange={(contactViber) => setSettings({ ...settings, contactViber })} placeholder="+95…" />
      </div>
    </Panel>
  )
}

interface SettingsFieldsProps {
  settings: SiteSettings
  setSettings: (settings: SiteSettings) => void
}

const fieldClasses = 'mt-1 w-full rounded-lg bg-surface-elevated px-3 py-2.5 text-sm text-white ring-1 ring-slate-600 focus:outline-none focus:ring-slate-400'

function Input({ label, value, onChange, ...props }: {
  label: string
  value: string
  onChange: (value: string) => void
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <label className="block text-xs text-slate-400">
      {label}
      <input {...props} value={value} onChange={(event) => onChange(event.target.value)} className={fieldClasses} />
    </label>
  )
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="text-xs text-slate-400">
      {label}
      <div className="mt-1 flex gap-2">
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-12 rounded" />
        <input value={value} onChange={(event) => onChange(event.target.value)} className={`${fieldClasses} mt-0 min-w-0 flex-1`} />
      </div>
    </label>
  )
}

function Panel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-surface-card p-4 ring-1 ring-slate-700 sm:p-6">
      <h2 className="font-semibold text-white">{title}</h2>
      <p className="mb-5 mt-1 text-xs text-slate-500">{description}</p>
      {children}
    </section>
  )
}

function LogoMark({ logoUrl, appName }: { logoUrl: string; appName: string }) {
  const logo = mediaUrl(logoUrl)
  if (logo) {
    return <img src={logo} alt={`${appName} logo`} className="h-12 w-12 rounded-xl object-cover ring-1 ring-brand-gold/25" />
  }
  return <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gold/10 text-xl font-black text-brand-gold ring-1 ring-brand-gold/25">2D</span>
}

function Feature({ text }: { text: string }) {
  return <div className="flex items-center gap-3 text-sm"><span className="text-brand-gold">✓</span><span className="text-slate-300">{text}</span></div>
}

function Alert({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  return <p className={`rounded-lg px-3 py-2 text-sm ${tone === 'success' ? 'bg-brand-green/10 text-brand-green' : 'bg-brand-red/10 text-brand-red'}`}>{children}</p>
}

function Status({ text }: { text: string }) {
  return <div className="py-16 text-center text-sm text-slate-400">{text}</div>
}

function SetupRequired() {
  return <div className="mx-auto max-w-lg py-10"><Alert tone="error">Add your Supabase URL and anon key to `.env`.</Alert></div>
}

function AccessDenied({ error }: { error: string }) {
  return (
    <div className="mx-auto max-w-md py-10">
      <div className="space-y-4 rounded-2xl bg-surface-card p-6 text-center ring-1 ring-slate-700">
        <h1 className="text-xl font-bold text-white">Admin access denied</h1>
        <p className="text-sm text-slate-400">{error || 'This account is not an authorized administrator.'}</p>
        <button onClick={() => supabase.auth.signOut()} className="rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-900">Sign out</button>
      </div>
    </div>
  )
}

function imageKey(kind: UploadKind): 'logoUrl' | 'loadingBannerUrl' | 'backgroundImageUrl' | 'cardEmblemUrl' {
  if (kind === 'logo') return 'logoUrl'
  if (kind === 'loading') return 'loadingBannerUrl'
  if (kind === 'background') return 'backgroundImageUrl'
  return 'cardEmblemUrl'
}

function imageLabel(kind: UploadKind): string {
  if (kind === 'logo') return 'Site logo'
  if (kind === 'loading') return 'Loading image'
  if (kind === 'background') return 'Background image'
  return 'Result card emblem'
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

function hourLabel(hour: number): string {
  if (hour === 12) return '12 PM'
  if (hour > 12) return `${hour - 12} PM`
  return `${hour} AM`
}
