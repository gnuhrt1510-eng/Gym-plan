import { useMemo, useState } from 'react'
import { EXERCISE_MAP, PROGRAM_MAP } from '../data/programs'
import { addDays, formatDate, startOfWeek, today } from '../lib/date'
import { totalMacros, verdict } from '../lib/foodlog'
import { computeTargets } from '../lib/nutrition'
import { best1RM, logVolume, setWeight } from '../lib/progression'
import type { Update } from '../lib/store'
import type { AppState } from '../types'
import ConfirmButton from './ConfirmButton'
import LineChart from './LineChart'
import ActivityCalendar, { sessionName } from './ActivityCalendar'
import type { Run } from '../lib/run'

const short = (iso: string) => {
  const [, m, d] = iso.split('-')
  return `${Number(d)}/${Number(m)}`
}

export default function ProgressTab({ state, update, runs }: { state: AppState; update: Update; runs: Run[] }) {
  const exerciseIds = useMemo(() => {
    const ids = new Set<string>()
    state.logs.forEach((l) => l.exercises.forEach((e) => ids.add(e.exerciseId)))
    return [...ids]
  }, [state.logs])

  const [selected, setSelected] = useState<string>(exerciseIds[0] ?? '')
  const exId = exerciseIds.includes(selected) ? selected : exerciseIds[0]
  const [bw, setBw] = useState('')

  const history = state.logs.flatMap((l) =>
    l.exercises
      .filter((e) => e.exerciseId === exId && e.sets.some((s) => s.done))
      .map((e) => {
        const done = e.sets.filter((s) => s.done)
        const weights = done.map((s) => setWeight(e, s))
        const top = Math.max(...weights)
        // cùng một mức tạ → chỉ ghi số rep; khác nhau → "40×8 · 37.5×8"
        const sameWeight = weights.every((w) => w === top)
        const sets = e.sets.map((s) => (!s.done ? '0' : sameWeight ? String(s.reps) : `${setWeight(e, s)}×${s.reps}`))
        return { date: l.date, weight: top, reps: sets, oneRM: best1RM(e) }
      }),
  )

  const weekStart = startOfWeek(today())
  const thisWeek = state.logs.filter((l) => l.date >= weekStart).length
  const totalVolume = state.logs.reduce((sum, l) => sum + l.exercises.reduce((v, e) => v + logVolume(e), 0), 0)

  const addBodyWeight = () => {
    const kg = Number(bw)
    if (!kg) return
    const date = today()
    update((s) => ({
      ...s,
      bodyWeights: [...s.bodyWeights.filter((b) => b.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date)),
      profile: { ...s.profile, weightKg: kg },
    }))
    setBw('')
  }

  const deleteLog = (id: string) => update((s) => ({ ...s, logs: s.logs.filter((l) => l.id !== id) }))

  // sửa ngày / thời lượng buổi đã lưu (vd lỡ ghi vào hôm nay thay vì hôm qua)
  const [editing, setEditing] = useState<{ id: string; date: string; minutes: string } | null>(null)
  const saveEdit = () => {
    if (!editing) return
    const minutes = Math.max(1, Number(editing.minutes) || 1)
    update((s) => ({
      ...s,
      logs: s.logs
        .map((l) => {
          if (l.id !== editing.id) return l
          const end = editing.date === l.date ? l.finishedAt : new Date(`${editing.date}T18:00:00`).getTime()
          return { ...l, date: editing.date, finishedAt: end, startedAt: end - minutes * 60000 }
        })
        .sort((a, b) => a.finishedAt - b.finishedAt),
    }))
    setEditing(null)
  }

  return (
    <div className="stack">
      <header className="page-head">
        <h1 className="display">Progress</h1>
      </header>

      <div className="stats">
        <div className="stat">
          <b>{state.logs.length}</b>
          <span>Sessions</span>
        </div>
        <div className="stat">
          <b>{thisWeek}</b>
          <span>This week</span>
        </div>
        <div className="stat">
          <b>{(totalVolume / 1000).toFixed(1)}t</b>
          <span>Total volume</span>
        </div>
      </div>

      <ActivityCalendar
        logs={state.logs}
        runs={runs}
        target={state.trainingDays.length}
        program={PROGRAM_MAP[state.programId]}
        trainingDays={state.trainingDays}
        progress={state.progress}
        onLogs={(fn) => update((s) => ({ ...s, logs: fn(s.logs) }))}
      />

      <section className="card">
        <h2>Weight over time</h2>
        {exerciseIds.length === 0 ? (
          <p className="muted small">Finish your first workout to see the chart.</p>
        ) : (
          <>
            <select value={exId} onChange={(e) => setSelected(e.target.value)}>
              {exerciseIds.map((id) => (
                <option key={id} value={id}>
                  {EXERCISE_MAP[id]?.name ?? id}
                </option>
              ))}
            </select>
            <LineChart
              series={[
                { name: 'Working weight', className: 's1', points: history.map((h) => ({ label: short(h.date), value: h.weight })) },
                { name: 'Est. 1RM', className: 's2', points: history.map((h) => ({ label: short(h.date), value: h.oneRM })) },
              ]}
            />
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Weight</th>
                  <th>Sets (kg×reps)</th>
                </tr>
              </thead>
              <tbody>
                {[...history].reverse().slice(0, 10).map((h, i) => (
                  <tr key={i}>
                    <td>{formatDate(h.date)}</td>
                    <td>{h.weight} kg</td>
                    <td>{h.reps.join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <section className="card">
        <h2>Body weight</h2>
        <div className="row gap">
          <input type="number" inputMode="decimal" step="0.1" placeholder={`${state.profile.weightKg} kg`} value={bw} onChange={(e) => setBw(e.target.value)} />
          <button className="btn primary" onClick={addBodyWeight}>
            Log today
          </button>
        </div>
        <LineChart series={[{ name: 'Body weight', className: 's3', points: state.bodyWeights.map((b) => ({ label: short(b.date), value: b.kg })) }]} />
      </section>

      <CaloriesCard state={state} />

      <section className="card">
        <h2>Workout history</h2>
        {state.logs.length === 0 && <p className="muted small">No workouts yet.</p>}
        <ul className="history">
          {[...state.logs].reverse().map((l) => {
            const done = l.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)
            const total = l.exercises.reduce((n, e) => n + e.sets.length, 0)
            const mins = Math.round((l.finishedAt - l.startedAt) / 60000)
            return (
              <li key={l.id}>
                <div>
                  <b>{sessionName(l)}</b> <span className="muted small">· {formatDate(l.date)}</span>
                  <div className="muted small">
                    ✓ {done}/{total} sets · {mins} min · {l.changes.filter((c) => c.outcome === 'up').length} weight increases
                  </div>
                </div>
                <div className="row gap">
                  <button className="btn ghost small" onClick={() => setEditing({ id: l.id, date: l.date, minutes: String(mins) })}>
                    Edit
                  </button>
                  <ConfirmButton className="btn ghost small" confirmLabel="Delete?" ariaLabel="Delete workout" onConfirm={() => deleteLog(l.id)}>
                    ✕
                  </ConfirmButton>
                </div>
                {editing?.id === l.id && (
                  <div className="log-edit">
                    <label>
                      <span className="small muted">Date</span>
                      <input id={`edit-date-${l.id}`} type="date" max={today()} value={editing.date} onChange={(e) => e.target.value && setEditing({ ...editing, date: e.target.value })} />
                    </label>
                    <label>
                      <span className="small muted">Duration (min)</span>
                      <input id={`edit-min-${l.id}`} type="number" inputMode="numeric" min={1} value={editing.minutes} onChange={(e) => setEditing({ ...editing, minutes: e.target.value })} />
                    </label>
                    <div className="row gap">
                      <button className="btn ghost small grow" onClick={() => setEditing(null)}>
                        Cancel
                      </button>
                      <button className="btn primary small grow" onClick={saveEdit}>
                        Save
                      </button>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

/** Calo ăn mỗi ngày (từ nhật ký ăn) so với mục tiêu */
function CaloriesCard({ state }: { state: AppState }) {
  const [range, setRange] = useState<7 | 30>(7)
  const targets = computeTargets(state.profile)
  const days = Array.from({ length: range }, (_, i) => addDays(today(), i - range + 1))
  const logged = days
    .filter((d) => (state.foodLog[d]?.length ?? 0) > 0)
    .map((d) => ({ date: d, ...totalMacros(state.foodLog[d]) }))
  const avg = logged.length ? logged.reduce((n, x) => n + x.kcal, 0) / logged.length : 0
  const avgProtein = logged.length ? logged.reduce((n, x) => n + x.protein, 0) / logged.length : 0
  const onTarget = logged.filter((x) => verdict(x.kcal, targets.kcal).status === 'ok').length
  const fmt = (n: number) => Math.round(n).toLocaleString('en-US')

  return (
    <section className="card">
      <div className="row between">
        <h2>Daily calories</h2>
        <div className="seg small-seg">
          {([7, 30] as const).map((r) => (
            <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)}>
              {r} days
            </button>
          ))}
        </div>
      </div>
      {logged.length === 0 ? (
        <p className="muted small">No meals logged in the last {range} days. Log meals in the Food tab to see this chart.</p>
      ) : (
        <>
          <LineChart
            unit="kcal"
            series={[
              { name: 'Eaten', className: 's1', points: logged.map((x) => ({ label: short(x.date), value: Math.round(x.kcal) })) },
              { name: `Target ${fmt(targets.kcal)}`, className: 's2', points: logged.map((x) => ({ label: short(x.date), value: targets.kcal })) },
            ]}
          />
          <div className="stats">
            <div className="stat">
              <b>{fmt(avg)}</b>
              <span>avg kcal/day</span>
            </div>
            <div className="stat">
              <b>{fmt(avgProtein)}g</b>
              <span>avg protein</span>
            </div>
            <div className="stat">
              <b>
                {onTarget}/{logged.length}
              </b>
              <span>days on target</span>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
