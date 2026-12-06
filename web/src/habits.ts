// Habits are rules on the nights the band already measured: each night is a hit, a miss, or no data.
// Nothing is typed in by hand, so progress always matches Sensor Bio's own numbers.
import type { Card, Night, Person, Row } from './model'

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
const pooledVar = (a: number[], b: number[]) => ((a.length - 1) * variance(a) + (b.length - 1) * variance(b)) / (a.length + b.length - 2)
export function nightsNeeded(a: number[], b: number[]): number | null {
  const gap = mean(a) - mean(b)
  if (Math.abs(gap) < 1e-9) return null
  const pooled = pooledVar(a, b)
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

// the backend's METRICS (experiments.py): every sleep measure a card compares, with its label and unit
const SLEEP: Record<string, [string, string]> = {
  sleep_score: ['sleep score', 'pts'], deep_sleep_minutes: ['deep sleep', 'min'], rem_sleep_minutes: ['REM sleep', 'min'],
  sleep_latency_minutes: ['time to fall asleep', 'min'], sleep_resting_heart_rate_bpm: ['resting heart rate in sleep', 'bpm'],
  sleep_avg_hrv_rmssd_ms: ['HRV in sleep', 'ms'], daily_recovery_score: ['recovery score', 'pts'],
}
// the card measures plus what only habits use: the night's extras from the export, and the day after the night
const LABELS: Record<string, [string, string]> = {
  ...SLEEP, total_sleep_minutes: ['total sleep', 'min'], sleep_efficiency_pct: ['sleep efficiency', '%'],
  awake_minutes: ['awake after falling asleep', 'min'], next_day_steps: ['steps the next day', 'steps'],
}
// which finding a habit tests: bedtime habits go with the late/early-bedtime card, and so on
export const CARD_FOR: Partial<Record<Measure, string>> = { bedtime: 'bedtime', steps: 'active', workout: 'workout' }

// What each kind of habit is compared on, chosen from published studies before looking at anyone's nights, so a
// habit can't go fishing. A sleep-measure habit looks at the morning and day after, not at the sleep it's made of.
export type Kind = 'bedtime' | 'active' | 'workout' | 'sleep'
export const kindOf = (m: Measure): Kind => (m === 'bedtime' ? 'bedtime' : m === 'steps' ? 'active' : m === 'workout' ? 'workout' : 'sleep')
export const TRACKS: Record<Kind, string[]> = {
  bedtime: ['rem_sleep_minutes', 'total_sleep_minutes', 'sleep_latency_minutes', 'sleep_resting_heart_rate_bpm', 'sleep_score'],
  active: ['deep_sleep_minutes', 'awake_minutes', 'sleep_efficiency_pct', 'sleep_latency_minutes', 'sleep_resting_heart_rate_bpm'],
  workout: ['sleep_resting_heart_rate_bpm', 'sleep_avg_hrv_rmssd_ms', 'daily_recovery_score', 'sleep_latency_minutes', 'deep_sleep_minutes'],
  sleep: ['daily_recovery_score', 'next_day_steps'],
}
export const WHY: Record<Kind, string> = {
  bedtime: 'Tracks total sleep, REM, time to fall asleep, resting heart rate and sleep score. REM comes mostly late in the night, so a later bedtime with the same wake-up can cut it short.',
  active: "Tracks deep sleep, time awake after falling asleep, sleep efficiency, time to fall asleep and resting heart rate, the measures studies of activity and sleep look at. Day-to-day links in those studies are small and mixed. Blood oxygen isn't in the band's data, so it isn't here.",
  workout: "Tracks resting heart rate and HRV in sleep, the next morning's recovery, time to fall asleep and deep sleep, the measures studies of exercise and that night's sleep look at. It can't tell a late workout from an early one.",
  sleep: "Tracks the next morning's recovery and the next day's steps, not the sleep this habit is made of. Studies disagree on how sleep and the next day's activity go together; here more steps count as better.",
}
const tracks = (h: Habit): string[] => TRACKS[kindOf(h.measure)].filter((m) => m !== h.measure)

// a night's value for a tracked measure: the next day's steps come from the night after, when the band has it
function metricValue(n: Night, metric: string, stepsOn: Map<string, number | null>): number | undefined {
  if (metric !== 'next_day_steps') return n.values[metric]
  const next = new Date(`${n.day}T12:00:00Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  return stepsOn.get(next.toISOString().slice(0, 10)) ?? undefined
}
// one measure on kept nights (a) against missed nights (b), in the same shape as a card's row
function compare(nights: Night[], h: Habit, metric: string, alpha: number): Row | null {
  const [label, unit] = LABELS[metric] ?? [metric, '']
  const stepsOn = new Map(nights.map((n) => [n.day, n.steps]))
  const a: number[] = [], b: number[] = [], aLive: boolean[] = [], bLive: boolean[] = []
  for (const n of nights) {
    const k = hit(n, h), s = metricValue(n, metric, stepsOn)
    if (k === null || s === undefined) continue
    ;(k ? a : b).push(s)
    ;(k ? aLive : bLive).push(n.live)
  }
  if (a.length < 2 || b.length < 2) return null
  const p = permutationP(a, b)
  return {
    metric, label, unit, a_mean: mean(a), b_mean: mean(b), gap: mean(a) - mean(b), n_a: a.length, n_b: b.length,
    a_values: a, b_values: b, a_live: aLive, b_live: bLive, p, needed: nightsNeeded(a, b), q: p, verdict: verdictFor(p, a, b, alpha),
  }
}
// the habit's own measures on nights it was kept against nights it wasn't, lead measure first. The lead is the one the
// matching finding led with when that's among the habit's measures (the backend picked it across every measure with
// FDR control), else the first on the habit's list. It is never re-picked here.
export function effect(nights: Night[], h: Habit, cards: Card[]): Row[] {
  const list = tracks(h), key = CARD_FOR[h.measure], card = key ? cards.find((c) => c.key === key)?.rows[0] : undefined
  const fromCard = card !== undefined && list.includes(card.metric), leadMetric = fromCard ? card.metric : list[0]
  if (leadMetric === undefined) return []
  // Bonferroni over every test on the person's cards keeps a habit from calling "likely real" what its card doesn't.
  // Otherwise the first measure was named in advance (one test), and the rest share 0.05.
  const tests = cards.reduce((n, c) => n + c.rows.length, 0)
  const leadAlpha = fromCard ? 0.05 / Math.max(1, tests) : 0.05, restAlpha = fromCard ? leadAlpha : 0.05 / Math.max(1, list.length - 1)
  // a lead without enough nights (live nights lack some measures) drops out on its own; the rest still show
  const lead = compare(nights, h, leadMetric, leadAlpha)
  const rest = list.filter((m) => m !== leadMetric).flatMap((m) => compare(nights, h, m, restAlpha) ?? [])
  return [...(lead ? [lead] : []), ...rest.sort((x, y) => x.p - y.p)]
}

// which way is "better" follows how the band scores sleep: more sleep, REM and deep sleep, higher HRV, efficiency and
// scores, falling asleep sooner, less time awake and a lower resting heart rate in sleep; more steps the next day
const HIGHER_BETTER = new Set(['sleep_score', 'deep_sleep_minutes', 'rem_sleep_minutes', 'sleep_avg_hrv_rmssd_ms', 'daily_recovery_score', 'total_sleep_minutes', 'sleep_efficiency_pct', 'next_day_steps'])
// how far apart kept and missed nights are, in units of how much a night usually swings (Cohen's d);
// size says how noticeable a gap is, and the row's verdict says how sure Lab Rat is that it's real
export type Indicator = { row: Row; size: number; better: boolean; strength: 'big' | 'some' | 'little' }
export function indicators(rows: Row[]): Indicator[] {
  return rows
    .map((row) => {
      const sd = Math.sqrt(pooledVar(row.a_values, row.b_values))
      const size = sd < 1e-9 ? (Math.abs(row.gap) < 1e-9 ? 0 : Infinity) : Math.abs(row.gap) / sd
      // a gap that rounds to zero at one decimal isn't noticeable, however steady the nights are
      const strength: Indicator['strength'] = Math.abs(row.gap) < 0.05 ? 'little' : size >= 0.8 ? 'big' : size >= 0.5 ? 'some' : 'little'
      return { row, size, better: row.gap > 0 === HIGHER_BETTER.has(row.metric), strength }
    })
    .sort((x, y) => y.size - x.size)
}

// the habit's own record: how often, the longest run, how far off the missed nights were, early vs late
export type HabitRecord = { hits: number; known: number; best: number; missBy: string | null; halves: { hits: number; known: number }[] | null }
export function record(nights: Night[], h: Habit): HabitRecord {
  const marks = nights.flatMap((n) => { const k = hit(n, h); return k === null ? [] : [{ k, v: value(n, h.measure) ?? 0 }] })
  let best = 0, run = 0
  for (const x of marks) { run = x.k ? run + 1 : 0; best = Math.max(best, run) }
  const missed = marks.filter((x) => !x.k).map((x) => x.v), rule = MEASURES[h.measure].rule
  let missBy: string | null = null
  if (missed.length && rule !== 'done') {
    const off = mean(missed.map((v) => Math.abs(v - h.target)))
    if (rule === 'before') missBy = `on missed nights you went to bed ${Math.round(off * 60)} min after ${clock(h.target)}, on average`
    else if (h.measure === 'steps') missBy = `missed days fell ${Math.round(off).toLocaleString('en-US')} steps short, on average`
    else missBy = `missed nights were ${Math.round(off)} ${MEASURES[h.measure].unit} ${rule === 'atLeast' ? 'under' : 'over'} the target, on average`
  }
  const count = (xs: typeof marks) => ({ hits: xs.filter((x) => x.k).length, known: xs.length })
  const mid = Math.floor(marks.length / 2)
  return { ...count(marks), best, missBy, halves: marks.length >= 4 ? [count(marks.slice(0, mid)), count(marks.slice(mid))] : null }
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

// the nights in the `days` calendar days ending on the latest night (the band can skip nights, so this can be fewer than `days`)
export function pastDays(nights: Night[], days: number): Night[] {
  const last = nights.at(-1)
  if (!last) return []
  const end = Date.parse(last.day)
  return nights.filter((n) => end - Date.parse(n.day) < days * 864e5)
}

// one measure across some nights: its average, lowest and highest, over the nights that have it
export function spread(nights: Night[], m: Measure): { avg: number; lo: number; hi: number; n: number } | null {
  const vs = nights.map((x) => value(x, m)).filter((v): v is number => v !== null)
  if (vs.length === 0) return null
  return { avg: vs.reduce((a, b) => a + b, 0) / vs.length, lo: Math.min(...vs), hi: Math.max(...vs), n: vs.length }
}
