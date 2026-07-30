export const SCHEDULE_HOURS = [9, 11, 13, 15, 17, 19] as const

export function isScheduleHour(hour: number): boolean {
  return SCHEDULE_HOURS.some((scheduledHour) => scheduledHour === hour)
}
