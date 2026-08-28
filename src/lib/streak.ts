import { isoDate } from './utils'

/** A day only counts towards the streak from this much practice onwards. */
export const STREAK_MINUTES = 5

export interface DayMinutes {
  date: string
  minutes: number
}

/**
 * Consecutive days of at least `STREAK_MINUTES` practice, counting back from
 * today. A day that has not happened yet must not break the streak, so if today
 * has no qualifying session the count starts at yesterday — the streak only
 * ends once a full day has been missed.
 */
export function computeStreak(days: DayMinutes[], minMinutes = STREAK_MINUTES): number {
  const qualifying = new Set(days.filter((d) => d.minutes >= minMinutes).map((d) => d.date))
  if (qualifying.size === 0) return 0

  const cursor = new Date()
  if (!qualifying.has(isoDate(cursor))) cursor.setDate(cursor.getDate() - 1)

  let streak = 0
  while (qualifying.has(isoDate(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

/** Minutes practised today, for the "still missing" hint. */
export function minutesToday(days: DayMinutes[]): number {
  const today = isoDate(new Date())
  return days.find((d) => d.date === today)?.minutes ?? 0
}
