export const SCHEDULE_HOURS = [10, 12, 14, 16, 18, 20] as const
export const SCHEDULE_MINUTE = 30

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
