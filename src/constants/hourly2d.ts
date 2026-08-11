export const SCHEDULE_HOURS = [10, 12, 14, 16, 18, 20] as const
export const SCHEDULE_MINUTE = 30
/** Minutes before release when the preview tens digit locks and only ones keep rolling. */
export const FINAL_PREVIEW_LOCK_MINUTES = 5
/** Minutes after a slot announces when the hero keeps celebrating the won number. */
export const WINNER_CELEBRATE_MINUTES = 10

export interface MyanmarClock {
  date: string
  hour: number
  minute: number
}

export function isScheduleHour(hour: number): boolean {
  return SCHEDULE_HOURS.some((scheduledHour) => scheduledHour === hour)
}

export function myanmarNow(from: Date = new Date()): MyanmarClock {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yangon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(from)
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return {
    date: `${value('year')}-${value('month')}-${value('day')}`,
    hour: Number(value('hour')),
    minute: Number(value('minute')),
  }
}

export function isScheduleSlotReleased(slotHour: number, now: MyanmarClock, date = now.date): boolean {
  if (date < now.date) return true
  if (date > now.date) return false
  if (now.hour > slotHour) return true
  if (now.hour < slotHour) return false
  return now.minute >= SCHEDULE_MINUTE
}

export function findNextPreviewHour(now: MyanmarClock, results: Array<{ hour: number }>): number | undefined {
  const passedWithoutResult = SCHEDULE_HOURS.find(
    (hour) => isScheduleSlotReleased(hour, now) && !results.some((result) => result.hour === hour),
  )
  if (passedWithoutResult !== undefined) return passedWithoutResult
  return SCHEDULE_HOURS.find((hour) => !isScheduleSlotReleased(hour, now))
}

/** True in the final window before a slot releases (e.g. 10:25–10:29 for a 10:30 draw). */
export function isInFinalPreviewWindow(slotHour: number, now: MyanmarClock): boolean {
  if (isScheduleSlotReleased(slotHour, now)) return false
  const lockStartMinute = SCHEDULE_MINUTE - FINAL_PREVIEW_LOCK_MINUTES
  if (lockStartMinute >= 0) {
    return now.hour === slotHour && now.minute >= lockStartMinute && now.minute < SCHEDULE_MINUTE
  }
  // Fallback if lock crosses the previous hour (not used with SCHEDULE_MINUTE = 30).
  const prevHour = slotHour === 0 ? 23 : slotHour - 1
  return (
    (now.hour === prevHour && now.minute >= 60 + lockStartMinute) ||
    (now.hour === slotHour && now.minute < SCHEDULE_MINUTE)
  )
}

/** True for WINNER_CELEBRATE_MINUTES after a slot announces (e.g. 10:30–10:39 for a 10:30 draw). */
export function isInWinnerCelebrateWindow(slotHour: number, now: MyanmarClock, date = now.date): boolean {
  if (date !== now.date) return false
  if (!isScheduleSlotReleased(slotHour, now, date)) return false

  const celebrateEndMinute = SCHEDULE_MINUTE + WINNER_CELEBRATE_MINUTES
  if (celebrateEndMinute < 60) {
    return now.hour === slotHour && now.minute >= SCHEDULE_MINUTE && now.minute < celebrateEndMinute
  }

  const endHour = slotHour + Math.floor(celebrateEndMinute / 60)
  const endMinute = celebrateEndMinute % 60
  if (now.hour === slotHour && now.minute >= SCHEDULE_MINUTE) return true
  if (now.hour > slotHour && now.hour < endHour) return true
  if (now.hour === endHour && now.minute < endMinute) return true
  return false
}

export function msUntilNextScheduleRelease(from: Date = new Date()): number {
  const now = myanmarNow(from)

  for (const hour of SCHEDULE_HOURS) {
    if (!isScheduleSlotReleased(hour, now)) {
      return Math.max(250, yangonTimestamp(now.date, hour, SCHEDULE_MINUTE) - from.getTime())
    }
  }

  const nextDate = addDaysMMT(now.date, 1)
  return Math.max(250, yangonTimestamp(nextDate, SCHEDULE_HOURS[0], SCHEDULE_MINUTE) - from.getTime())
}

