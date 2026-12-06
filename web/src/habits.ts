// Habits are rules on the nights the band already measured: each night is a hit, a miss, or no data.
// Nothing is typed in by hand, so progress always matches Sensor Bio's own numbers.
import type { Card, Night, Person } from './model'

export type Measure =
  | 'bedtime' | 'steps' | 'workout' | 'sleep_score' | 'rem_sleep_minutes' | 'deep_sleep_minutes'
  | 'sleep_avg_hrv_rmssd_ms' | 'sleep_resting_heart_rate_bpm' | 'daily_recovery_score'
export type Habit = { id: string; name: string; measure: Measure; target: number }

type MeasureInfo = { label: string; rule: 'before' | 'atLeast' | 'atMost' | 'done'; unit: string; fallback: number }
export const MEASURES: Record<Measure, MeasureInfo> = {
  bedtime: { label: 'In bed by', rule: 'before', unit: '', fallback: 12.5 },
  steps: { label: 'Steps', rule: 'atLeast', unit: 'steps', fallback: 8000 },
  workout: { label: 'Workout that day', rule: 'done', unit: '', fallback: 1 },
  sleep_score: { label: 'Sleep score', rule: 'atLeast', unit: 'pts', fallback: 80 },
  rem_sleep_minutes: { label: 'REM sleep', rule: 'atLeast', unit: 'min', fallback: 90 },
  deep_sleep_minutes: { label: 'Deep sleep', rule: 'atLeast', unit: 'min', fallback: 90 },
  sleep_avg_hrv_rmssd_ms: { label: 'HRV in sleep', rule: 'atLeast', unit: 'ms', fallback: 50 },
  sleep_resting_heart_rate_bpm: { label: 'Resting heart rate', rule: 'atMost', unit: 'bpm', fallback: 60 },
  daily_recovery_score: { label: 'Recovery', rule: 'atLeast', unit: 'pts', fallback: 70 },
}

// bedtime is stored as hours after noon, so 23:30 and 00:30 compare the right way round
export const clock = (afterNoon: number): string => {
  const mins = Math.round(((afterNoon + 12) % 24) * 60) % 1440
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
}
export const fromClock = (hhmm: string): number => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  return ((h + m / 60 - 12) % 24 + 24) % 24
}

// the night's value for a measure, or null when the band has nothing for it
export function value(n: Night, m: Measure): number | null {
  if (m === 'bedtime') return n.onset_h
  if (m === 'steps') return n.steps
  if (m === 'workout') return n.workout === null ? null : n.workout ? 1 : 0
  return n.values[m] ?? null
}

export function hit(n: Night, h: Habit): boolean | null {
  const v = value(n, h.measure)
  if (v === null) return null
  const rule = MEASURES[h.measure].rule
  return rule === 'before' ? v <= h.target : rule === 'atMost' ? v <= h.target : rule === 'done' ? v === 1 : v >= h.target
}

export function targetText(h: Habit): string {
  const m = MEASURES[h.measure]
  if (m.rule === 'before') return `in bed by ${clock(h.target)}`
  if (m.rule === 'done') return 'a workout that day'
  const bound = m.rule === 'atLeast' ? 'at least' : 'at most'
  if (h.measure === 'steps') return `${bound} ${h.target.toLocaleString('en-US')} steps`
  return `${m.label.toLowerCase()} ${bound} ${h.target} ${m.unit}`
}

export const nightName = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

export function formatValue(m: Measure, v: number | null): string {
  if (v === null) return 'no data'
  if (m === 'bedtime') return clock(v)
  if (m === 'workout') return v === 1 ? 'yes' : 'no'
  if (m === 'steps') return Math.round(v).toLocaleString('en-US')
  return `${Math.round(v)} ${MEASURES[m].unit}`
}

export type Progress = { hits: number; known: number; week: { hits: number; known: number }; streak: number }
export function progress(nights: Night[], h: Habit): Progress {
  const marks = nights.map((n) => hit(n, h))
  const count = (ms: (boolean | null)[]) => ({ hits: ms.filter((x) => x === true).length, known: ms.filter((x) => x !== null).length })
  let streak = 0
  for (let i = marks.length - 1; i >= 0; i--) {
    const x = marks[i]
    if (x === null) continue // a night with no data doesn't break a streak
    if (!x) break
    streak++
  }
  return { ...count(marks), week: count(marks.slice(-7)), streak }
}

