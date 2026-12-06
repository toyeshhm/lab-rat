// The landing page's numbers: run with `node --test tests/*.test.ts` (Node strips the types).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bedtimes } from '../src/landing.ts'
import type { Night } from '../src/model.ts'

const night = (day: string, onset_h: number): Night => ({ day, onset_h, values: {}, steps: null, workout: null, live: false })

test('bedtimes marks nights after the median as late, the way the experiment splits them', () => {
  // P04's real bedtimes, in hours after noon: the late ones are Nov 27, Dec 1 and Dec 2
  const p04 = [night('2026-11-27', 14.15), night('2026-11-28', 13.6), night('2026-11-29', 13.1), night('2026-11-30', 13.08), night('2026-12-01', 15.07), night('2026-12-02', 15.57), night('2026-12-03', 11.3)]
  assert.deepEqual(bedtimes(p04).filter((n) => n.late).map((n) => n.day), ['2026-11-27', '2026-12-01', '2026-12-02'])
  assert.deepEqual(bedtimes([night('a', 12), night('b', 14)]).map((n) => n.late), [false, true]) // an even count splits at the midpoint
  assert.deepEqual(bedtimes([]), [])
})
