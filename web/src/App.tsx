import { useEffect, useState } from 'react'

// Shapes written by src/labrat/experiments.py (build_results) and served at GET /api/results.
type Row = {
  metric: string
  label: string
  unit: string
  a_mean: number
  b_mean: number
  gap: number
  n_a: number
  n_b: number
  verdict: string
}
type Card = { key: string; a_label: string; b_label: string; headline: string; verdict: string; rows: Row[] }
type Person = { label: string; nights: number; cards: Card[] }
type RoomRow = { key: string; headline: string; b_label: string; people: number; same_direction: number; verdict: string }
type Results = { people: Person[]; room: RoomRow[] }
// GET /api/live/refresh/{label}: the same cards, re-judged with nights pulled live from Sensor Bio.
type Refresh = { label: string; fetched: string[]; new_nights: number; nights: number; cards: Card[] }

const tone = (verdict: string): string =>
  verdict === 'likely real' ? 'real' : verdict.startsWith('need') ? 'wait' : 'none'

function Verdict({ text }: { text: string }) {
  return <span className={`verdict ${tone(text)}`}>{text}</span>
}

function ResultCard({ card, before }: { card: Card; before?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <article className={open ? 'card open' : 'card'}>
      <h3>{card.headline}</h3>
      <p className="muted">compared with {card.b_label}</p>
      <Verdict text={card.verdict} />
      {before !== undefined && before !== card.verdict && <p className="muted">was: {before}</p>}
      <button className="link" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? 'Hide' : 'Show'} all {card.rows.length} measures
      </button>
      {open && (
        <table>
          <thead>
            <tr><th>Measure</th><th>{card.a_label}</th><th>{card.b_label}</th><th>Verdict</th></tr>
          </thead>
          <tbody>
            {card.rows.map((r) => (
              <tr key={r.metric}>
                <td>{r.label}</td>
                <td>{r.a_mean} {r.unit} <span className="muted">({r.n_a} nights)</span></td>
                <td>{r.b_mean} {r.unit} <span className="muted">({r.n_b} nights)</span></td>
                <td><Verdict text={r.verdict} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </article>
  )
}

export default function App() {
  const [results, setResults] = useState<Results | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [who, setWho] = useState<string>('')
  const [live, setLive] = useState<Record<string, Refresh>>({})
  const [liveState, setLiveState] = useState<string>('')

  const pullLive = (label: string) => {
    setLiveState('Asking Sensor Bio for new nights…')
    fetch(`/api/live/refresh/${label}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json() as { detail: string }).detail)
        return r.json() as Promise<Refresh>
      })
      .then((data) => {
        setLive((prev) => ({ ...prev, [label]: data }))
        setLiveState('')
      })
      .catch((e: unknown) => setLiveState(`Couldn't reach Sensor Bio: ${e instanceof Error ? e.message : String(e)}`))
  }

  useEffect(() => {
    fetch('/api/results')
      .then(async (r) => {
        if (!r.ok) throw new Error(`${r.status}: ${(await r.json() as { detail: string }).detail}`)
        return r.json() as Promise<Results>
      })
      .then((data) => {
        setResults(data)
        setWho(data.people.find((p) => p.cards.length > 0)?.label ?? '')
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  const person = results?.people.find((p) => p.label === who)
  const fresh = live[who]
  const shown = fresh?.cards ?? person?.cards ?? []
  const exportVerdict = (key: string) => person?.cards.find((c) => c.key === key)?.verdict

  return (
    <main>
      <header>
        <h1>Lab Rat</h1>
        <p className="muted">The experiments already hiding in your Sensor Bio data, judged honestly.</p>
      </header>
      {error && <p role="alert">Couldn't load results: {error}</p>}
      {results && (
        <>
          <section aria-labelledby="you">
            <h2 id="you">
              Your experiments{' '}
              <select value={who} onChange={(e) => { setWho(e.target.value); setLiveState('') }} aria-label="Person">
                {results.people.filter((p) => p.cards.length > 0).map((p) => (
                  <option key={p.label} value={p.label}>{p.label}</option>
                ))}
              </select>
            </h2>
            {person && (
              <p className="muted">
                {fresh
                  ? `${fresh.nights} nights measured by the band, ${fresh.new_nights} pulled live from Sensor Bio`
                  : `${person.nights} nights measured by the band`}
              </p>
            )}
            <button className="live" onClick={() => pullLive(who)} disabled={liveState.startsWith('Asking')}>
              Pull new nights from Sensor Bio
            </button>
            {liveState && <p role="status" className="muted">{liveState}</p>}
            {fresh && fresh.new_nights === 0 && (
              <p role="status" className="muted">No new nights since the export yet ({fresh.fetched.join(', ')}).</p>
            )}
            <div className="cards">
              {shown.map((c) => <ResultCard key={c.key} card={c} before={fresh ? exportVerdict(c.key) : undefined} />)}
            </div>
          </section>
          <section aria-labelledby="room">
            <h2 id="room">Across the room</h2>
            <p className="muted">Each person compared with themselves, then pooled.</p>
            <ul className="room">
              {results.room.slice(0, 6).map((r) => (
                <li key={r.headline}>
                  <strong>{r.headline}</strong> vs {r.b_label}
                  <span className="muted"> · same direction for {r.same_direction} of {r.people}</span>{' '}
                  <Verdict text={r.verdict} />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <footer className="muted">
        Differences measured by the band, not causes. People are shown as P01, P02 and so on. Not medical advice.
      </footer>
    </main>
  )
}