/** Drop unreleased winners so preview UI never sees admin-entered numbers early. */
export function filterReleasedHourlyResults<T extends { hour: number; date: string }>(
  results: T[],
  now: MyanmarClock = myanmarNow(),
): T[] {
  return results.filter((result) => isScheduleSlotReleased(result.hour, now, result.date))
}

const PREVIEW_TICK_MS = 15_000

function previewSeed(date: string, hour: number, place: 'tens' | 'ones'): number {
  let seed = 0
  for (const character of `${date}:${hour}:preview-${place}`) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 0x45d9f3b)
  }
  return seed >>> 0
}

/** Pseudo-random preview digit when no admin number is stored yet. */
export function previewDigit(date: string, hour: number, tick: number, place: 'tens' | 'ones'): number {
  const seed = previewSeed(date, hour, place)
  const mixed = ((tick * 37 + seed) % 100 + 100) % 100
  return place === 'tens' ? Math.floor(mixed / 10) : mixed % 10
}

const PREVIEW_ONES_POOL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const

/** Roll the ones digit, never returning the stored winner's ones digit during preview lock. */
export function previewOnesDigit(
  date: string,
  hour: number,
  tick: number,
  excludedOnes?: number,
): number {
  const digit = previewDigit(date, hour, tick, 'ones')
  if (excludedOnes === undefined || excludedOnes < 0 || excludedOnes > 9 || digit !== excludedOnes) {
    return digit
  }

  const pool = PREVIEW_ONES_POOL.filter((value) => value !== excludedOnes)
  const seed = previewSeed(date, hour, 'ones')
  const index = ((tick * 37 + seed) % pool.length + pool.length) % pool.length
  return pool[index] ?? 0
}

export function lockBoundaryPreviewTick(date: string, hour: number): number {
  const lockMinute = SCHEDULE_MINUTE - FINAL_PREVIEW_LOCK_MINUTES
  const ms = yangonTimestamp(date, hour, Math.max(0, lockMinute))
  return Math.floor(ms / PREVIEW_TICK_MS)
}

/** Build the hero preview number; lock tens to the stored winner's first digit when available. */
export function buildPreviewNumber(
  date: string,
  hour: number,
  tick: number,
  lockFirstDigit: boolean,
  lockedTensDigit?: number,
  excludedOnes?: number,
): string {
  const tens =
    lockFirstDigit && lockedTensDigit !== undefined
      ? lockedTensDigit
      : lockFirstDigit
        ? previewDigit(date, hour, lockBoundaryPreviewTick(date, hour), 'tens')
        : previewDigit(date, hour, tick, 'tens')
  const ones =
    lockFirstDigit && lockedTensDigit !== undefined
      ? previewOnesDigit(date, hour, tick, excludedOnes)
      : previewDigit(date, hour, tick, 'ones')
  return `${tens}${ones}`
}

/** Ms until the next preview-lock (e.g. 8:25) or release (e.g. 8:30) boundary. */
export function msUntilNextScheduleBoundary(from: Date = new Date()): number {
  const now = myanmarNow(from)
  const nowMs = from.getTime()

  for (const hour of SCHEDULE_HOURS) {
    if (!isScheduleSlotReleased(hour, now)) {
      const lockMinute = SCHEDULE_MINUTE - FINAL_PREVIEW_LOCK_MINUTES
      const lockMs = yangonTimestamp(now.date, hour, lockMinute)
      const releaseMs = yangonTimestamp(now.date, hour, SCHEDULE_MINUTE)
      if (nowMs < lockMs) return Math.max(250, lockMs - nowMs)
      if (nowMs < releaseMs) return Math.max(250, releaseMs - nowMs)
      break
    }
  }

  const nextDate = addDaysMMT(now.date, 1)
  const lockMinute = SCHEDULE_MINUTE - FINAL_PREVIEW_LOCK_MINUTES
  return Math.max(250, yangonTimestamp(nextDate, SCHEDULE_HOURS[0], lockMinute) - nowMs)
}

function yangonTimestamp(date: string, hour: number, minute: number): number {
  return new Date(
    `${date}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+06:30`,
  ).getTime()
}

function addDaysMMT(date: string, days: number): string {
  const base = new Date(`${date}T12:00:00+06:30`)
  base.setUTCDate(base.getUTCDate() + days)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yangon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(base)
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${value('year')}-${value('month')}-${value('day')}`
}
