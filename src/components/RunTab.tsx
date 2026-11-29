import { useEffect, useMemo, useState } from 'react'
import { addDays, startOfWeek, toISODate, today } from '../lib/date'
import {
  currentPace,
  defaultTitle,
  estimateKcal,
  estimateSteps,
  formatDuration,
  formatKm,
  formatPace,
  paceSecPerKm,
  parseGpx,
  splits,
  thinPoints,
  totalDistance,
  type Run,
} from '../lib/run'
import { useCloudSync } from '../lib/cloud'
import { renderStory, shareOrSave, type StoryVariant } from '../lib/story'
import { elapsedOf, useRunRecorder, type GpsState } from '../lib/useRunRecorder'
import ConfirmButton from './ConfirmButton'
import { IconPlay } from './Icons'
import RouteMap from './RouteMap'

const RUNS_KEY = 'gymplan:runs:v1'
const inFrame = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()

function loadRuns(): Run[] {
  try {
    const raw = localStorage.getItem(RUNS_KEY)
    return raw ? (JSON.parse(raw) as Run[]) : []
  } catch {
    return []
  }
}

export function useRuns() {
  const [runs, setRuns] = useState<Run[]>(loadRuns)
  useEffect(() => {
    try {
      localStorage.setItem(RUNS_KEY, JSON.stringify(runs))
    } catch {
      /* đầy bộ nhớ */
    }
  }, [runs])
  // Mỗi buổi chạy một document riêng trên Claude
  useCloudSync(
    'runs',
    runs,
    setRuns,
    (rs) => Object.fromEntries(rs.map((r) => [`r-${r.id}`, r as unknown as Record<string, unknown>])),
    (c) => (Object.values(c) as unknown as Run[]).sort((a, b) => b.startedAt - a.startedAt),
    (rs) => rs.length === 0,
  )
  return [runs, setRuns] as const
}

const runDay = (r: Run) => toISODate(new Date(r.startedAt))
function fmtWhen(ts: number) {
  const d = new Date(ts)
  const iso = toISODate(d)
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  if (iso === today()) return `Today, ${hm}`
  if (iso === addDays(today(), -1)) return `Yesterday, ${hm}`
  return `${d.getDate()}/${d.getMonth() + 1}, ${hm}`
}

