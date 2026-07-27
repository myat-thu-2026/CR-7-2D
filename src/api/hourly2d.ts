import { requireSupabaseConfig, supabase } from '../lib/supabase'
import type { Hourly2DResult } from '../types/live2d'

function rowToHourly(row: Record<string, unknown>): Hourly2DResult {
  return {
    id: String(row.id),
    date: String(row.date),
    hour: Number(row.hour),
    number: String(row.number),
    setIndex: Number(row.set_index),
    value: Number(row.value),
    capturedAt: String(row.captured_at),
  }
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
