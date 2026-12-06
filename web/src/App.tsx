import { useEffect, useState } from 'react'
import { nearness, ordered } from './model'
import type { Person, Results } from './model'
import { Cage } from './screens/Cage'
import { Home } from './screens/Home'
import { Room } from './screens/Room'

// three screens on the hash: #/ the picker, #/p/P04 one person's cage, #/room the room
type Route = { name: 'home' } | { name: 'person'; label: string } | { name: 'room' }
function parse(hash: string): Route {
  const person = /^#\/p\/(P\d{2})$/.exec(hash)
  if (person?.[1] !== undefined) return { name: 'person', label: person[1] }
  return hash === '#/room' ? { name: 'room' } : { name: 'home' }
}

export default function App() {
  const [results, setResults] = useState<Results | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [route, setRoute] = useState<Route>(() => parse(location.hash))
  const [last, setLast] = useState('')

  useEffect(() => {
    const onHash = () => {
      const next = parse(location.hash)
      setRoute(next)
      if (next.name === 'person') setLast(next.label)
      scrollTo(0, 0)
    }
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

  if (error) return <p className="loading" role="alert">Couldn't load results: {error}</p>
  if (!results) return <p className="loading" role="status">Opening the cages…</p>
  if (route.name === 'room') return <Room rows={results.room} />
  if (route.name === 'person') {
    const person = results.people.find((p) => p.label === route.label)
    if (person) return <Cage key={person.label} person={person} />
  }
  // until someone opens a cage, mark the person whose best result is closest to "likely real"
  const closest = (p: Person) => nearness(ordered(p.cards)[0]?.verdict ?? '')
  const current = last || ([...results.people].filter((p) => p.cards.length > 0).sort((a, b) => closest(a) - closest(b))[0]?.label ?? '')
  return <Home people={results.people} current={current} onOpen={(label) => { location.hash = `#/p/${label}` }} />
}
