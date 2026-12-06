// The habit detail's numbers: run with `node --test tests/` (Node strips the types).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effect, indicators, pastDays, record, spread } from '../src/habits.ts'
import type { Habit } from '../src/habits.ts'
import { moreNights } from '../src/model.ts'
import type { Card, Night, Row } from '../src/model.ts'

const night = (day: string, steps: number | null, rem?: number, live = false): Night => ({
  day, onset_h: 12, values: rem === undefined ? {} : { rem_sleep_minutes: rem }, steps, workout: false, live,
})
// a night with any measures, for the habit-mapping tests
const with_ = (day: string, steps: number | null, values: Record<string, number>): Night => ({ day, onset_h: 12, values, steps, workout: false, live: false })
const steps: Habit = { id: 'h1', name: 'Active day', measure: 'steps', target: 8000 }

test('record counts kept nights, the longest run, the shortfall and both halves', () => {
  const nights = [night('d1', 9000), night('d2', 9500), night('d3', 7000), night('d4', null), night('d5', 8500), night('d6', 6000)]
  const r = record(nights, steps)
  assert.equal(r.hits, 3)
  assert.equal(r.known, 5) // the night with no steps is neither kept nor missed
  assert.equal(r.best, 2)
  assert.equal(r.missBy, 'missed days fell 1,500 steps short, on average')
  assert.deepEqual(r.halves, [{ hits: 2, known: 2 }, { hits: 1, known: 3 }])
})

test('record has no halves under four nights and no shortfall for a workout habit', () => {
  const r = record([night('d1', 9000), night('d2', 7000)], { id: 'h2', name: 'Work out', measure: 'workout', target: 1 })
  assert.equal(r.halves, null)
  assert.equal(r.missBy, null) // every night here has workout: false, so all are missed, but a workout has no distance
})

test('effect leads with the finding card measure and keeps each night on its side', () => {
  const card: Card = { key: 'active', a_label: 'Active days', b_label: 'Quiet days', headline: '', verdict: '', rows: [{ metric: 'deep_sleep_minutes' } as Row] }
  const deep = (day: string, steps: number, v: number, live = false) => ({ ...with_(day, steps, { deep_sleep_minutes: v }), live })
  const nights = [deep('d1', 9000, 100), deep('d2', 9100, 110), deep('d3', 9200, 120, true), deep('d4', 5000, 60), deep('d5', 5100, 70), deep('d6', 5200, 80)]
  const rows = effect(nights, steps, [card])
  assert.equal(rows.length, 1) // no other measure on the active-day list has two nights on each side
  const lead = rows[0]
  assert.ok(lead)
  assert.equal(lead.metric, 'deep_sleep_minutes')
  assert.equal(lead.label, 'deep sleep')
  assert.deepEqual([lead.n_a, lead.n_b, lead.a_mean, lead.b_mean], [3, 3, 110, 70])
  assert.deepEqual(lead.a_live, [false, false, true])
  assert.notEqual(lead.verdict, 'likely real') // 3 against 3 can't get under the corrected threshold
})

test('each kind of habit compares only its own measures', () => {
  const all = { rem_sleep_minutes: 100, sleep_avg_hrv_rmssd_ms: 50, deep_sleep_minutes: 80, total_sleep_minutes: 420, awake_minutes: 20 }
  const nights = [9000, 9100, 9200, 5000, 5100, 5200].map((s, i) => with_(`d${i}`, s, { ...all, rem_sleep_minutes: 90 + i, deep_sleep_minutes: 70 + i, awake_minutes: 10 + i }))
  assert.deepEqual(effect(nights, steps, []).map((r) => r.metric).sort(), ['awake_minutes', 'deep_sleep_minutes']) // no REM, no HRV for an active day
  const bed: Habit = { id: 'b', name: 'Bed', measure: 'bedtime', target: 13 }
  const early = nights.map((n, i) => ({ ...n, onset_h: i < 3 ? 12 : 14 }))
  assert.deepEqual(effect(early, bed, []).map((r) => r.metric).sort(), ['rem_sleep_minutes', 'total_sleep_minutes']) // no HRV, no deep sleep
})