// --- the honest part: does keeping the habit go with better sleep? Same test as the backend's cards.
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
function* combos(n: number, k: number, start = 0, acc: number[] = []): Generator<number[]> {
  if (acc.length === k) { yield acc; return }
  for (let i = start; i <= n - (k - acc.length); i++) yield* combos(n, k, i + 1, [...acc, i])
}
const choose = (n: number, k: number) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return c }
// the same as the backend's stats.permutation_p: every split up to 100,000 of them, else 20,000 seeded shuffles
export function permutationP(a: number[], b: number[]): number {
  const pooled = [...a, ...b], k = a.length, observed = Math.abs(mean(a) - mean(b)) - 1e-9
  if (choose(pooled.length, k) <= 100_000) {
    let hits = 0, total = 0
    for (const idx of combos(pooled.length, k)) {
      const chosen = new Set(idx), ga = idx.map((i) => pooled[i] ?? 0), gb = pooled.filter((_, i) => !chosen.has(i))
      hits += Math.abs(mean(ga) - mean(gb)) >= observed ? 1 : 0
      total++
    }
    return hits / total
  }
  let seed = 1, hits = 0
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 } // reproducible, not security
  const rounds = 20_000, xs = [...pooled]
  for (let r = 0; r < rounds; r++) {
    for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)), t = xs[i] ?? 0; xs[i] = xs[j] ?? 0; xs[j] = t }
    hits += Math.abs(mean(xs.slice(0, k)) - mean(xs.slice(k))) >= observed ? 1 : 0
  }
  return (hits + 1) / (rounds + 1)
}
const variance = (xs: number[]) => { const m = mean(xs); return xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1) }
export function nightsNeeded(a: number[], b: number[]): number | null {
  const gap = mean(a) - mean(b)
  if (Math.abs(gap) < 1e-9) return null
  const pooled = ((a.length - 1) * variance(a) + (b.length - 1) * variance(b)) / (a.length + b.length - 2)
  if (pooled < 1e-9) return 2
  return Math.max(2, Math.ceil((2 * (1.959964 + 0.841621) ** 2 * pooled) / gap ** 2))
}
// the same rules as the backend's stats.verdict; alpha is lowered when the measure was picked from several
export function verdictFor(p: number, a: number[], b: number[], alpha = 0.05): string {
  const fewest = Math.min(a.length, b.length), needed = nightsNeeded(a, b)
  if (p < alpha && fewest >= 3) return 'likely real'
  if (needed === null) return 'no sign of a difference yet'
  if (needed > 60) return 'too noisy to tell yet'
  const target = Math.max(needed, 3), more = Math.max(0, target - a.length) + Math.max(0, target - b.length)
  if (more === 0 || more > 60) return 'too noisy to tell yet'
  return `need ${more} more night${more > 1 ? 's' : ''}`
}

export type Effect = { metric: string; label: string; unit: string; hitMean: number; missMean: number; nHit: number; nMiss: number; p: number; verdict: string } | null
// which finding a habit tests: bedtime habits go with the late/early-bedtime card, and so on
export const CARD_FOR: Partial<Record<Measure, string>> = { bedtime: 'bedtime', steps: 'active', workout: 'workout' }
// a sleep measure on nights the habit was kept against nights it wasn't. The measure is the one the matching
// finding led with (picked by the backend across all measures with FDR control), else sleep score; it is never
// re-picked here, so a habit can't go fishing. Only habits that aren't sleep itself get this.
export function effect(nights: Night[], h: Habit, cards: Card[]): Effect {
  const key = CARD_FOR[h.measure]
  if (key === undefined) return null
  const row = cards.find((c) => c.key === key)?.rows[0]
  const metric = row?.metric ?? 'sleep_score', label = row?.label ?? 'sleep score', unit = row?.unit ?? 'pts'
  const a: number[] = [], b: number[] = []
  for (const n of nights) {
    const k = hit(n, h), s = n.values[metric]
    if (k === null || s === undefined) continue
    ;(k ? a : b).push(s)
  }
  if (a.length < 2 || b.length < 2) return null
  // the lead measure was picked from every test on this person's cards, the same family the backend corrects
  // for with BH; Bonferroni over that family keeps a habit from calling "likely real" what its card doesn't
  const tests = cards.reduce((n, c) => n + c.rows.length, 0)
  const p = permutationP(a, b), alpha = 0.05 / (row ? Math.max(1, tests) : 1)
  return { metric, label, unit, hitMean: mean(a), missMean: mean(b), nHit: a.length, nMiss: b.length, p, verdict: verdictFor(p, a, b, alpha) }
}

// --- suggestions from the experiments Lab Rat already found in this person's data
const median = (xs: number[]) => { const s = [...xs].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] ?? 0 : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2 }
let seq = 0
export const newId = (): string => `h${Date.now().toString(36)}${(seq++).toString(36)}`
// the habit that would test a finding, in this person's own numbers (median bedtime, median steps)
export function habitFor(p: Person, key: string): Habit | null {
  const onsets = p.timeline.map((n) => n.onset_h), steps = p.timeline.flatMap((n) => (n.steps === null ? [] : [n.steps]))
  if (key === 'bedtime' && onsets.length) return { id: newId(), name: 'Earlier bedtime', measure: 'bedtime', target: Math.round(median(onsets) * 4) / 4 }
  if (key === 'active' && steps.length) return { id: newId(), name: 'Active day', measure: 'steps', target: Math.round(median(steps) / 500) * 500 }
  if (key === 'workout') return { id: newId(), name: 'Work out', measure: 'workout', target: 1 }
  return null
}
export function suggested(p: Person): Habit[] {
  const out = ['bedtime', 'active', 'workout'].filter((k) => p.cards.some((c: Card) => c.key === k)).flatMap((k) => habitFor(p, k) ?? [])
  return [...out, { id: newId(), name: 'Good night', measure: 'sleep_score', target: 80 }]
}

// --- saved in this browser, per person (no accounts for the demo)
const KEY = (label: string) => `labrat.habits.${label}`
export function load(p: Person): Habit[] {
  try {
    const raw = localStorage.getItem(KEY(p.label))
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.filter(isHabit)
    }
  } catch (e: unknown) {
    console.warn('saved habits unreadable, starting from suggestions', e)
  }
  return suggested(p)
}
export function save(label: string, habits: Habit[]): void { localStorage.setItem(KEY(label), JSON.stringify(habits)) }
function isHabit(x: unknown): x is Habit {
  if (typeof x !== 'object' || x === null) return false
  const h = x as Record<string, unknown>
  return typeof h['id'] === 'string' && typeof h['name'] === 'string' && typeof h['target'] === 'number' && Number.isFinite(h['target']) && typeof h['measure'] === 'string' && Object.hasOwn(MEASURES, h['measure'])
}
