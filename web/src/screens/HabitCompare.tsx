import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { Indicator } from '../habits'
import { MINUS, fmt, moreNights } from '../model'
import { Strip } from './Findings'

// small numbers keep one decimal so a half-minute gap doesn't read as 0
const num = (v: number): string => (Math.abs(v) < 10 ? fmt(v, 1) : Math.round(v).toLocaleString('en-US'))
const gapText = (i: Indicator): string => `${i.row.gap < 0 ? MINUS : '+'}${num(Math.abs(i.row.gap))} ${i.row.unit}`
const word = (i: Indicator): string => (i.strength === 'little' ? 'Little gap' : i.better ? 'Better' : 'Worse')
const tone = (i: Indicator): string => (i.strength === 'little' ? 'little' : i.better ? 'better' : 'worse')
const CAP = 2 // a gap of two usual night-to-night swings or more fills the bar

// Every sleep measure as one bar from the middle: better on kept nights to the right, worse to the left.
// Tapping a row opens that measure's nights underneath, kept against missed, with how sure Lab Rat is.
export function HabitCompare({ inds }: { inds: Indicator[] }) {
  const [pick, setPick] = useState(inds[0]?.row.metric)
  const sel = inds.find((i) => i.row.metric === pick) ?? inds[0]
  if (!sel) return null
  const need = sel.row.verdict.startsWith('need') ? moreNights(sel.row, 'kept', 'missed') : null
  return (
    <div className="compare">
      <h4 className="ind-h">On nights you kept it, compared with nights you didn't</h4>
      <p className="gap-axis" aria-hidden="true"><span>◀ worse<span className="axis-long"> on kept nights</span></span><span>better<span className="axis-long"> on kept nights</span> ▶</span></p>
      <ul className="gaps">
        {inds.map((i) => {
          // --f is the bar's share of a full bar; the CSS keeps 96 px past a full bar for its number at any width
          const f = { '--f': String(Math.min(i.size, CAP) / CAP) } as CSSProperties, side = i.better ? 'left' : 'right'
          return (
            <li key={i.row.metric}>
              <button type="button" className={`gap ${tone(i)}`} aria-pressed={i === sel} onClick={() => setPick(i.row.metric)}>
                <span className="gap-name">{i.row.label}<span className="sr-only">: {word(i).toLowerCase()} on kept nights,</span></span>
                <span className="gap-track" aria-hidden="true">
                  <span className={`gap-bar ${side}`} style={f} />
                  <span className={`gap-num ${side}`} style={f}>{gapText(i)}</span>
                </span>
                <span className="sr-only">{gapText(i)},</span>
                <span className="gap-sure">{i.row.verdict}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="fine">Bar length is the gap against how much that measure usually swings night to night, so minutes and beats compare fairly. A long bar is a big gap, not a sure one. Tap a row to see its nights.</p>
      <div className="pick" aria-live="polite">
        <p className="pick-head"><span className={`tag ${tone(sel)}`}>{word(sel)}</span><span className="pick-gap">{gapText(sel)}</span><span className="pick-what">{sel.row.label} on kept nights</span></p>
        <Strip row={sel.row} a="kept" b="missed" />
        <p className="pick-sure">
          {num(sel.row.a_mean)} vs {num(sel.row.b_mean)} {sel.row.unit} on {sel.row.n_a} kept and {sel.row.n_b} missed nights. How sure: <span className="chip">{sel.row.verdict}</span>
          {need ? ` ${need} would tell.` : ''}
        </p>
      </div>
      <p className="fine">Better and worse follow how the band scores sleep. Differences the band measured, not causes.</p>
    </div>
  )
}
