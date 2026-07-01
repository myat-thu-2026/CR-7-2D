import type { DrawSession, DrawSlot, SetIndexData } from './types.js'

const THAISTOCK2D_LIVE_URL = 'https://api.thaistock2d.com/live'
const THAISTOCK2D_RESULTS_URL = 'https://api.thaistock2d.com/2d_result'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

export type Importable2D = {
  date: string
  session: DrawSession
  slot: DrawSlot
  number: string
  set: number
  value: number
  setIndex: number
}

interface ThaiStock2DEntry {
  time?: string
  open_time?: string
  set?: string
  value?: string
  twod?: string
  stock_date?: string
  stock_datetime?: string
}

interface ThaiStock2DDay {
  date?: string
  child?: ThaiStock2DEntry[]
}

interface ThaiStock2DLiveResponse {
  server_time?: string
  live?: {
    set?: string
    value?: string
    time?: string
    twod?: string
    date?: string
  }
  result?: ThaiStock2DEntry[]
}

export interface ThaiStock2DDailyLive {
  setIndex: SetIndexData
  live2D: Importable2D | null
  finalResults: Importable2D[]
}

function parseSetIndex(raw: unknown): number | null {
  const n = Number(String(raw ?? '').replace(/,/g, '').trim())
  return Number.isFinite(n) && n > 0 ? n : null
}

function parseValue(raw: unknown): number {
  const n = Number(String(raw ?? '').replace(/,/g, '').trim())
  if (!Number.isFinite(n)) return 0
  return Math.round((n - Math.trunc(n)) * 100)
}

function parseTwod(raw: unknown): string | null {
  const twod = String(raw ?? '').trim()
  if (!/^\d{1,2}$/.test(twod)) return null
  return twod.padStart(2, '0')
}

function toDrawSlot(time: string): DrawSlot | null {
  if (time === '11:00:00') return '09:30'
  if (time === '12:01:00') return '12:01'
  if (time === '15:00:00') return '14:00'
  if (time === '16:30:00') return '16:30'
  return null
}

function toSession(slot: DrawSlot): DrawSession {
  return slot === '09:30' || slot === '12:01' ? 'morning' : 'evening'
}

function toImportable2D(date: string, item: ThaiStock2DEntry): Importable2D | null {
  const slot = toDrawSlot(String(item.open_time ?? item.time ?? ''))
  const setIndex = parseSetIndex(item.set)
  const twod = parseTwod(item.twod)
  if (!slot || setIndex == null || !twod) return null

  return {
    date,
    session: toSession(slot),
    slot,
    number: twod,
    set: Math.trunc(setIndex),
    value: parseValue(item.value),
    setIndex,
  }
}

function getLiveSlot(rows: ThaiStock2DEntry[]): DrawSlot | null {
  const pending = rows.find((row) => !parseTwod(row.twod))
  if (pending?.open_time) return toDrawSlot(pending.open_time)
  return null
}

export async function fetchThaiStock2DDailyLive(): Promise<ThaiStock2DDailyLive> {
  const res = await fetch(THAISTOCK2D_LIVE_URL, {
    headers: { Accept: 'application/json', 'User-Agent': UA },
    signal: AbortSignal.timeout(12_000),
  })
  if (!res.ok) throw new Error(`ThaiStock2D /live error: ${res.status}`)

  const payload = (await res.json()) as ThaiStock2DLiveResponse
  const rows = Array.isArray(payload.result) ? payload.result : []
  const date = payload.live?.date ?? payload.server_time?.slice(0, 10) ?? new Date().toISOString().slice(0, 10)
  const finalResults = rows
    .map((row) => toImportable2D(row.stock_date ?? date, row))
    .filter((row): row is Importable2D => Boolean(row))

  const liveSetIndex = parseSetIndex(payload.live?.set)
  if (liveSetIndex == null) throw new Error('ThaiStock2D /live missing live.set')

  const previousSet = [...finalResults].reverse().find((row) => row.setIndex > 0)?.setIndex ?? liveSetIndex
  const change = liveSetIndex - previousSet
  const prior = liveSetIndex - change
  const setIndex: SetIndexData = {
    value: liveSetIndex,
    change,
    changePercent: prior !== 0 ? Math.round((change / prior) * 10000) / 100 : 0,
    updatedAt: payload.live?.time ?? payload.server_time ?? new Date().toISOString(),
  }

  const liveSlot = getLiveSlot(rows)
  const liveTwod = parseTwod(payload.live?.twod)
  const live2D = liveSlot && liveTwod
    ? {
        date,
        session: toSession(liveSlot),
        slot: liveSlot,
        number: liveTwod,
        set: Math.trunc(liveSetIndex),
        value: parseValue(payload.live?.value),
        setIndex: liveSetIndex,
      }
    : null

  return { setIndex, live2D, finalResults }
}

export async function fetchRecent2DForBootstrap(limitDays = 10): Promise<Importable2D[]> {
  const res = await fetch(THAISTOCK2D_RESULTS_URL, {
    headers: { Accept: 'application/json', 'User-Agent': UA },
    signal: AbortSignal.timeout(12_000),
  })
  if (!res.ok) throw new Error(`ThaiStock2D /2d_result error: ${res.status}`)

  const payload = (await res.json()) as ThaiStock2DDay[]
  const days = Array.isArray(payload) ? payload.slice(0, limitDays) : []
  const rows: Importable2D[] = []

  for (const day of days) {
    if (!day?.date || !Array.isArray(day.child)) continue
    for (const item of day.child) {
      const row = toImportable2D(day.date, item)
      if (row) rows.push(row)
    }
  }

  return rows
}