/** Chiều cao, cân nặng lấy (chỉ đọc) từ phần Cài đặt để ước tính bước & calo */
export default function RunTab({
  body,
  runs,
  setRuns,
}: {
  body: { weightKg: number; heightCm: number }
  runs: Run[]
  setRuns: (fn: (rs: Run[]) => Run[]) => void
}) {
  const rec = useRunRecorder()
  const [openId, setOpenId] = useState<string | null>(null)
  const [importMsg, setImportMsg] = useState('')

  const open = runs.find((r) => r.id === openId) ?? null

  if (rec.draft) {
    return (
      <Recording
        rec={rec}
        body={body}
        onSaved={(run) => {
          setRuns((rs) => [run, ...rs])
          setOpenId(run.id)
        }}
      />
    )
  }

  if (open) {
    return (
      <RunDetail
        run={open}
        onBack={() => setOpenId(null)}
        onRename={(title) => setRuns((rs) => rs.map((r) => (r.id === open.id ? { ...r, title } : r)))}
        onDelete={() => {
          setRuns((rs) => rs.filter((r) => r.id !== open.id))
          setOpenId(null)
        }}
      />
    )
  }

  const weekStart = startOfWeek(today())
  const week = runs.filter((r) => runDay(r) >= weekStart)
  const weekKm = week.reduce((s, r) => s + r.distanceM, 0) / 1000
  const totalKm = runs.reduce((s, r) => s + r.distanceM, 0) / 1000
  const best = runs.filter((r) => r.distanceM >= 1000).map((r) => paceSecPerKm(r.distanceM, r.durationMs)!)

  const importGpx = async (file: File) => {
    const parsed = parseGpx(await file.text())
    if (!parsed) {
      setImportMsg('This GPX file has no valid track.')
      return
    }
    const distanceM = totalDistance(parsed.points)
    const durationMs = parsed.points[parsed.points.length - 1][2]
    const run: Run = {
      id: Math.random().toString(36).slice(2, 10) + parsed.startedAt.toString(36),
      title: parsed.name || defaultTitle(parsed.startedAt),
      startedAt: parsed.startedAt,
      durationMs,
      distanceM,
      steps: estimateSteps(distanceM, durationMs, body.heightCm),
      stepsEstimated: true,
      kcal: estimateKcal(distanceM, durationMs, body.weightKg),
      points: thinPoints(parsed.points),
      source: 'gpx',
    }
    setRuns((rs) => [run, ...rs].sort((a, b) => b.startedAt - a.startedAt))
    setImportMsg('')
    setOpenId(run.id)
  }

  return (
    <div className="stack">
      <header className="page-head">
        <h1 className="display">Running</h1>
        <p className="muted">Record your route with GPS, track distance, pace and steps, and make story images.</p>
      </header>

      {inFrame && (
        <section className="card frame-note">
          <b>GPS doesn’t work in this viewer</b>
          <p className="small muted">
            This page is embedded, so the browser blocks Location and motion sensors. Open the app directly in your phone’s browser to record runs. You can still view history, import GPX and make story images here.
          </p>
        </section>
      )}

      <section className="run-start">
        <button className="start-orb" onClick={() => void rec.start()}>
          <IconPlay size={30} />
          <span>Start</span>
        </button>
        <p className="muted small center">Keep the screen on while running. Allow Location and Motion when your browser asks.</p>
      </section>

      <div className="stats">
        <div className="stat">
          <b>{weekKm.toFixed(1)}</b>
          <span>km this week</span>
        </div>
        <div className="stat">
          <b>{week.length}</b>
          <span>runs this week</span>
        </div>
        <div className="stat">
          <b>{best.length ? formatPace(Math.min(...best)) : '–'}</b>
          <span>best pace</span>
        </div>
      </div>

      <section className="stack-sm">
        <div className="row between">
          <h2>Runs</h2>
          <span className="muted small num">{totalKm.toFixed(1)} km total</span>
        </div>
        {runs.length === 0 && <p className="muted small">No runs yet. Tap Start when you head out, or import a GPX file from Strava/Garmin.</p>}
        {runs.map((r) => (
          <button key={r.id} className="run-item" onClick={() => setOpenId(r.id)}>
            <RouteMap points={r.points} width={120} height={90} tiles={false} className="mini" />
            <span className="ri-main">
              <span className="ri-when small muted">{fmtWhen(r.startedAt)}</span>
              <b>{r.title}</b>
              <span className="ri-stats num">
                <span>
                  <b>{formatKm(r.distanceM)}</b> km
                </span>
                <span>{formatPace(paceSecPerKm(r.distanceM, r.durationMs))} /km</span>
                <span>{formatDuration(r.durationMs)}</span>
              </span>
            </span>
          </button>
        ))}
        <label className="btn ghost small left">
          Import GPX file
          <input id="gpx-file" type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml" hidden onChange={(e) => e.target.files?.[0] && void importGpx(e.target.files[0])} />
        </label>
        {importMsg && <p className="small warn-text">{importMsg}</p>}
      </section>
    </div>
  )
}

function GpsPill({ gps }: { gps: GpsState }) {
  const map = {
    waiting: ['wait', 'Finding GPS…'],
    ok: ['ok', 'GPS good'],
    weak: ['weak', 'GPS weak'],
    error: ['err', 'GPS error'],
  } as const
  const [cls, label] = map[gps.kind]
  return (
    <span className={`gps-pill ${cls}`}>
      <i /> {label}
      {(gps.kind === 'ok' || gps.kind === 'weak') && <span className="num"> ±{Math.round(gps.accuracy)}m</span>}
    </span>
  )
}

