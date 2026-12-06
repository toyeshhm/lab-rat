import type { Night } from './model'

// one person's nights for the hero's date ruler: late means a bedtime after their own median, as the late-bedtime experiment splits them
export function bedtimes(nights: Night[]): { day: string; late: boolean }[] {
  const on = nights.map((n) => n.onset_h).sort((a, b) => a - b), m = on.length
  if (m === 0) return []
  const mid = m % 2 ? (on[(m - 1) / 2] ?? 0) : ((on[m / 2 - 1] ?? 0) + (on[m / 2] ?? 0)) / 2
  return nights.map((n) => ({ day: n.day, late: n.onset_h > mid }))
}
