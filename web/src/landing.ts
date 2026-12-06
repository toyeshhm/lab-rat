import type { Night, Results } from './model'

// the export at a glance, counted from the same results the dashboard shows, so a live sync keeps it true
export function facts(r: Results): { people: number; maxNights: number; experiments: number; real: number; need: number; noisy: number } {
  const cards = r.people.flatMap((p) => p.cards), count = (start: string) => cards.filter((c) => c.verdict.startsWith(start)).length
  return {
    people: r.people.length,
    maxNights: Math.max(0, ...r.people.map((p) => p.timeline.length)),
    experiments: cards.length,
    real: count('likely real'),
    need: count('need'),
    noisy: count('too noisy'),
  }
}

// one person's nights for the hero's date ruler: late means a bedtime after their own median, as the late-bedtime experiment splits them
export function bedtimes(nights: Night[]): { day: string; late: boolean }[] {
  const on = nights.map((n) => n.onset_h).sort((a, b) => a - b), m = on.length
  if (m === 0) return []
  const mid = m % 2 ? (on[(m - 1) / 2] ?? 0) : ((on[m / 2 - 1] ?? 0) + (on[m / 2] ?? 0)) / 2
  return nights.map((n) => ({ day: n.day, late: n.onset_h > mid }))
}
