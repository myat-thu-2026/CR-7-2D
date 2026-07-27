import type { DrawSlot } from '../types/lottery'
import type { Live2DData, LiveDraw } from '../types/live2d'

const LIVE_URL = 'https://api.thaistock2d.com/live'

interface ApiRow {
  time?: string
  open_time?: string
  set?: string
  value?: string
  twod?: string
  stock_date?: string
}

interface ApiHistoryDay {
  date?: string
  child?: ApiRow[]
}

export interface Live2DHistoryDay {
  date: string
  draws: LiveDraw[]
}

interface ApiResponse {
  server_time?: string
  live?: {
    set?: string
    value?: string
    time?: string
    twod?: string
    date?: string
  }
  result?: ApiRow[]
}

const API_TO_APP_SLOT: Record<string, DrawSlot> = {
  '11:00:00': '09:30',
  '12:01:00': '12:01',
  '15:00:00': '14:00',
  '16:30:00': '16:30',
}

const DRAW_SLOTS: DrawSlot[] = ['09:30', '12:01', '14:00', '16:30']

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

function normalizeRows(rows: ApiRow[], live: ApiResponse['live']): LiveDraw[] {
  const bySlot = new Map<DrawSlot, ApiRow>()
  for (const row of rows) {
    const slot = API_TO_APP_SLOT[String(row.open_time ?? row.time ?? '')]
    if (slot) bySlot.set(slot, row)
  }

  const firstPending = DRAW_SLOTS.findIndex((slot) => !parse2D(bySlot.get(slot)?.twod))
  const liveNumber = parse2D(live?.twod)
  const liveSet = parseNumber(live?.set)
  const liveValue = parseNumber(live?.value)

  return DRAW_SLOTS.map((slot, index) => {
    const row = bySlot.get(slot)
    const finalNumber = parse2D(row?.twod)
    if (finalNumber) {
      return {
        slot,
        number: finalNumber,
        set: parseNumber(row?.set),
        value: parseNumber(row?.value),
        state: 'final',
      }
    }
    if (index === firstPending && liveNumber && liveSet !== null && liveValue !== null) {
      return { slot, number: liveNumber, set: liveSet, value: liveValue, state: 'live' }
    }
    return { slot, number: null, set: null, value: null, state: 'waiting' }
  })
}

export async function fetchLive2D(signal?: AbortSignal): Promise<Live2DData> {
  const timeout = AbortSignal.timeout(10_000)
  const combinedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  const response = await fetch(LIVE_URL, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: combinedSignal,
  })
  if (!response.ok) throw new Error(`Live 2D API returned ${response.status}`)

  const payload = await response.json() as ApiResponse
  const rows = Array.isArray(payload.result) ? payload.result : []
  const draws = normalizeRows(rows, payload.live)
  const active = draws.find((draw) => draw.state === 'live')
  const latestFinal = [...draws].reverse().find((draw) => draw.state === 'final')
  const current = active ?? latestFinal
  const setIndex = parseNumber(payload.live?.set)
  const value = parseNumber(payload.live?.value)

  if (setIndex === null || value === null) {
    throw new Error('Live 2D API returned incomplete market data')
  }

  return {
    date: payload.live?.date ?? rows[0]?.stock_date ?? new Date().toISOString().slice(0, 10),
    updatedAt: payload.live?.time ?? payload.server_time ?? '',
    currentNumber: current?.number ?? parse2D(payload.live?.twod),
    setIndex,
    value,
    isLive: Boolean(active),
    draws,
  }
}

export async function fetch2DHistory(date?: string, signal?: AbortSignal): Promise<Live2DHistoryDay[]> {
  const timeout = AbortSignal.timeout(10_000)
  const combinedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  const url = new URL('https://api.thaistock2d.com/2d_result')
  if (date) url.searchParams.set('date', date)

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: combinedSignal,
  })
  if (!response.ok) throw new Error(`2D history API returned ${response.status}`)

  const payload = await response.json() as ApiHistoryDay[]
  if (!Array.isArray(payload)) throw new Error('2D history API returned an invalid response')

  return payload.flatMap((day) => {
    if (!day.date || !Array.isArray(day.child)) return []
    return [{ date: day.date, draws: normalizeRows(day.child, undefined) }]
  })
}
