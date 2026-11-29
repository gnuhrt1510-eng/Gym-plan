import { useState } from 'react'
import ConfirmButton from './ConfirmButton'
import { EXERCISE_MAP, PROGRAMS, PROGRAM_MAP } from '../data/programs'
import { ACTIVITY_LEVELS, computeTargets, GOAL_LABEL } from '../lib/nutrition'
import { currentWeight } from '../lib/progression'
import { DEFAULT_STATE, type Update } from '../lib/store'
import type { AppState, Goal, Profile } from '../types'

export default function SettingsTab({ state, update, replace }: { state: AppState; update: Update; replace: (s: AppState) => void }) {
  const p = state.profile
  const t = computeTargets(p)
  const setProfile = (patch: Partial<Profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
  const num = (v: string) => Number(v) || 0

  const program = PROGRAM_MAP[state.programId]
  const exerciseIds = [...new Set(program.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]

  const [backup, setBackup] = useState('')
  const [message, setMessage] = useState('')

  const exportData = () => {
    const json = JSON.stringify(state)
    setBackup(json)
    navigator.clipboard
      ?.writeText(json)
      .then(() => setMessage('Data copied. Paste it into a note to keep it safe.'))
      .catch(() => setMessage('Couldn’t copy automatically — select the text below and copy it.'))
  }

  const importText = (txt: string) => {
    try {
      const data = JSON.parse(txt) as AppState
      if (data.version !== 1 || !Array.isArray(data.logs)) throw new Error('bad')
      replace({ ...DEFAULT_STATE, ...data })
      setMessage('Data restored.')
      setBackup('')
    } catch {
      setMessage('That data isn’t valid. Check what you pasted.')
    }
  }

  return (
    <div className="stack">
      <header className="page-head">
        <h1 className="display">Settings</h1>
      </header>

      <section className="card">
        <h2>Body stats</h2>
        <div className="form-grid">
          <label>
            Sex
            <select value={p.sex} onChange={(e) => setProfile({ sex: e.target.value as Profile['sex'] })}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </label>
          <label>
            Age
            <input type="number" inputMode="numeric" value={p.age} onChange={(e) => setProfile({ age: num(e.target.value) })} />
          </label>
          <label>
            Height (cm)
            <input type="number" inputMode="numeric" value={p.heightCm} onChange={(e) => setProfile({ heightCm: num(e.target.value) })} />
          </label>
          <label>
            Weight (kg)
            <input type="number" inputMode="decimal" value={p.weightKg} onChange={(e) => setProfile({ weightKg: num(e.target.value) })} />
          </label>
          <label className="full">
            Activity level
            <select value={p.activity} onChange={(e) => setProfile({ activity: Number(e.target.value) })}>
              {ACTIVITY_LEVELS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          <label className="full">
            Goal
            <div className="segmented">
              {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => (
                <button key={g} className={p.goal === g ? 'on' : ''} onClick={() => setProfile({ goal: g })}>
                  {GOAL_LABEL[g]}
                </button>
              ))}
            </div>
          </label>
        </div>
        <div className="stats">
          <div className="stat">
            <b>{t.bmr}</b>
            <span>BMR</span>
          </div>
          <div className="stat">
            <b>{t.tdee}</b>
            <span>TDEE</span>
          </div>
          <div className="stat accent">
            <b>{t.kcal}</b>
            <span>kcal target</span>
          </div>
        </div>
        <p className="muted small">
          Daily macros: Protein {t.protein}g · Carbs {t.carbs}g · Fat {t.fat}g. Based on Mifflin–St Jeor; track your weight for 2–3 weeks, then adjust.
        </p>
      </section>

      <section className="card">
        <h2>Training program</h2>
        <div className="program-list">
          {PROGRAMS.map((pr) => (
            <button
              key={pr.id}
              className={`program ${pr.id === state.programId ? 'on' : ''}`}
              disabled={!!state.draft}
              onClick={() => update((s) => ({ ...s, programId: pr.id }))}
            >
              <b>{pr.name}</b>
              <span className="muted small">{pr.description}</span>
            </button>
          ))}
        </div>
        {state.draft && <p className="muted small">Finish or cancel the current workout to switch programs.</p>}
      </section>

      <section className="card">
        <h2>Current weights</h2>
        <p className="muted small">Set starting weights that suit you. The app updates them after each workout.</p>
        <ul className="ex-list">
          {exerciseIds.map((id) => {
            const ex = EXERCISE_MAP[id]
            return (
              <li key={id}>
                <span>
                  {ex.name} <span className="muted small">(+{ex.increment}kg per step)</span>
                </span>
                <input
                  className="mini"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={currentWeight(ex, state.progress)}
                  onChange={(e) =>
                    update((s) => ({ ...s, progress: { ...s.progress, [id]: { weight: num(e.target.value), stalls: s.progress[id]?.stalls ?? 0 } } }))
                  }
                />
              </li>
            )
          })}
        </ul>
      </section>

      <section className="card">
        <h2>Data</h2>
        <p className="muted small">Back up your data to move devices or avoid losing it.</p>
        <div className="row gap wrap">
          <button className="btn" onClick={exportData}>
            Back up (copy)
          </button>
          <label className="btn">
            Import from file
            <input id="import-file" type="file" accept="application/json,.json,.txt" hidden onChange={(e) => e.target.files?.[0]?.text().then(importText)} />
          </label>
          <ConfirmButton className="btn danger" confirmLabel="Tap again to delete everything" onConfirm={() => replace(DEFAULT_STATE)}>
            Delete all
          </ConfirmButton>
        </div>
        <textarea
          id="backup-text"
          className="backup"
          rows={3}
          placeholder="Or paste backup data here…"
          value={backup}
          onChange={(e) => setBackup(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        {backup && !message.startsWith('Data copied') && (
          <button className="btn primary" onClick={() => importText(backup)}>
            Restore from pasted data
          </button>
        )}
        {message && <p className="small">{message}</p>}
      </section>
    </div>
  )
}
