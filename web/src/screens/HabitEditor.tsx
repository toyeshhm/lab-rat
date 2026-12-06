import { useEffect, useRef, useState } from 'react'
import { MEASURES, clock, fromClock, newId, targetText } from '../habits'
import type { Habit, Measure } from '../habits'

// Add or edit one habit. A native dialog, so focus, Escape and the backdrop behave as people expect.
export function HabitEditor({ habit, onSave, onDelete, onClose }: {
  habit: Habit | null; onSave: (h: Habit) => void; onDelete: (id: string) => void; onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState(habit?.name ?? '')
  const [measure, setMeasure] = useState<Measure>(habit?.measure ?? 'bedtime')
  const [target, setTarget] = useState<number>(habit?.target ?? MEASURES.bedtime.fallback)
  const [error, setError] = useState('')
  useEffect(() => { ref.current?.showModal() }, [])

  const pick = (m: Measure) => { setMeasure(m); if (m !== measure) setTarget(MEASURES[m].fallback) }
  const draft: Habit = { id: habit?.id ?? newId(), name: name.trim() || MEASURES[measure].label, measure, target }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number.isFinite(target) || (measure !== 'bedtime' && target < 0)) { setError('Enter a target number of zero or more.'); return }
    onSave(draft)
  }

  return (
    <dialog ref={ref} className="editor" aria-labelledby="ed-h" onClose={onClose}>
      <form onSubmit={submit}>
        <h2 id="ed-h">{habit ? 'Edit habit' : 'New habit'}</h2>
        <label>Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder={MEASURES[measure].label} maxLength={40} /></label>
        <label>What the band checks
          <select value={measure} onChange={(e) => pick(e.target.value as Measure)}>
            {(Object.keys(MEASURES) as Measure[]).map((m) => <option key={m} value={m}>{MEASURES[m].label}</option>)}
          </select>
        </label>
        {MEASURES[measure].rule === 'before' && (
          <label>Bedtime target<input type="time" value={clock(target)} onChange={(e) => setTarget(fromClock(e.target.value))} required /></label>
        )}
        {(MEASURES[measure].rule === 'atLeast' || MEASURES[measure].rule === 'atMost') && (
          <label>{MEASURES[measure].rule === 'atLeast' ? 'At least' : 'At most'} ({MEASURES[measure].unit})
            <input type="number" inputMode="numeric" min={0} step={measure === 'steps' ? 500 : 1} value={target} onChange={(e) => setTarget(e.target.valueAsNumber)} required />
          </label>
        )}
        <p className="rule">A night counts as kept when: <b>{targetText(draft)}</b>.</p>
        {error && <p className="err" role="alert">{error}</p>}
        <div className="row">
          {habit && <button className="quiet danger" type="button" onClick={() => onDelete(habit.id)}>Delete</button>}
          <span className="grow" />
          <button className="quiet" type="button" onClick={() => ref.current?.close()}>Cancel</button>
          <button className="btn small" type="submit">Save habit</button>
        </div>
      </form>
    </dialog>
  )
}
