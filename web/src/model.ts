// Shapes written by src/labrat/experiments.py (build_results), served at GET /api/results,
// and the small rules the screens share for reading them.
export type Row = {
  metric: string
  label: string
  unit: string
  a_mean: number
  b_mean: number
  gap: number
  n_a: number
  n_b: number
  a_values: number[]
  b_values: number[]
  a_live: boolean[]
  b_live: boolean[]
  p: number
  needed: number | null
  q: number
  verdict: string
}
export type Card = { key: string; a_label: string; b_label: string; headline: string; verdict: string; rows: Row[] }
// one night as the band measured it; the day is the evening it started
export type Night = {
  day: string; onset_h: number; values: Partial<Record<string, number>>; steps: number | null; workout: boolean | null; live: boolean
}
export type Person = { label: string; nights: number; cards: Card[]; timeline: Night[] }
export type RoomRow = {
  key: string; a_label: string; metric: string; label: string; unit: string; headline: string; gap: number; people: number; same_direction: number; verdict: string
}
export type Results = { people: Person[]; room: RoomRow[] }
// GET /api/live/refresh/{label}: the same cards, re-judged with nights pulled live from Sensor Bio.
export type Refresh = { label: string; fetched: string[]; new_nights: number; nights: number; cards: Card[]; timeline: Night[] }

export const MINUS = '−'

// how close a verdict is to "likely real": the card nearest it leads the screen
export function nearness(verdict: string): number {
  if (verdict === 'likely real') return 0
  const need = /^need (\d+) more/.exec(verdict)
  if (need?.[1] !== undefined) return Number(need[1])
  return verdict.startsWith('too noisy') ? 1000 : 2000
}

export function lead(card: Card): Row | undefined {
  return card.rows[0] // rows come sorted by q
}

export function ordered(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => nearness(a.verdict) - nearness(b.verdict) || (lead(a)?.q ?? 1) - (lead(b)?.q ?? 1))
}

// "need 1 more night" -> "1 more night"
export const shortVerdict = (v: string): string => v.replace(/^need /, '')

export const signed = (gap: number): string => {
  const g = Math.round(gap)
  return (g < 0 ? MINUS : '+') + String(Math.abs(g))
}

// the unit and a one-word measure, set under the big number
const SHORT: Record<string, string> = {
  sleep_score: 'pts sleep', deep_sleep_minutes: 'min deep', rem_sleep_minutes: 'min REM',
  sleep_latency_minutes: 'min to sleep', sleep_resting_heart_rate_bpm: 'bpm resting', sleep_avg_hrv_rmssd_ms: 'ms HRV',
  daily_recovery_score: 'pts recovery',
}
export const unitLabel = (row: Row): string => SHORT[row.metric] ?? `${row.unit} ${row.label}`

// "Late bedtimes" -> "late": the word under each pile of nights
export const sideWord = (label: string): string => (label.split(' ')[0] ?? label).toLowerCase()

export const fmt = (v: number, d = 1): string => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d)

// "About 2 more late nights and 1 more early night": what each side lacks before Lab Rat can tell
export function moreNights(row: Row, a: string, b: string): string | null {
  if (row.needed == null) return null
  const target = Math.max(row.needed, 3)
  const more = (n: number, word: string) => (target > n ? [`${target - n} more ${word} night${target - n === 1 ? '' : 's'}`] : [])
  const parts = [...more(row.n_a, a), ...more(row.n_b, b)]
  return parts.length ? `About ${parts.join(' and ')}` : null
}
