// The landing page's numbers: run with `node --test tests/*.test.ts` (Node strips the types).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bedtimes, facts } from '../src/landing.ts'
import type { Card, Night, Person, Results } from '../src/model.ts'

const night = (day: string, onset_h: number): Night => ({ day, onset_h, values: {}, steps: null, workout: null, live: false })
const card = (verdict: string) => ({ verdict }) as Card
const person = (label: string, nights: number, cards: Card[]): Person => ({ label, nights, cards, timeline: Array.from({ length: nights }, (_, i) => night(`d${i}`, 12)) })

test('facts counts people, the longest run of nights and every verdict', () => {
  const r: Results = { room: [], people: [person('P01', 3, [card('need 1 more night'), card('too noisy to tell yet')]), person('P02', 7, [card('likely real'), card('need 4 more nights')])] }
  assert.deepEqual(facts(r), { people: 2, maxNights: 7, experiments: 4, real: 1, need: 2, noisy: 1 })
  assert.equal(facts({ room: [], people: [] }).maxNights, 0)
})

test('bedtimes marks nights after the median as late, the way the experiment splits them', () => {
  // P04's real bedtimes, in hours after noon: the late ones are Nov 27, Dec 1 and Dec 2
  const p04 = [night('2026-11-27', 14.15), night('2026-11-28', 13.6), night('2026-11-29', 13.1), night('2026-11-30', 13.08), night('2026-12-01', 15.07), night('2026-12-02', 15.57), night('2026-12-03', 11.3)]
  assert.deepEqual(bedtimes(p04).filter((n) => n.late).map((n) => n.day), ['2026-11-27', '2026-12-01', '2026-12-02'])
  assert.deepEqual(bedtimes([night('a', 12), night('b', 14)]).map((n) => n.late), [false, true]) // an even count splits at the midpoint
  assert.deepEqual(bedtimes([]), [])
})
