import { createClient } from 'npm:@supabase/supabase-js@2'

const LIVE_URL = 'https://api.thaistock2d.com/live'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function parseNumber(value: unknown): number | null {
  const text = String(value ?? '').replace(/,/g, '').trim()
  if (!text || text === '--') return null
  const parsed = Number(text)
  return Number.isFinite(parsed) ? parsed : null
}

function parse2D(value: unknown): string | null {
  const text = String(value ?? '').trim()
  return /^\d{1,2}$/.test(text) ? text.padStart(2, '0') : null
}

function getMyanmarDateAndHour(): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yangon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return {
    date: `${value('year')}-${value('month')}-${value('day')}`,
    hour: Number(value('hour')),
  }
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const captureSecret = Deno.env.get('HOURLY_CAPTURE_SECRET')
  if (!captureSecret) return json({ error: 'HOURLY_CAPTURE_SECRET is not configured' }, 500)
  if (request.headers.get('x-cron-secret') !== captureSecret) {
    return json({ error: 'Unauthorized' }, 401)
  }

  const { date, hour } = getMyanmarDateAndHour()
  if (hour < 9 || hour > 21) {
    return json({ skipped: true, reason: 'Outside 9 AM–9 PM Myanmar capture window', date, hour })
  }

  const liveResponse = await fetch(LIVE_URL, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  })
  if (!liveResponse.ok) return json({ error: `Live API returned ${liveResponse.status}` }, 502)

  const payload = await liveResponse.json() as {
    live?: { date?: string; twod?: string; set?: string; value?: string }
  }
  const number = parse2D(payload.live?.twod)
  const setIndex = parseNumber(payload.live?.set)
  const value = parseNumber(payload.live?.value)

  if (payload.live?.date !== date || !number || setIndex === null || value === null) {
    return json({ skipped: true, reason: 'Live API has no current-day number', date, hour })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) return json({ error: 'Supabase function secrets are unavailable' }, 500)

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error } = await supabase.from('hourly_results').upsert({
    date,
    hour,
    number,
    set_index: setIndex,
    value,
    captured_at: new Date().toISOString(),
  }, { onConflict: 'date,hour' })

  if (error) return json({ error: error.message }, 500)
  return json({ captured: true, date, hour, number, setIndex, value })
})
