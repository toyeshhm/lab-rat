import { useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { PixelRat } from '../art/PixelRat'
import { chart } from '../art/paper'
import { useScene } from '../art/useScene'
import { PHONE } from '../art/lab'
import { nightName } from '../habits'
import { bedtimes, facts } from '../landing'
import type { Results } from '../model'
import { Foot } from './Foot'

const STEPS = [
  { n: '1', title: 'Wear the band', text: 'Your Sensor Bio band already measures every night: when you went to bed, your sleep stages, heart rate, HRV and steps.' },
  { n: '2', title: 'Pick a habit', text: 'In bed by 00:30. 8,000 steps. A workout. Lab Rat checks each night against it for you, with nothing to log.' },
  { n: '3', title: 'Get an honest answer', text: 'It shuffles your nights thousands of times to see whether keeping the habit really goes with better sleep, and says "need 3 more nights" when it can\'t tell yet.' },
]
const MEASURES = ['Sleep score', 'REM sleep', 'Deep sleep', 'Bedtime', 'Resting heart rate', 'HRV', 'Recovery', 'Steps']
const PREVIEWS = [
  { src: '/art/preview-compare.png', title: 'Are your new habits working?', text: 'Every sleep measure on kept nights against missed ones, biggest gap first.', alt: 'A habit\'s progress: a bar for each sleep measure, kept nights against missed nights, and each night as a dot.' },
  { src: '/art/preview-finding.png', title: 'Results of your experiments.', text: 'One dot per night. Lab Rat says how many more nights it needs before it calls a gap real.', alt: 'A result card: late bedtimes, 56 minutes less REM sleep, need 1 more night, with one dot per night.' },
  { src: '/art/preview-tiles.png', title: 'Last night, last week, last month.', text: 'Eight numbers from the band, each against your own normal.', alt: 'Eight tiles: sleep score, REM, deep sleep, bedtime, resting heart rate, HRV, recovery and steps, each with a small line chart.' },
]
// where the engraved wrist sits on the plate: crop start, top gap and scale, for a wide screen and a phone
const ART = { wide: { sx: 78, dy: 40, k: 0.764 }, narrow: { sx: 120, dy: 44, k: 0.36 } }
const EXAMPLE = 'P04' // the person the plate's date ruler follows, the same one the pitch walks through
const go = (id: string) => (e: MouseEvent) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }

