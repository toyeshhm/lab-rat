import { useRef } from 'react'
import { PixelRat } from '../art/PixelRat'
import { chart } from '../art/paper'
import { useScene } from '../art/useScene'
import { PHONE } from '../art/lab'
import { Foot } from './Foot'

const STEPS = [
  { n: '1', title: 'Wear the band', text: 'Your Sensor Bio band already measures every night: when you went to bed, your sleep stages, heart rate, HRV and steps.' },
  { n: '2', title: 'Pick a habit', text: 'In bed by 00:30. 8,000 steps. A workout. Lab Rat checks each night against it for you, with nothing to log.' },
  { n: '3', title: 'Get an honest answer', text: 'It shuffles your nights thousands of times to see whether keeping the habit really goes with better sleep, and says "need 3 more nights" when it can\'t tell yet.' },
]
const MEASURES = ['Sleep score', 'REM sleep', 'Deep sleep', 'Bedtime', 'Resting heart rate', 'HRV', 'Recovery', 'Steps']

// The front door: what Lab Rat does, in plain words, with the engraved hand as the picture.
export function Landing({ onLogIn }: { onLogIn: () => void }) {
  const chartC = useRef<HTMLCanvasElement>(null)
  useScene(async () => {
    if (!chartC.current) return () => undefined
    const narrow = matchMedia(PHONE).matches
    const h = chartC.current.getBoundingClientRect().height // the hand sits in the middle of the shorter, wider hero
    await chart(chartC.current, '/art/strip-bare.png', { sx: 0, sy: 0, sw: 760, sh: 260, dx: 0, dy: narrow ? 8 : Math.max(24, (h - 260 * 0.9) / 2), k: narrow ? 0.5 : 0.9 })
    return () => undefined
  }, [])

  return (
    <div className="site">
      <header className="bar">
        <a className="brand" href="#/" aria-label="Lab Rat home"><PixelRat /><span>Lab <b>Rat</b></span></a>
        <nav aria-label="Site">
          <a href="#how" onClick={(e) => { e.preventDefault(); document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' }) }}>How it works</a>
          <button className="btn small" type="button" onClick={onLogIn}>Log in</button>
        </nav>
      </header>

      <main>
        <section className="hero paper-sheet" aria-labelledby="hero-h">
          <canvas ref={chartC} aria-hidden="true" />
          <div className="hero-say">
            <h1 id="hero-h">See the results of your experiments, and whether your new habits are working.</h1>
            <p>Your Sensor Bio band already ran experiments: late nights against early ones, active days against quiet ones. Lab Rat tells you how they came out. Pick a new habit and it checks every night against it, then tells you honestly whether keeping it goes with better sleep numbers, or how many more nights it needs to know.</p>
            <div className="cta">
              <button className="btn" type="button" onClick={onLogIn}>Log in</button>
              <span className="fine">Demo: no account needed.</span>
            </div>
          </div>
        </section>

        <section id="how" className="how" aria-labelledby="how-h">
          <h2 id="how-h">How it works</h2>
          <ol className="steps">
            {STEPS.map((s) => (
              <li key={s.n}><span className="step-n" aria-hidden="true">{s.n}</span><h3>{s.title}</h3><p>{s.text}</p></li>
            ))}
          </ol>
        </section>

        <section className="measures" aria-labelledby="m-h">
          <h2 id="m-h">What it reads from your band</h2>
          <ul>{MEASURES.map((m) => <li key={m}>{m}</li>)}</ul>
          <p className="fine">Habits are saved in this browser. Band differences, not causes. Not medical advice.</p>
        </section>

        <section className="closer">
          <h2>Lab Rat tells you the results of your experiments and whether your new habits are working, or how many more nights it needs to know.</h2>
          <button className="btn" type="button" onClick={onLogIn}>Log in</button>
        </section>
      </main>
      <Foot />
    </div>
  )
}
