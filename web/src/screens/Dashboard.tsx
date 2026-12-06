import { useEffect, useState } from 'react'
import { PixelRat } from '../art/PixelRat'
import { MEASURES, effect, formatValue, load, nightName, progress, record, save, targetText, value } from '../habits'
import type { Habit, Measure } from '../habits'
import { moreNights } from '../model'
import type { Night, Person, Refresh, RoomRow } from '../model'
import { MeasureChart, NightDots, Sparkline } from './charts'
import { Findings, MeasuresTable, Strip } from './Findings'
import { HabitEditor } from './HabitEditor'

// what the band measured, in the order people read a sleep report
const TILES: Measure[] = ['sleep_score', 'rem_sleep_minutes', 'deep_sleep_minutes', 'bedtime', 'sleep_resting_heart_rate_bpm', 'sleep_avg_hrv_rmssd_ms', 'daily_recovery_score', 'steps']
const TILE_LABEL: Partial<Record<Measure, string>> = { bedtime: 'Bedtime', steps: 'Steps that day' }

function vsAverage(m: Measure, nights: Night[], last: Night): string {
  const v = value(last, m), others = nights.filter((n) => n !== last).map((n) => value(n, m)).filter((x): x is number => x !== null)
  if (v === null || others.length === 0) return ''
  const avg = others.reduce((a, b) => a + b, 0) / others.length, d = v - avg
  if (m === 'bedtime') {
    const mins = Math.round(Math.abs(d) * 60), span = mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`
    return mins < 10 ? 'about your usual time' : `${span} ${d > 0 ? 'later' : 'earlier'} than usual`
  }
  const unit = m === 'steps' ? '' : ` ${MEASURES[m].unit}`, size = m === 'steps' ? Math.round(Math.abs(d)).toLocaleString('en-US') : String(Math.round(Math.abs(d)))
  return Math.abs(d) < (m === 'steps' ? 250 : 1) ? 'same as your average' : `${size}${unit} ${d > 0 ? 'above' : 'below'} your average`
}

// Logged-in home: last night's numbers from the band, then every habit with its progress at a glance.
export function Dashboard({ person, people, room, onSwitch, onSynced }: {
  person: Person; people: Person[]; room: RoomRow[]; onSwitch: (label: string) => void; onSynced: (label: string, d: Refresh) => void
}) {
  const [habits, setHabits] = useState<Habit[]>(() => load(person))
  const [editing, setEditing] = useState<Habit | 'new' | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [sync, setSync] = useState<{ busy: boolean; text: string }>({ busy: false, text: '' })
  useEffect(() => { save(person.label, habits) }, [person.label, habits])

  const nights = person.timeline, last = nights.at(-1)

  const pull = () => {
    setSync({ busy: true, text: 'Asking Sensor Bio for nights since the export…' })
    fetch(`/api/live/refresh/${person.label}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(((await r.json()) as { detail: string }).detail)
        return (await r.json()) as Refresh
      })
      .then((d) => {
        onSynced(person.label, d)
        setSync({ busy: false, text: d.new_nights > 0 ? `Pulled ${d.new_nights} new night${d.new_nights > 1 ? 's' : ''} from Sensor Bio.` : 'No new nights since the export yet.' })
      })
      .catch((e: unknown) => setSync({ busy: false, text: `Couldn't reach Sensor Bio: ${e instanceof Error ? e.message : String(e)}` }))
  }
  const upsert = (h: Habit) => { setHabits((hs) => (hs.some((x) => x.id === h.id) ? hs.map((x) => (x.id === h.id ? h : x)) : [...hs, h])); setEditing(null); setOpen(h.id) }
  const remove = (id: string) => { setHabits((hs) => hs.filter((x) => x.id !== id)); setEditing(null) }

  return (
    <div className="site app">
      <header className="bar">
        <a className="brand" href="#/" aria-label="Lab Rat home"><PixelRat /><span>Lab <b>Rat</b></span></a>
        <nav aria-label="Account">
          <label className="who">Viewing
            <select value={person.label} onChange={(e) => onSwitch(e.target.value)}>
              {people.map((p) => <option key={p.label} value={p.label}>{p.label}</option>)}
            </select>
          </label>
          <button className="btn small" type="button" onClick={pull} disabled={sync.busy}><span className="pel-ico" aria-hidden="true" />{sync.busy ? 'Syncing…' : 'Sync from Sensor Bio'}</button>
          <a href="#/" className="out">Log out</a>
        </nav>
      </header>
      {sync.text && <p className="status" role="status">{sync.text}</p>}

      <main className="dash">
        <section aria-labelledby="last-h">
          <div className="sec-head">
            <h1 id="last-h">Last night</h1>
            <p className="fine">{last ? `${nightName(last.day)}, from your Sensor Bio band · ${nights.length} nights in all` : 'No nights from the band yet.'}</p>
          </div>
          {last && (
            <ul className="tiles">
              {TILES.map((m) => {
                const v = value(last, m), series = nights.map((n) => value(n, m))
                return (
                  <li key={m} className="tile">
                    <h3>{TILE_LABEL[m] ?? MEASURES[m].label}</h3>
                    <p className="big">{formatValue(m, v)}</p>
                    <p className="vs">{vsAverage(m, nights, last)}</p>
                    <Sparkline values={series} label={`${TILE_LABEL[m] ?? MEASURES[m].label}, last ${series.length} nights`} />
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="find-h">
          <div className="sec-head">
            <h2 id="find-h">Results of your experiments</h2>
            <p className="fine">Experiments your nights already ran, as the band measured them. Differences, not causes.</p>
          </div>
          <Findings person={person} room={room} habits={habits} onTrack={upsert} />
        </section>

        <section aria-labelledby="hab-h">
          <div className="sec-head">
            <h2 id="hab-h">Are your new habits working?</h2>
            <button className="btn small" type="button" onClick={() => setEditing('new')}>+ New habit</button>
          </div>
          {habits.length === 0 && <p className="empty">No habits yet. Add one, like "in bed by 00:30", and Lab Rat checks every night the band measured.</p>}
          <ul className="habits">
            {habits.map((h) => {
              const pr = progress(nights, h), rec = record(nights, h), rows = effect(nights, h, person.cards), fx = rows[0], isOpen = open === h.id
              const need = fx && fx.verdict.startsWith('need') ? moreNights(fx, 'kept', 'missed') : null
              return (
                <li key={h.id} className={isOpen ? 'habit open' : 'habit'}>
                  <div className="habit-row">
                    <div className="habit-name"><h3>{h.name}</h3><p>{targetText(h)}</p></div>
                    <NightDots nights={nights} habit={h} />
                    <div className="habit-score">
                      <p><b>{pr.week.hits} of {pr.week.known}</b> recent nights</p>
                      <p className="fine">{pr.streak > 0 ? `${pr.streak}-night streak` : 'no streak yet'}</p>
                    </div>
                    <div className="habit-act">
                      <button className="quiet" type="button" aria-expanded={isOpen} aria-controls={`d-${h.id}`} onClick={() => setOpen(isOpen ? null : h.id)}>{isOpen ? 'Hide progress' : 'Progress'}</button>
                      <button className="quiet" type="button" onClick={() => setEditing(h)} aria-label={`Edit ${h.name}`}>Edit</button>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="habit-detail" id={`d-${h.id}`}>
                      <MeasureChart nights={nights} habit={h} />
                      <p className="says">
                        <b>What the band says: </b>
                        {fx
                          ? <>on the {fx.n_a} nights you kept it, {fx.label} averaged <b>{Math.round(fx.a_mean)} {fx.unit}</b>; on the other {fx.n_b}, <b>{Math.round(fx.b_mean)} {fx.unit}</b>. Lab Rat's verdict: <span className="chip">{fx.verdict}</span>{need ? ` ${need} and Lab Rat can tell whether it's real.` : ''}</>
                          : MEASURES[h.measure].rule === 'done' || ['bedtime', 'steps'].includes(h.measure)
                            ? 'needs at least two kept and two missed nights before it can compare your sleep.'
                            : 'this habit is a sleep measure itself, so Lab Rat counts how often you hit it instead of comparing your sleep on kept and missed nights.'}
                      </p>
                      {fx && <Strip row={fx} a="kept" b="missed" />}
                      <ul className="record">
                        <li>Kept on <b>{rec.hits} of {rec.known}</b> nights with data{rec.known ? ` (${Math.round((100 * rec.hits) / rec.known)}%)` : ''}</li>
                        <li>Longest run: <b>{rec.best} night{rec.best === 1 ? '' : 's'}</b> in a row</li>
                        {rec.missBy && <li>{rec.missBy[0]?.toUpperCase()}{rec.missBy.slice(1)}</li>}
                        {rec.halves && <li>Earlier nights: kept {rec.halves[0]?.hits} of {rec.halves[0]?.known}. Later nights: kept {rec.halves[1]?.hits} of {rec.halves[1]?.known}</li>}
                      </ul>
                      {rows.length > 0 && <MeasuresTable rows={rows} a="kept" b="missed" />}
                      <p className="fine">Kept nights can differ in other ways too, like weekends or travel. Band differences, not causes.</p>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="legend fine"><span className="dot kept" aria-hidden="true" /> kept <span className="dot missed" aria-hidden="true" /> missed <span className="dot none" aria-hidden="true" /> no data · Habits are saved in this browser.</p>
        </section>
      </main>
      <footer className="site-foot">Band differences, not causes. Not medical advice.</footer>
      {editing && <HabitEditor key={editing === 'new' ? 'new' : editing.id} habit={editing === 'new' ? null : editing} onSave={upsert} onDelete={remove} onClose={() => setEditing(null)} />}
    </div>
  )
}