function Recording({ rec, body, onSaved }: { rec: ReturnType<typeof useRunRecorder>; body: { weightKg: number; heightCm: number }; onSaved: (r: Run) => void }) {
  const d = rec.draft!
  const elapsed = elapsedOf(d)
  const dist = totalDistance(d.points)
  const avg = paceSecPerKm(dist, elapsed)
  const now = currentPace(d.points)
  const steps = d.motion && d.steps > 0 ? d.steps : estimateSteps(dist, elapsed, body.heightCm)
  const paused = d.status === 'paused'

  return (
    <div className="stack run-live">
      <div className="row between">
        <span className={`live-tag ${paused ? 'paused' : ''}`}>{paused ? 'Paused' : '● Recording'}</span>
        <GpsPill gps={rec.gps} />
      </div>
      {rec.gps.kind === 'error' && <p className="small warn-text">{rec.gps.message}</p>}

      <div className="big-dist">
        <span className="num">{formatKm(dist)}</span>
        <small>km</small>
      </div>

      <div className="live-grid">
        <div>
          <span className="eyebrow">Time</span>
          <b className="num">{formatDuration(elapsed)}</b>
        </div>
        <div>
          <span className="eyebrow">Current pace</span>
          <b className="num">{formatPace(now)}</b>
        </div>
        <div>
          <span className="eyebrow">Pace TB</span>
          <b className="num">{formatPace(avg)}</b>
        </div>
        <div>
          <span className="eyebrow">Steps{d.motion ? '' : ' (est.)'}</span>
          <b className="num">{steps.toLocaleString('en-US')}</b>
        </div>
      </div>

      <RouteMap points={d.points} width={360} height={240} live />

      <div className="run-controls">
        {paused ? (
          <>
            <button className="ctrl resume" onClick={rec.resume}>
              Resume
            </button>
            <button
              className="ctrl finish"
              onClick={() => {
                const run = rec.finish(body)
                if (run) onSaved(run)
              }}
            >
              Finish
            </button>
          </>
        ) : (
          <button className="ctrl pause" onClick={rec.pause}>
            Pause
          </button>
        )}
      </div>
      {paused && (
        <ConfirmButton className="btn ghost small" confirmLabel="Tap again to discard" onConfirm={rec.discard}>
          Discard
        </ConfirmButton>
      )}
    </div>
  )
}