test('a lead measure with too few nights drops out without hiding the rest', () => {
  // live-style nights: REM but no deep sleep, so an active day's first measure has nothing to compare
  const nights = [9000, 9100, 9200, 5000, 5100, 5200].map((s, i) => with_(`d${i}`, s, { awake_minutes: 10 + i, sleep_latency_minutes: 5 + i }))
  assert.deepEqual(effect(nights, steps, []).map((r) => r.metric).sort(), ['awake_minutes', 'sleep_latency_minutes'])
})

test('a sleep habit looks at the morning after and the next day\'s steps, never at itself', () => {
  const good: Habit = { id: 'g', name: 'Good night', measure: 'sleep_score', target: 80 }
  const days = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28']
  const scores = [90, 85, 60, 88, 55, 70], stepsThatDay = [4000, 9000, 9500, 3000, 9800, 3500]
  const nights = days.map((d, i) => with_(d, stepsThatDay[i] ?? null, { sleep_score: scores[i] ?? 0, daily_recovery_score: 50 + i }))
  const rows = effect(nights, good, [])
  assert.equal(rows[0]?.metric, 'daily_recovery_score') // named first, in advance
  const next = rows.find((r) => r.metric === 'next_day_steps')
  assert.ok(next)
  // kept nights 23, 24, 26 are followed by 9000, 9500, 9800 steps; missed 25 and 27 by 3000 and 3500; 28 has no next day
  assert.deepEqual([next.a_values, next.b_values], [[9000, 9500, 9800], [3000, 3500]])
  assert.ok(!rows.some((r) => r.metric === 'sleep_score'))
  const rec: Habit = { id: 'r', name: 'Recovered', measure: 'daily_recovery_score', target: 52 }
  assert.ok(!effect(nights, rec, []).some((r) => r.metric === 'daily_recovery_score'))
})

test('moreNights names what each side lacks, and nothing when both have enough', () => {
  const row = { needed: 5, n_a: 3, n_b: 4 } as Row
  assert.equal(moreNights(row, 'kept', 'missed'), 'About 2 more kept nights and 1 more missed night')
  assert.equal(moreNights({ needed: 2, n_a: 3, n_b: 3 } as Row, 'kept', 'missed'), null)
})

test('indicators put the clearest gap first and read better or worse the way the band scores sleep', () => {
  const row = (metric: string, a: number[], b: number[]) => {
    const m = (xs: number[]) => xs.reduce((x, y) => x + y, 0) / xs.length
    return { metric, label: metric, unit: '', a_values: a, b_values: b, gap: m(a) - m(b) } as Row
  }
  const inds = indicators([
    row('deep_sleep_minutes', [100, 110, 120], [101, 111, 119]), // barely apart
    row('rem_sleep_minutes', [130, 135, 131], [70, 80, 84]), // far apart, more REM on kept nights
    row('sleep_latency_minutes', [9, 10, 11], [4, 5, 6]), // longer to fall asleep on kept nights
  ])
  assert.deepEqual(inds.map((i) => i.row.metric), ['rem_sleep_minutes', 'sleep_latency_minutes', 'deep_sleep_minutes'])
  assert.deepEqual(inds.map((i) => i.better), [true, false, false])
  assert.deepEqual(inds.map((i) => i.strength), ['big', 'big', 'little'])
})

test('a gap that rounds to zero is little even when the nights barely swing', () => {
  const [ind] = indicators([{ metric: 'sleep_latency_minutes', label: '', unit: 'min', a_values: [1, 1.02], b_values: [1, 1], gap: 0.01 } as Row])
  assert.equal(ind?.strength, 'little')
})

test('pastDays counts calendar days back from the latest night, so skipped nights shrink the window', () => {
  const nights = [night('2026-11-20', 1), night('2026-11-27', 2), night('2026-11-30', 3), night('2026-12-03', 4)]
  assert.deepEqual(pastDays(nights, 7).map((n) => n.day), ['2026-11-27', '2026-11-30', '2026-12-03'])
  assert.deepEqual(pastDays(nights, 1).map((n) => n.day), ['2026-12-03'])
  assert.equal(pastDays(nights, 30).length, 4)
  assert.deepEqual(pastDays([], 7), [])
})

test('spread averages only the nights that have the measure', () => {
  assert.deepEqual(spread([night('d1', 6000), night('d2', null), night('d3', 9000)], 'steps'), { avg: 7500, lo: 6000, hi: 9000, n: 2 })
  assert.equal(spread([night('d1', null)], 'steps'), null)
})
