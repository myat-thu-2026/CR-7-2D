import type { LivePayload, SiteSettings, CalendarStats, UploadKind } from '../types/api'
import type { Holiday, Result2D, Result3D } from '../types/lottery'
import { requireSupabaseConfig, supabase } from '../lib/supabase'

const DEFAULT_SETTINGS: SiteSettings = {
  appName: 'MM 2D3D Live',
  appSubtitle: 'Myanmar Lottery Results',
  primaryColor: '#fbbf24',
  backgroundColor: '#0f172a',
  cardColor: '#1e293b',
  accentColor: '#fbbf24',
  announcement: '',
  logoUrl: '',
  loadingBannerUrl: '',
  backgroundImageUrl: '',
  backgroundOverlay: 65,
  contactPhone: '',
  contactEmail: '',
  contactTelegram: '',
  contactFacebook: '',
  contactViber: '',
}

export function mediaUrl(path: string): string {
  return path
}

function rowTo2D(row: Record<string, unknown>): Result2D {
  return {
    id: String(row.id),
    date: String(row.date),
    session: row.session as Result2D['session'],
    slot: row.slot as Result2D['slot'],
    number: String(row.number),
    set: Number(row.set_val),
    value: Number(row.value_val),
    setIndex: Number(row.set_index),
  }
}

function rowTo3D(row: Record<string, unknown>): Result3D {
  return {
    id: String(row.id),
    date: String(row.date),
    number: String(row.number),
    drawDay: Number(row.draw_day),
  }
}

function throwIfError(error: { code?: string; message: string } | null): void {
  if (!error) return
  if (error.code === 'PGRST205' || error.message.includes('schema cache')) {
    throw new Error('Supabase database is not initialized. Run supabase/schema.sql in the Supabase SQL Editor, then reload the app.')
  }
  throw new Error(error.message)
}

export async function fetch2DResults(limit = 50): Promise<Result2D[]> {
  requireSupabaseConfig()
  const { data, error } = await supabase
    .from('results_2d')
    .select('*')
    .order('date', { ascending: false })
    .order('slot', { ascending: false })
    .limit(limit)
  throwIfError(error)
  return (data ?? []).map((row) => rowTo2D(row))
}

export async function fetch2DByDate(date: string): Promise<Result2D[]> {
  requireSupabaseConfig()
  const { data, error } = await supabase
    .from('results_2d')
    .select('*')
    .eq('date', date)
    .order('slot', { ascending: true })
  throwIfError(error)
  return (data ?? []).map((row) => rowTo2D(row))
}

export async function fetch3DResults(limit = 50): Promise<Result3D[]> {
  requireSupabaseConfig()
  const { data, error } = await supabase
    .from('results_3d')
    .select('*')
    .order('date', { ascending: false })
    .limit(limit)
  throwIfError(error)
  return (data ?? []).map((row) => rowTo3D(row))
}

export async function fetchCalendarDates(): Promise<string[]> {
  const results = await fetch2DResults(1_000)
  return [...new Set(results.map((result) => result.date))]
}

export async function fetchCalendarStats(): Promise<CalendarStats> {
  const results = await fetch2DResults(1_000)
  const dates = [...new Set(results.map((result) => result.date))]
  return {
    totalDraws: results.length,
    totalDays: dates.length,
    latestDate: dates[0] ?? null,
  }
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

export async function fetchHolidays(): Promise<Holiday[]> {
  requireSupabaseConfig()
  const { data, error } = await supabase
    .from('holidays')
    .select('date, name, name_mm')
    .order('date', { ascending: true })
  throwIfError(error)
  return (data ?? []).map((row) => ({
    date: row.date,
    name: row.name,
    nameMm: row.name_mm,
  }))
}

export async function fetchLive(): Promise<LivePayload> {
  const [results2D, results3D, settings] = await Promise.all([
    fetch2DResults(2),
    fetch3DResults(1),
    fetchSettings(),
  ])
  const latest = results2D[0] ?? null
  return {
    setIndex: {
      value: latest?.setIndex ?? 0,
      change: 0,
      changePercent: 0,
      updatedAt: new Date().toISOString(),
    },
    latest2D: latest,
    previous2D: results2D[1] ?? null,
    latest3D: results3D[0] ?? null,
    liveStatus: {
      isLive: false,
      session: null,
      nextSlot: null,
      nextDrawAt: null,
      message: 'Latest result',
      messageMm: 'နောက်ဆုံးရလဒ်',
    },
    settings,
    updatedAt: new Date().toISOString(),
  }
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
