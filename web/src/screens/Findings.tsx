import { CARD_FOR, habitFor } from '../habits'
import type { Habit } from '../habits'
import { moreNights, ordered, sideWord, signed } from '../model'
import type { Card, Person, Row, RoomRow } from '../model'

// what a verdict means, in a sentence a first-time visitor can read; "need" names the nights each side lacks
function explain(c: Card, a: string, b: string): string {
  const row = c.rows[0], need = row && c.verdict.startsWith('need') ? moreNights(row, a, b) : null
  if (c.key === 'break' && c.verdict !== 'likely real') return "The break is over, so this one can't collect more nights. Read it as a hint, not an answer."
  if (c.verdict === 'likely real') return 'Unlikely to be chance: it held up in a test that shuffles your nights.'
  if (need) return `${need} and Lab Rat can tell whether it's real.`
  if (c.verdict.startsWith('too noisy')) return 'Your nights swing too much to tell with this many. Keep wearing the band.'
  return 'No difference so far.'
}

// every measure the comparison tested, folded away: the two averages and each one's verdict
export function MeasuresTable({ rows, a, b }: { rows: Row[]; a: string; b: string }) {
  return (
    <details>
      <summary>All {rows.length} measures</summary>
      <table className="row-table">
        <thead><tr><th scope="col">Measure</th><th scope="col">{a}</th><th scope="col">{b}</th><th scope="col">Verdict</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.metric}><th scope="row">{r.label}</th><td>{Math.round(r.a_mean)} {r.unit}</td><td>{Math.round(r.b_mean)} {r.unit}</td><td>{r.verdict}</td></tr>)}</tbody>
      </table>
    </details>
  )
}

// each night as a dot on one shared scale: the top row is the finding's side, the bottom row the rest
export function Strip({ row, a, b }: { row: Row; a: string; b: string }) {
  const W = 380, H = 84, L = 104, R = 12, all = [...row.a_values, ...row.b_values]
  let lo = Math.min(...all), hi = Math.max(...all)
  if (hi - lo < 1e-9) { lo -= 1; hi += 1 }
  const x = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R)
  // nights that land on the same spot step up and down so none hides another
  const stack = (vals: number[], i: number) => { const d = vals.slice(0, i).filter((u) => Math.abs(x(u) - x(vals[i] ?? 0)) < 7).length; return d ? (d % 2 ? -1 : 1) * Math.min(Math.ceil(d / 2), 2) * 6 : 0 } // at most 12 px, so no dot leaves the strip
  const side = (vals: number[], live: boolean[], y: number, avg: number, word: string) => (
    <g>
      <text x={0} y={y + 5} className="tick">{word}</text>
      <line x1={L} x2={W - R} y1={y} y2={y} className="grid" />
      {vals.map((v, i) => <circle key={i} cx={x(v)} cy={y + stack(vals, i)} r="7" className={live[i] ? 'pt live' : 'pt'}><title>{`${word} night: ${Math.round(v)} ${row.unit}${live[i] ? ' (pulled live)' : ''}`}</title></circle>)}
      <line x1={x(avg)} x2={x(avg)} y1={y - 14} y2={y + 14} className="avg" />
    </g>
  )
  return (
    <svg className="strip" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${row.label}: ${a} nights averaged ${Math.round(row.a_mean)} ${row.unit}, ${b} nights ${Math.round(row.b_mean)} ${row.unit}`}>
      {side(row.a_values, row.a_live, 22, row.a_mean, a)}
      {side(row.b_values, row.b_live, 62, row.b_mean, b)}
    </svg>
  )
}

// the room row for the same experiment, on the same measure when the room tested it
function roomLine(card: Card, room: RoomRow[]): string | null {
  const lead = card.rows[0], rows = room.filter((r) => r.key === card.key)
  const r = rows.find((x) => x.metric === lead?.metric) // only the same measure, never a stand-in
  if (!r) return null
  const gap = Math.abs(r.gap) < 0.5 ? `no change in ${r.label}` : `${signed(r.gap)} ${r.unit} ${r.label}`
  return `Across ${r.people} people: ${gap} on ${sideWord(r.a_label)} nights, ${r.same_direction} of ${r.people} moved the same way. ${r.verdict[0]?.toUpperCase()}${r.verdict.slice(1)}.`
}

// Experiments Lab Rat already found in this person's nights, closest to an answer first.
export function Findings({ person, room, habits, onTrack }: { person: Person; room: RoomRow[]; habits: Habit[]; onTrack: (h: Habit) => void }) {
  const cards = ordered(person.cards)
  if (cards.length === 0) return <p className="empty">Not enough nights on both sides of any experiment yet.</p>
  return (
    <ul className="findings">
      {cards.map((c) => {
        const row = c.rows[0], a = sideWord(c.a_label), b = sideWord(c.b_label)
        const tracked = habits.some((h) => CARD_FOR[h.measure] === c.key), next = tracked ? null : habitFor(person, c.key), room1 = roomLine(c, room)
        return (
          <li key={c.key} className="finding">
            <h3>{c.headline}</h3>
            {row && <p className="fine">{c.a_label} ({row.n_a} nights) against {c.b_label} ({row.n_b}): {row.label} averaged {Math.round(row.a_mean)} vs {Math.round(row.b_mean)} {row.unit}.</p>}
            {row && <Strip row={row} a={a} b={b} />}
            <p className="verdict"><span className="chip">{c.verdict}</span> {explain(c, a, b)}</p>
            {room1 && <p className="fine room">{room1}</p>}
            <MeasuresTable rows={c.rows} a={a} b={b} />
            {next && <button className="btn small" type="button" onClick={() => onTrack(next)}>Track it as a habit</button>}
            {tracked && <p className="fine">In your habits below.</p>}
          </li>
        )
      })}
    </ul>
  )
}
