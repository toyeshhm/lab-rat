import { useEffect, useState } from 'react'
import { nearness, ordered } from './model'
import type { Person, Refresh, Results } from './model'
import { Dashboard } from './screens/Dashboard'
import { Landing } from './screens/Landing'

// two screens on the hash: #/ the landing page, #/app/P04 that person's dashboard
type Route = { name: 'landing' } | { name: 'app'; label: string | null }
function parse(hash: string): Route {
  const app = /^#\/app(?:\/(P\d{2}))?$/.exec(hash)
  return app ? { name: 'app', label: app[1] ?? null } : { name: 'landing' }
}
const LAST = 'labrat.person'

export default function App() {
  const [results, setResults] = useState<Results | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [route, setRoute] = useState<Route>(() => parse(location.hash))

  useEffect(() => {
    const onHash = () => { setRoute(parse(location.hash)); scrollTo(0, 0) }
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    fetch('/api/results')
      .then(async (r) => {
        if (!r.ok) throw new Error(`${r.status}: ${((await r.json()) as { detail: string }).detail}`)
        return (await r.json()) as Results
      })
      .then(setResults)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  const logIn = () => { location.hash = '#/app' }
  if (route.name === 'landing') return <Landing onLogIn={logIn} results={results} />
  if (error) return <p className="loading" role="alert">Couldn't load your nights: {error}</p>
  if (!results) return <p className="loading" role="status">Opening your dashboard…</p>

  // people with enough nights to track; the demo opens on the last one viewed, else the clearest story
  const people = results.people.filter((p) => p.timeline.length >= 3)
  const closest = (p: Person) => nearness(ordered(p.cards)[0]?.verdict ?? '')
  const fallback = localStorage.getItem(LAST) ?? [...people].sort((a, b) => closest(a) - closest(b))[0]?.label
  const person = people.find((p) => p.label === (route.label ?? fallback)) ?? people[0]
  if (!person) return <p className="loading">No one has enough nights yet.</p>
  const choose = (label: string) => { localStorage.setItem(LAST, label); location.hash = `#/app/${label}` }
  // a sync replaces that person's nights in App, so switching away and back keeps them
  const synced = (label: string, d: Refresh) => setResults((r) => r && { ...r, people: r.people.map((p) => (p.label === label ? { ...p, cards: d.cards, timeline: d.timeline, nights: d.nights } : p)) })
  return <Dashboard key={person.label} person={person} people={people} room={results.room} onSwitch={choose} onSynced={synced} />
}