// The front door, set as a lab notebook: the engraved wrist as a labelled plate, then the app itself, the method and the limits.
export function Landing({ onLogIn, results }: { onLogIn: () => void; results: Results | null }) {
  const chartC = useRef<HTMLCanvasElement>(null), plateR = useRef<HTMLDivElement>(null)
  const [narrow, setNarrow] = useState(() => matchMedia(PHONE).matches)
  useScene(async () => {
    if (!chartC.current) return () => undefined
    const n = matchMedia(PHONE).matches, a = n ? ART.narrow : ART.wide
    setNarrow(n)
    // the plate sits under the words once the hero stacks, so the wrist is drawn from wherever the plate begins
    const top = plateR.current?.offsetTop ?? 0
    await chart(chartC.current, '/art/home-bare.png', { sx: a.sx, sy: 0, sw: 1440 - a.sx, sh: 560, dx: 0, dy: top + a.dy, k: a.k })
    return () => undefined
  }, [])

  const a = narrow ? ART.narrow : ART.wide, f = results ? facts(results) : null
  const example = results?.people.find((p) => p.label === EXAMPLE), ruler = example ? bedtimes(example.timeline) : []
  const t = (px: number) => px / a.k // label sizes are set in screen pixels, the notes are drawn in the art's own pixels

  return (
    <div className="site">
      <header className="bar">
        <a className="brand" href="#/" aria-label="Lab Rat home"><PixelRat /><span>Lab <b>Rat</b></span></a>
        <nav aria-label="Site">
          <a href="#how" className="wide-only" onClick={go('how')}>How it works</a>
          <a href="#inside" className="wide-only" onClick={go('inside')}>Inside the app</a>
          <button className="btn small" type="button" onClick={onLogIn}>Log in</button>
        </nav>
      </header>

      <main>
        <section className="hero paper-sheet" aria-labelledby="hero-h">
          <canvas ref={chartC} aria-hidden="true" />
          <div className="specimen" ref={plateR}>
            {example && <p className="plate">Plate 1 · one wrist, {ruler.length} nights</p>}
            {narrow ? (
              <svg className="notes" aria-hidden="true" viewBox="0 0 1440 640" style={{ left: -a.sx * a.k, top: a.dy, width: 1440 * a.k }}>
                <g className="lead"><path d="M322 104 V-4 H420" /><circle cx="322" cy="104" r={t(4)} /></g>
                <text x="434" y="-10" fontSize={t(17)} className="nh">the band</text>
                <text x="434" y={-10 + t(18)} fontSize={t(13)}>reads every night, nothing to log</text>
              </svg>
            ) : (
              <svg className="notes" aria-hidden="true" viewBox="0 0 1440 640" style={{ left: -a.sx * a.k, top: a.dy, width: 1440 * a.k }}>
                <g className="lead"><path d="M322 104 V44 H296" /><circle cx="322" cy="104" r={t(5)} /></g>
                <text x="284" y="40" fontSize={t(22)} textAnchor="end" className="nh">the band</text>
                <text x="284" y={40 + t(22)} fontSize={t(16)} textAnchor="end">reads every night,</text>
                <text x="284" y={40 + t(43)} fontSize={t(16)} textAnchor="end">nothing to log</text>
                <g className="lead"><path d="M322 330 V500 H392" /><circle cx="322" cy="330" r={t(5)} /></g>
                <text x="402" y="496" fontSize={t(16)}>bedtime · sleep stages · heart rate</text>
                <text x="402" y={496 + t(21)} fontSize={t(16)}>HRV · recovery · steps</text>
                <g className="lead"><path d="M830 150 L930 70" /><circle cx="830" cy="150" r={t(5)} /></g>
                <text x="940" y="56" fontSize={t(16)}>your nights are</text>
                <text x="940" y={56 + t(21)} fontSize={t(16)}>the experiment</text>
              </svg>
            )}
            {ruler.length > 0 && (
              <div className="ruler">
                <ol aria-label={`${EXAMPLE}'s nights, late bedtimes marked`}>
                  {ruler.map((n) => <li key={n.day} className={n.late ? 'late' : undefined}>{nightName(n.day).replace(/^\w+, /, '')}{n.late && <span className="sr-only"> (late)</span>}</li>)}
                </ol>
                <p>{EXAMPLE}'s nights · <b>late bedtimes in red</b></p>
              </div>
            )}
          </div>
          <div className="hero-say">
            <h1 id="hero-h">See the results of your experiments, and whether your new habits are working.</h1>
            <p>Your Sensor Bio band already ran experiments: late nights against early ones, active days against quiet ones. Lab Rat tells you how they came out. Pick a new habit and it checks every night against it, then tells you honestly whether keeping it goes with better sleep numbers, or how many more nights it needs to know.</p>
            <div className="cta">
              <button className="btn" type="button" onClick={onLogIn}>Log in</button>
              <span className="fine">Demo: no account needed.</span>
            </div>
          </div>
        </section>

        {f && (
          <section className="log" aria-labelledby="log-h">
            <h2 id="log-h" className="kicker">Plate 2 · the Hack the Waveform export</h2>
            <ul>
              <li><b>{f.people}</b><span>people wore the band</span></li>
              <li><b>{f.maxNights}</b><span>nights at most, each</span></li>
              <li><b>{f.experiments}</b><span>experiments found in their nights</span></li>
            </ul>
            <div className="tally">
              <p>How the {f.experiments} came out so far</p>
              <div className="tally-bar" role="img" aria-label={`${f.real} likely real, ${f.need} need more nights, ${f.noisy} too noisy to tell yet`}>
                {f.real > 0 && <span className="real" style={{ flexGrow: f.real }} />}
                <span className="need" style={{ flexGrow: f.need }} /><span className="noisy" style={{ flexGrow: f.noisy }} />
              </div>
              <ul className="tally-key" aria-hidden="true">
                <li><span className="chip">likely real</span> {f.real}</li><li><span className="chip red">need more nights</span> {f.need}</li><li><span className="chip dim">too noisy to tell yet</span> {f.noisy}</li>
              </ul>
            </div>
          </section>
        )}

        <section id="inside" className="inside" aria-labelledby="inside-h">
          <p className="kicker">Plate 3</p>
          <h2 id="inside-h">Inside the app</h2>
          <p className="lede">Log in as any of the people who wore the band and this is what you see. Every number is that person's own nights.</p>
          <div className="prints">
            {PREVIEWS.map((p) => (
              <figure key={p.src} className="print">
                <span className="tape" aria-hidden="true" />
                <img src={p.src} alt={p.alt} loading="lazy" />
                <figcaption><b>{p.title}</b> {p.text}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="how" className="protocol paper-css" aria-labelledby="how-h">
          <p className="kicker on-paper">Plate 4</p>
          <h2 id="how-h">How it works</h2>
          <ol>
            {STEPS.map((s) => (
              <li key={s.n}>
                <span className="step-n" aria-hidden="true">{s.n}</span><h3>{s.title}</h3><p>{s.text}</p>
                <StepArt n={s.n} />
              </li>
            ))}
          </ol>
        </section>

        <section className="answers" aria-labelledby="ans-h">
          <h2 id="ans-h">Three answers, and it won't give a fourth</h2>
          <div><p><span className="chip">likely real</span></p><p>Unlikely to be chance: it held up in a test that shuffles your nights.</p></div>
          <div><p><span className="chip red">need 1 more night</span></p><p>Close. Lab Rat names how many more nights each side needs before it can tell.</p></div>
          <div><p><span className="chip dim">too noisy to tell yet</span></p><p>Your nights swing too much to tell with this many. Keep wearing the band.</p></div>
          <p className="fine">Every measure a person's experiments test is corrected together, so testing more things can't manufacture a result. Differences the band measured, not causes.</p>
        </section>

        <section className="measures" aria-labelledby="m-h">
          <h2 id="m-h">What it reads from your band</h2>
          <ul>{MEASURES.map((m) => <li key={m}>{m}</li>)}</ul>
          <p className="fine">From the Sensor Bio export, plus a live pull from the Sensor Bio API for new nights.</p>
        </section>

        <section className="close paper-css" aria-labelledby="close-h">
          <h2 id="close-h">Every night you wear the band brings the answer one night closer.</h2>
          <div className="cta">
            <button className="btn" type="button" onClick={onLogIn}>Log in</button>
            <span className="fine">Demo: no account needed.</span>
          </div>
        </section>
      </main>
      <Foot />
    </div>
  )
}

// a small drawing under each step: the nights the band measured, kept against missed, and the shuffle
function StepArt({ n }: { n: string }) {
  if (n === '1') return (
    <svg className="step-art" viewBox="0 0 240 70" aria-hidden="true">
      {[40, 30, 50, 34, 46, 26, 42].map((h, i) => <rect key={i} x={i * 34} y={60 - h} width="26" height={h} className={i === 4 || i === 5 ? 'late' : undefined} />)}
    </svg>
  )
  if (n === '2') return (
    <svg className="step-art" viewBox="0 0 240 70" aria-hidden="true">
      <text x="0" y="22">kept</text><text x="0" y="56">missed</text>
      {[90, 120, 170, 210].map((x) => <circle key={x} cx={x} cy="18" r="8" className="kept" />)}
      {[100, 150, 190].map((x) => <circle key={x} cx={x} cy="52" r="8" className="missed" />)}
    </svg>
  )
  return (
    <svg className="step-art" viewBox="0 0 240 70" aria-hidden="true">
      <rect x="10" y="14" width="56" height="40" transform="rotate(-8 38 34)" className="deck" />
      <rect x="40" y="12" width="56" height="40" transform="rotate(4 68 32)" className="deck" />
      <rect x="70" y="16" width="56" height="40" transform="rotate(-3 98 36)" className="deck" />
      <text x="134" y="42" className="big">×1000s</text>
    </svg>
  )
}
