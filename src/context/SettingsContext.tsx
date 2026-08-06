import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { fetchSettings } from '../api/client'
import { supabase } from '../lib/supabase'
import { syncPwaManifest } from '../lib/pwa'
import type { SiteSettings } from '../types/api'

const DEFAULT: SiteSettings = {
  appName: 'Buffalo 2D',
  appSubtitle: 'Myanmar 2D Winning Numbers',
  primaryColor: '#fbbf24',
  backgroundColor: '#050505',
  cardColor: '#1e293b',
  accentColor: '#fbbf24',
  announcement: '',
  logoUrl: '',
  pwaIcon192Url: '',
  pwaIcon512Url: '',
  loadingBannerUrl: '',
  backgroundImageUrl: '/buffalo-bg.png',
  backgroundOverlay: 28,
  cardEmblemUrl: '/buffalo-emblem.png',
  contactPhone: '',
  contactEmail: '',
  contactTelegram: '',
  contactFacebook: '',
  contactViber: '',
}

interface SettingsContextValue {
  settings: SiteSettings
  ready: boolean
  refreshSettings: () => Promise<void>
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT,
  ready: false,
  refreshSettings: async () => {},
})

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT)
  const [ready, setReady] = useState(false)

  const refreshSettings = useCallback(async () => {
    try {
      const s = await fetchSettings()
      setSettings(s)
    } catch {
      /* keep defaults */
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    refreshSettings()
  }, [refreshSettings])

  useEffect(() => {
    const channel = supabase
      .channel('public-site-settings')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'kv_store', filter: 'key=eq.settings' },
        (payload) => {
          const value = (payload.new as { value?: Partial<SiteSettings> }).value
          if (value) setSettings((current) => ({ ...current, ...value }))
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--color-brand-gold', settings.accentColor)
    root.style.setProperty('--color-surface', settings.backgroundColor)
    root.style.setProperty('--color-surface-card', settings.cardColor)
    root.style.setProperty('--color-primary', settings.primaryColor)
  }, [settings])

  useEffect(() => {
    if (!ready || !settings.appName) return

    document.title = settings.appName
    const description = settings.appSubtitle || `${settings.appName} winning numbers`
    const imageUrl = settings.pwaIcon512Url || settings.logoUrl

    setMetaTag('name', 'description', description)
    setMetaTag('property', 'og:title', settings.appName)
    setMetaTag('property', 'og:description', description)
    setMetaTag('property', 'og:site_name', settings.appName)
    setMetaTag('property', 'og:url', `${window.location.origin}/`)
    if (imageUrl) {
      setMetaTag('property', 'og:image', imageUrl)
      setMetaTag('name', 'twitter:image', imageUrl)
    }
    setMetaTag('name', 'twitter:title', settings.appName)
    setMetaTag('name', 'twitter:description', description)

    void syncPwaManifest(settings)
  }, [settings, ready])

  return (
    <SettingsContext.Provider value={{ settings, ready, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings(): SiteSettings {
  return useContext(SettingsContext).settings
}

export function useSettingsContext(): SettingsContextValue {
  return useContext(SettingsContext)
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  const selector = `meta[${attr}="${key}"]`
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attr, key)
    document.head.appendChild(element)
  }
  element.content = content
}
