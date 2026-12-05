import { useEffect, useState } from 'react'

// One row per person, from data/summary.json via GET /api/people (see src/bodyclock/prep.py).
type Person = {
  label: string
  local_utc_offset_h: number
  body_utc_offset_h: number
  sleep_mid_h: number
  worn_ok: boolean
}

const clock = (utcOffsetH: number, now: Date): string => {
  const t = new Date(now.getTime() + utcOffsetH * 3_600_000)
  return t.toISOString().slice(11, 16)
}

const hhmm = (h: number): string =>
  `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`

export default function App() {
  const [people, setPeople] = useState<Person[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)  // keep both clocks ticking
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    fetch('/api/people')
      .then(async (r) => {
        if (!r.ok) throw new Error(`${r.status}: ${(await r.json() as { detail: string }).detail}`)
        return r.json() as Promise<Person[]>
      })
      .then(setPeople)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  return (
    <main>
      <h1>Body Clock</h1>
      <p className="muted">The time zone each body actually runs on. An estimate of rhythm, not a medical reading.</p>
      {error && <p role="alert">Couldn't load people: {error}</p>}
      {people && (
        <table>
          <thead>
            <tr><th>Person</th><th>Wall clock</th><th>Body clock</th><th>Body zone</th><th>Sleep midpoint</th></tr>
          </thead>
          <tbody>
            {people.filter((p) => p.worn_ok).map((p) => (
              <tr key={p.label}>
                <td>{p.label}</td>
                <td>{clock(p.local_utc_offset_h, now)}</td>
                <td>{clock(p.body_utc_offset_h, now)}</td>
                <td>UTC{p.body_utc_offset_h >= 0 ? '+' : ''}{p.body_utc_offset_h.toFixed(1)}</td>
                <td>{hhmm(p.sleep_mid_h)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
