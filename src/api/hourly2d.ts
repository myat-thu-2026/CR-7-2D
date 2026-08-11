import { requireSupabaseConfig, supabase } from '../lib/supabase'
import type { Hourly2DResult } from '../types/live2d'
import { isScheduleHour } from '../constants/hourly2d'

function rowToHourly(row: Record<string, unknown>): Hourly2DResult {
  return {
    id: String(row.id),
    date: String(row.date),
    hour: Number(row.hour),
    number: String(row.number),
    setIndex: Number(row.set_index),
    value: Number(row.value),
    capturedAt: String(row.captured_at),
    previewTensOnly: row.preview_tens_only === undefined ? undefined : Boolean(row.preview_tens_only),
    excludedPreviewOnes:
      row.excluded_preview_ones === undefined || row.excluded_preview_ones === null
        ? undefined
        : Number(row.excluded_preview_ones),
  }
}

export async function fetchPublicHourly2D(date: string): Promise<Hourly2DResult[]> {
  requireSupabaseConfig()
  const { data, error } = await supabase.rpc('get_public_hourly_results', { p_date: date })
  if (error) {
    if (error.code === 'PGRST202' || error.message.includes('get_public_hourly_results')) {
      throw new Error('Run the latest supabase/schema.sql to enable hourly preview locking.')
    }
    throw new Error(error.message)
  }
  return (data ?? []).map((row: Record<string, unknown>) => rowToHourly(row))
}

export async function fetchHourly2D(date: string): Promise<Hourly2DResult[]> {
  requireSupabaseConfig()
  const { data, error } = await supabase
    .from('hourly_results')
    .select('*')
    .eq('date', date)
    .order('hour', { ascending: true })
  if (error) {
    if (error.code === 'PGRST205') {
      throw new Error('Run the latest supabase/schema.sql to enable hourly snapshots.')
    }
    throw new Error(error.message)
  }
  return (data ?? []).map((row) => rowToHourly(row))
}

export async function fetchHourlyArchive(limit = 5_000): Promise<Hourly2DResult[]> {
  requireSupabaseConfig()
  const { data, error } = await supabase
    .from('hourly_results')
    .select('*')
    .order('date', { ascending: false })
    .order('hour', { ascending: true })
    .limit(limit)
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => rowToHourly(row))
}

export async function saveHourlySchedule(
  date: string,
  numbers: Record<number, string>,
): Promise<Hourly2DResult[]> {
  requireSupabaseConfig()
  const entries = Object.entries(numbers)
    .map(([hour, number]) => ({ hour: Number(hour), number: number.trim() }))
    .filter((entry) => entry.number)

  const invalid = entries.find((entry) => !isScheduleHour(entry.hour) || !/^\d{2}$/.test(entry.number))
  if (invalid) throw new Error('Winning numbers must use a scheduled slot and contain exactly two digits.')

  const existing = await fetchHourly2D(date)
  const savedHours = new Set(entries.map((entry) => entry.hour))
  const deleteIds = existing.filter((result) => !savedHours.has(result.hour)).map((result) => result.id)

  if (entries.length) {
    const { error } = await supabase.from('hourly_results').upsert(
      entries.map((entry) => ({
        date,
        hour: entry.hour,
        number: entry.number,
        set_index: 0,
        value: 0,
        captured_at: new Date().toISOString(),
      })),
      { onConflict: 'date,hour' },
    )
    if (error) throw new Error(error.message)
  }

  if (deleteIds.length) {
    const { error } = await supabase.from('hourly_results').delete().in('id', deleteIds)
    if (error) throw new Error(error.message)
  }

  return fetchHourly2D(date)
}
