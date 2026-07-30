export const SCHEDULE_HOURS = [10, 12, 14, 16, 18, 20] as const

export function isScheduleHour(hour: number): boolean {
  return SCHEDULE_HOURS.some((scheduledHour) => scheduledHour === hour)
}
