import { useState } from 'react'
import ConfirmButton from './ConfirmButton'
import { EXERCISE_MAP, PROGRAMS, PROGRAM_MAP } from '../data/programs'
import { ACTIVITY_LEVELS, computeTargets, GOAL_LABEL } from '../lib/nutrition'
import { currentWeight } from '../lib/progression'
import { DEFAULT_STATE, type Update } from '../lib/store'
import { shareOrSave } from '../lib/story'
import type { AppState, Goal, Profile } from '../types'
import type { Run } from '../lib/run'
import { cloudInfo, useSyncStatus } from '../lib/cloud'
import { sendCode, signOut, supabaseConfigured, useAuth, verifyCode } from '../lib/supabase'
import { connectGithub, DATA_BRANCH, DEFAULT_REPO, getGhConfig, setGhConfig } from '../lib/github'

export default function SettingsTab({
  state,
  update,
  replace,
  runs,
  setRuns,
}: {
  state: AppState
  update: Update
  replace: (s: AppState) => void
  runs: Run[]
  setRuns: (fn: (rs: Run[]) => Run[]) => void
}) {
  const p = state.profile
  const t = computeTargets(p)
  const setProfile = (patch: Partial<Profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
  const num = (v: string) => Number(v) || 0

  const program = PROGRAM_MAP[state.programId]
  const exerciseIds = [...new Set(program.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]

  const [backup, setBackup] = useState('')
  const [message, setMessage] = useState('')

  const exportData = () => {
    // gồm cả buổi chạy (lưu riêng) để chuyển dữ liệu đầy đủ giữa các máy / link
    const json = JSON.stringify({ ...state, draft: null, runs })
    setBackup(json)
    navigator.clipboard
      ?.writeText(json)
      .then(() => setMessage('Data copied. Paste it into a note to keep it safe.'))
      .catch(() => setMessage('Couldn’t copy automatically — select the text below and copy it.'))
  }

  /** Tải về 1 file .json chứa toàn bộ dữ liệu (để chuyển máy / đưa cho phiên Claude khác đọc) */
  const downloadBackup = async () => {
    const data = { exportedAt: new Date().toISOString(), app: 'gym-plan', ...state, draft: null, runs }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const res = await shareOrSave(blob, `gym-plan-backup-${new Date().toISOString().slice(0, 10)}.json`)
    setMessage(
      res === 'saved' ? 'Backup file saved.' : res === 'shared' ? 'Backup file ready — choose where to save it.' : res === 'cancelled' ? '' : 'Couldn’t save the file here. Use “Back up (copy)” instead.',
    )
  }

  const importText = (txt: string) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { runs: importedRuns, exportedAt, app, ...data } = JSON.parse(txt) as AppState & { runs?: Run[]; exportedAt?: string; app?: string }
      if (data.version !== 1 || !Array.isArray(data.logs)) throw new Error('bad')
      replace({ ...DEFAULT_STATE, ...data })
      if (Array.isArray(importedRuns)) {
        // gộp, không trùng id
        setRuns((rs) => {
          const ids = new Set(rs.map((r) => r.id))
          return [...rs, ...importedRuns.filter((r) => !ids.has(r.id))].sort((a, b) => b.startedAt - a.startedAt)
        })
      }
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

      <GithubCard />
      {!getGhConfig() && <AccountCard />}

      <section className="card">
        <h2>Data</h2>
        <p className="muted small">Back up your data to move devices or avoid losing it.</p>
        <div className="row gap wrap">
          <button className="btn primary" onClick={() => void downloadBackup()}>
            Download backup file
          </button>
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

/** Đăng nhập bằng mã email để đồng bộ bản web (chỉ hiện khi đã cấu hình Supabase) */
function AccountCard() {
  const { session, ready } = useAuth()
  const { status } = useSyncStatus()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  if (!supabaseConfigured || !ready) return null

  if (session) {
    return (
      <section className="card">
        <h2>Account & sync</h2>
        <p className="small">
          Signed in as <b>{session.user.email}</b>
        </p>
        {cloudInfo.notMember ? (
          <p className="small warn-text">This email isn’t on the allowed list, so nothing is synced. Add it to the members table in Supabase.</p>
        ) : (
          <p className="small muted">
            {status === 'synced' ? 'Your data is synced across devices.' : status === 'error' ? 'Sync failed — check your connection.' : 'Syncing…'}
          </p>
        )}
        <button className="btn ghost small left" onClick={() => void signOut()}>
          Sign out
        </button>
      </section>
    )
  }

  const submitEmail = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setMsg('Enter a valid email address.')
      return
    }
    setBusy(true)
    setMsg('')
    const err = await sendCode(email.trim())
    setBusy(false)
    if (err) setMsg(err)
    else {
      setStep('code')
      setMsg('We emailed you a 6-digit code.')
    }
  }

  const submitCode = async () => {
    setBusy(true)
    setMsg('')
    const err = await verifyCode(email.trim(), code)
    setBusy(false)
    if (err) setMsg('That code didn’t work. Check it or request a new one.')
    else location.reload()
  }

  return (
    <section className="card">
      <h2>Account & sync</h2>
      <p className="muted small">Sign in to keep your data in sync across your devices and with people you share the app with.</p>
      {step === 'email' ? (
        <>
          <input id="auth-email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn primary" disabled={busy} onClick={() => void submitEmail()}>
            {busy ? 'Sending…' : 'Send sign-in code'}
          </button>
        </>
      ) : (
        <>
          <input
            id="auth-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
          />
          <div className="row gap">
            <button className="btn ghost grow" onClick={() => setStep('email')}>
              Change email
            </button>
            <button className="btn primary grow" disabled={busy || code.length < 6} onClick={() => void submitCode()}>
              {busy ? 'Checking…' : 'Sign in'}
            </button>
          </div>
        </>
      )}
      {msg && <p className="small">{msg}</p>}
    </section>
  )
}

/** Đồng bộ dữ liệu lên GitHub bằng mã truy cập (chỉ ở bản web; trong Claude dùng kho của Claude) */
function GithubCard() {
  const inClaude = !!(window as unknown as { claude?: unknown }).claude
  const cfg = getGhConfig()
  const { status } = useSyncStatus()
  const [token, setToken] = useState('')
  const [repo, setRepo] = useState(DEFAULT_REPO)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  if (inClaude) return null

  if (cfg) {
    return (
      <section className="card">
        <h2>GitHub sync</h2>
        <p className="small">
          Saving to <b>{cfg.repo}</b> · branch <b>{cfg.branch}</b> · folder <b>gym-data/</b>
        </p>
        <p className="small muted">
          {status === 'synced' ? 'Your data is saved on GitHub. Open the app on another device and connect the same way to see it.' : status === 'error' ? 'Couldn’t save to GitHub — check your connection or token.' : 'Syncing…'}
        </p>
        <ConfirmButton
          className="btn ghost small left"
          confirmLabel="Tap again to disconnect"
          onConfirm={() => {
            setGhConfig(null)
            location.reload()
          }}
        >
          Disconnect this device
        </ConfirmButton>
      </section>
    )
  }

  const connect = async () => {
    const c = { token: token.trim(), repo: repo.trim(), branch: DATA_BRANCH }
    if (!c.token) return setMsg('Paste your GitHub token first.')
    setBusy(true)
    setMsg('')
    const err = await connectGithub(c)
    setBusy(false)
    if (err) return setMsg(err)
    setGhConfig(c)
    location.reload()
  }

  return (
    <section className="card">
      <h2>GitHub sync</h2>
      <p className="muted small">
        Save all your data (workouts, food, body weight, runs) to your GitHub repo and use it on any device. Create a token once:{' '}
        <a className="link" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">
          new fine-grained token
        </a>{' '}
        → Repository access: <b>Only select repositories → {repo || DEFAULT_REPO}</b> → Permissions: <b>Contents: Read and write</b> → Generate.
      </p>
      <input id="gh-token" type="password" autoComplete="off" placeholder="github_pat_…" value={token} onChange={(e) => setToken(e.target.value)} />
      <input id="gh-repo" placeholder="owner/repo" value={repo} onChange={(e) => setRepo(e.target.value)} />
      <button className="btn primary" disabled={busy} onClick={() => void connect()}>
        {busy ? 'Connecting…' : 'Connect'}
      </button>
      {msg && <p className="small warn-text">{msg}</p>}
      <p className="muted small">The token is stored only on this device. Data goes to the “{DATA_BRANCH}” branch, so it won’t redeploy the app.</p>
    </section>
  )
}
