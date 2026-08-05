import type { SiteSettings, UploadKind } from '../types/api'
import { requireSupabaseConfig, supabase } from '../lib/supabase'

const DEFAULT_SETTINGS: SiteSettings = {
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

export function mediaUrl(path: string): string {
  return path
}

function throwIfError(error: { code?: string; message: string } | null): void {
  if (!error) return
  if (error.code === 'PGRST205' || error.message.includes('schema cache')) {
    throw new Error('Supabase database is not initialized. Run supabase/schema.sql in the Supabase SQL Editor, then reload the app.')
  }
  throw new Error(error.message)
}

export async function fetchSettings(): Promise<SiteSettings> {
  requireSupabaseConfig()
  const { data, error } = await supabase
    .from('kv_store')
    .select('value')
    .eq('key', 'settings')
    .maybeSingle()
  throwIfError(error)
  return { ...DEFAULT_SETTINGS, ...(data?.value as Partial<SiteSettings> | undefined) }
}

export async function saveSettings(settings: SiteSettings): Promise<SiteSettings> {
  requireSupabaseConfig()
  const { error } = await supabase
    .from('kv_store')
    .upsert({ key: 'settings', value: settings, updated_at: new Date().toISOString() })
  throwIfError(error)
  return settings
}

export async function uploadImage(kind: UploadKind, file: File): Promise<string> {
  requireSupabaseConfig()
  const extension = file.name.split('.').pop()?.toLowerCase() || 'bin'
  const path = `${kind}/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage.from('assets').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  })
  throwIfError(error)
  return supabase.storage.from('assets').getPublicUrl(path).data.publicUrl
}

export async function uploadPwaIcon(file: Blob, size: 192 | 512): Promise<string> {
  requireSupabaseConfig()
  const path = `pwa/${crypto.randomUUID()}-${size}.png`
  const { error } = await supabase.storage.from('assets').upload(path, file, {
    cacheControl: '31536000',
    contentType: 'image/png',
    upsert: false,
  })
  throwIfError(error)
  return supabase.storage.from('assets').getPublicUrl(path).data.publicUrl
}