function RunDetail({ run, onBack, onRename, onDelete }: { run: Run; onBack: () => void; onRename: (t: string) => void; onDelete: () => void }) {
  const sp = useMemo(() => splits(run.points), [run.points])
  const pace = paceSecPerKm(run.distanceM, run.durationMs)
  const [preview, setPreview] = useState<{ variant: StoryVariant; url: string; blob: Blob } | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const maxSplit = Math.max(...sp, 1)

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url)
    },
    [preview],
  )

  const [photo, setPhoto] = useState<{ img: HTMLImageElement; name: string } | null>(null)

  const loadPhoto = (file: File) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setPhoto({ img, name: file.name })
      void makeStory('overlay', img)
    }
    img.onerror = () => setMsg('Couldn’t read this image. Try another JPG or PNG.')
    img.src = url
  }

  const makeStory = async (variant: StoryVariant, img: HTMLImageElement | null = variant === 'overlay' ? (photo?.img ?? null) : null) => {
    setBusy(true)
    setMsg('')
    try {
      const blob = await renderStory(run, variant, img ?? undefined)
      setPreview({ variant, blob, url: URL.createObjectURL(blob) })
    } finally {
      setBusy(false)
    }
  }

  const share = async () => {
    if (!preview) return
    const name = `chay-${toISODate(new Date(run.startedAt))}-${preview.variant === 'overlay' ? (photo ? 'anh' : 'trong-suot') : preview.variant}.png`
    const res = await shareOrSave(preview.blob, name)
    setMsg(
      res === 'shared'
        ? 'Share sheet opened.'
        : res === 'saved'
          ? 'Image saved. Open Instagram → Story → pick the saved image.'
          : res === 'cancelled'
            ? ''
            : 'Couldn’t save here. Long-press the preview to save it.',
    )
  }

  return (
    <div className="stack">
      <div className="row between">
        <button className="btn ghost small" onClick={onBack}>
          ‹ All runs
        </button>
        <span className="muted small">{fmtWhen(run.startedAt)}</span>
      </div>
      <input id="run-title" className="title-input" value={run.title} onChange={(e) => onRename(e.target.value)} aria-label="Run name" />

      <RouteMap points={run.points} width={360} height={300} className="detail" />

      <div className="detail-grid">
        <div>
          <span className="eyebrow">Distance</span>
          <b className="num">
            {formatKm(run.distanceM)} <small>km</small>
          </b>
        </div>
        <div>
          <span className="eyebrow">Pace</span>
          <b className="num">
            {formatPace(pace)} <small>/km</small>
          </b>
        </div>
        <div>
          <span className="eyebrow">Time</span>
          <b className="num">{formatDuration(run.durationMs)}</b>
        </div>
        <div>
          <span className="eyebrow">Steps{run.stepsEstimated ? ' (est.)' : ''}</span>
          <b className="num">{run.steps.toLocaleString('en-US')}</b>
        </div>
        <div>
          <span className="eyebrow">Calo</span>
          <b className="num">
            {run.kcal} <small>kcal</small>
          </b>
        </div>
        <div>
          <span className="eyebrow">Cadence</span>
          <b className="num">
            {run.durationMs > 0 ? Math.round(run.steps / (run.durationMs / 60000)) : 0} <small>spm</small>
          </b>
        </div>
      </div>

      {sp.length > 0 && (
        <section className="card">
          <h2>Splits</h2>
          <ul className="splits">
            {sp.map((ms, i) => (
              <li key={i}>
                <span className="num">{i + 1}</span>
                <div className="sbar">
                  <div style={{ width: `${(ms / maxSplit) * 100}%` }} />
                </div>
                <span className="num">{formatPace(ms / 1000)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2>Story image</h2>
        <p className="muted small">
          1080×1920 portrait. <b>Strava style</b> is a transparent PNG (white route + Run · Pace · Time) to place on any photo, or tap “Add to photo” to compose it here.
        </p>
        <div className="seg">
          <button className={preview?.variant === 'overlay' ? 'on' : ''} disabled={busy} onClick={() => void makeStory('overlay')}>
            Strava style
          </button>
          <button className={preview?.variant === 'dark' ? 'on' : ''} disabled={busy} onClick={() => void makeStory('dark')}>
            Dark
          </button>
          <button className={preview?.variant === 'sticker' ? 'on' : ''} disabled={busy} onClick={() => void makeStory('sticker')}>
            Lime sticker
          </button>
        </div>
        <div className="row gap wrap">
          <label className="btn small">
            {photo ? 'Change photo' : 'Add to photo…'}
            <input id="story-photo" type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && loadPhoto(e.target.files[0])} />
          </label>
          {photo && (
            <button
              className="btn ghost small"
              onClick={() => {
                setPhoto(null)
                void makeStory('overlay', null)
              }}
            >
              Remove photo (transparent PNG)
            </button>
          )}
        </div>
        {preview && (
          <>
            <div className={`story-preview ${preview.variant === 'overlay' && !photo ? 'sticker' : preview.variant}`}>
              <img src={preview.url} alt="Story image preview" />
            </div>
            <button className="btn-start" onClick={() => void share()}>
              Share / Save image
            </button>
          </>
        )}
        {msg && <p className="small">{msg}</p>}
      </section>

      <ConfirmButton className="btn danger small left" confirmLabel="Tap again to delete" onConfirm={onDelete}>
        Delete run
      </ConfirmButton>
    </div>
  )
}
