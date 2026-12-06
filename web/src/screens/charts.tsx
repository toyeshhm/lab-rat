import { MEASURES, clock, formatValue, hit, nightName, value } from '../habits'
import type { Habit } from '../habits'
import type { Night } from '../model'
import { PHONE } from '../art/lab'

const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const weekday = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'narrow' })

// a small trend line: one series, the last night marked
export function Sparkline({ values, label }: { values: (number | null)[]; label: string }) {
  const W = 120, H = 32, pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v !== null)
  if (pts.length < 2) return null
  const lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v)), span = hi - lo || 1
  const x = (i: number) => 4 + (i / Math.max(1, values.length - 1)) * (W - 8), y = (v: number) => H - 4 - ((v - lo) / span) * (H - 8)
  const last = pts[pts.length - 1]
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <polyline points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      {last && <circle cx={x(last.i)} cy={y(last.v)} r="3.5" fill="currentColor" />}
    </svg>
  )
}

// one mark per night: filled = kept, hollow = missed, dash = no data
export function NightDots({ nights, habit }: { nights: Night[]; habit: Habit }) {
  return (
    <ol className="dots" aria-label="Each night: kept, missed or no data">
      {nights.map((n) => {
        const k = hit(n, habit), v = value(n, habit.measure)
        const state = k === null ? 'none' : k ? 'kept' : 'missed'
        const text = `${nightName(n.day)}: ${k === null ? 'no data' : k ? 'kept' : 'missed'} (${formatValue(habit.measure, v)})`
        return (
          <li key={n.day} className={`dot ${state}${n.live ? ' live' : ''}`} title={text}>
            <span className="sr">{text}</span><span className="wd" aria-hidden="true">{weekday(n.day)}</span>
          </li>
        )
      })}
    </ol>
  )
}

// the habit's measure night by night against its target
export function MeasureChart({ nights, habit }: { nights: Night[]; habit: Habit }) {
  const m = habit.measure, info = MEASURES[m]
  if (info.rule === 'done') return null // a yes/no habit is fully shown by its dots
  const pts = nights.map((n, i) => ({ n, i, v: value(n, m) })).filter((p): p is { n: Night; i: number; v: number } => p.v !== null)
  if (pts.length === 0) return <p className="fine">No nights with this measure yet.</p>
  // a narrower drawing on phones, so the labels stay readable instead of shrinking with the svg
  const phone = matchMedia(PHONE).matches
  const W = phone ? 360 : 720, H = phone ? 220 : 200, L = phone ? 50 : 56, R = phone ? 90 : 96, T = 16, B = 32
  const vs = [...pts.map((p) => p.v), habit.target]
  let lo = Math.min(...vs), hi = Math.max(...vs)
  const pad = (hi - lo || 1) * 0.15
  lo -= pad; hi += pad
  // kept nights always sit above the dashed target: for "before" and "at most" habits, lower values are drawn higher
  const flip = info.rule === 'before' || info.rule === 'atMost'
  const x = (i: number) => L + (i / Math.max(1, nights.length - 1)) * (W - L - R)
  const y = (v: number) => T + (flip ? (v - lo) / (hi - lo) : 1 - (v - lo) / (hi - lo)) * (H - T - B)
  const ticks = [lo + pad, (lo + hi) / 2, hi - pad]
  const fmt = (v: number) => (m === 'bedtime' ? clock(v) : m === 'steps' ? `${Math.round(v / 1000)}k` : String(Math.round(v)))
  return (
    <svg className="mchart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${info.label} each night against the target of ${fmt(habit.target)}`}>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" /><text x={L - 8} y={y(t) + 4} className="tick" textAnchor="end">{fmt(t)}</text></g>)}
      <line x1={L} x2={W - R} y1={y(habit.target)} y2={y(habit.target)} className="target" />
      <text x={W - R + 8} y={y(habit.target) + 4} className="tick target-label">target {fmt(habit.target)}</text>
      <polyline points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')} className="line" />
      {pts.map((p) => {
        const k = hit(p.n, habit)
        return (
          <g key={p.n.day}>
            <circle cx={x(p.i)} cy={y(p.v)} r="6" className={k ? 'pt kept' : 'pt missed'} />
            <circle cx={x(p.i)} cy={y(p.v)} r="14" className="hit-area"><title>{`${nightName(p.n.day)}: ${formatValue(m, p.v)}${k ? ', kept' : ', missed'}`}</title></circle>
          </g>
        )
      })}
      {nights.map((n, i) => (i % Math.ceil(nights.length / (phone ? 3 : 7)) === 0 || i === nights.length - 1) && <text key={n.day} x={x(i)} y={H - 8} className="tick" textAnchor="middle">{day(n.day)}</text>)}
    </svg>
  )
}
