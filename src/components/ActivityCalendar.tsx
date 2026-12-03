import { useMemo, useState } from 'react'
import { addDays, formatDate, startOfWeek, toISODate, today } from '../lib/date'
import { formatKm, type Run } from '../lib/run'
import { PROGRAM_MAP } from '../data/programs'
import type { Program, ProgressState, SessionLog } from '../types'
import { quickLog, retime, sortLogs } from '../lib/logs'
import { weekSchedule } from './PlanOverview'
import { dayMinutes } from './WorkoutTab'
import ConfirmButton from './ConfirmButton'

/** Tên buổi theo chương trình hiện tại (lịch sử cũ có thể lưu tên tiếng Việt) */
export function sessionName(l: SessionLog): string {
  return PROGRAM_MAP[l.programId]?.days.find((d) => d.id === l.dayId)?.name ?? l.dayName
}

const WEEKS = 20
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

interface DayInfo {
  sessions: SessionLog[]
  runs: Run[]
  sets: number
  km: number
  /** tổng phút tập (gym + chạy) */
  minutes: number
}

/** Mức đậm của ô theo tổng thời gian tập trong ngày: 0 nghỉ · 1 dưới 1 tiếng · 2 từ 1 tiếng · 3 từ 1 tiếng rưỡi */
export function dayLevel(d: DayInfo | undefined): 0 | 1 | 2 | 3 {
  if (!d || (d.sessions.length === 0 && d.runs.length === 0)) return 0
  if (d.minutes >= 90) return 3
  if (d.minutes >= 60) return 2
  return 1
}

/** Thời lượng một buổi gym (phút); thiếu giờ bắt đầu/kết thúc thì ước tính ~3 phút/set */
export function sessionMinutes(l: SessionLog, doneSets: number): number {
  const m = (l.finishedAt - l.startedAt) / 60000
  return m > 0 && m < 6 * 60 ? m : doneSets * 3
}

export function formatMinutes(min: number): string {
  const m = Math.round(min)
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`
}

export function buildDays(logs: SessionLog[], runs: Run[]): Map<string, DayInfo> {
  const map = new Map<string, DayInfo>()
  const get = (date: string) => {
    let d = map.get(date)
    if (!d) map.set(date, (d = { sessions: [], runs: [], sets: 0, km: 0, minutes: 0 }))
    return d
  }
  for (const l of logs) {
    const sets = l.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)
    if (sets === 0) continue
    const d = get(l.date)
    d.sessions.push(l)
    d.sets += sets
    d.minutes += sessionMinutes(l, sets)
  }
  for (const r of runs) {
    const d = get(toISODate(new Date(r.startedAt)))
    d.runs.push(r)
    d.km += r.distanceM / 1000
    d.minutes += r.durationMs / 60000
  }
  return map
}

/** Số tuần liên tiếp (tính đến tuần trước, cộng tuần này nếu đã đạt) đạt mục tiêu số buổi */
/**
 * Cột đầu của bảng ô vuông: tuần có hoạt động đầu tiên (hoặc đầu tháng này nếu sớm hơn),
 * để người mới thấy bảng bắt đầu từ bên trái. Lịch sử dài hơn WEEKS tuần thì trượt cho tuần này nằm ở cột cuối.
 */
export function heatmapStart(days: Map<string, unknown>, now = today()): string {
  const thisWeek = startOfWeek(now)
  const first = [...days.keys()].sort()[0]
  const monthStart = `${now.slice(0, 7)}-01`
  const anchor = startOfWeek(first && first < monthStart ? first : monthStart)
  const latest = addDays(thisWeek, -(WEEKS - 1) * 7)
  return anchor < latest ? latest : anchor
}

/** Số ngày tập tối thiểu mỗi tuần để giữ streak */
export const STREAK_DAYS = 4

export function weekStreak(days: Map<string, DayInfo>, target: number, now = today()): number {
  const count = (weekStart: string) => {
    let n = 0
    for (let i = 0; i < 7; i++) if (dayLevel(days.get(addDays(weekStart, i))) > 0) n++
    return n
  }
  let ws = startOfWeek(now)
  let streak = count(ws) >= target ? 1 : 0
  for (;;) {
    ws = addDays(ws, -7)
    if (count(ws) >= target) streak++
    else break
  }
  return streak
}

export default function ActivityCalendar({
  logs,
  runs,
  target,
  program,
  trainingDays,
  progress,
  onLogs,
}: {
  logs: SessionLog[]
  runs: Run[]
  target: number
  program: Program
  trainingDays: number[]
  progress: Record<string, ProgressState>
  /** sửa danh sách buổi tập (tích tay / đổi ngày / xoá) */
  onLogs: (fn: (logs: SessionLog[]) => SessionLog[]) => void
}) {
  const days = useMemo(() => buildDays(logs, runs), [logs, runs])
  const now = today()
  const thisWeek = startOfWeek(now)
  const gridStart = heatmapStart(days, now)

  const [month, setMonth] = useState(() => now.slice(0, 7))
  const [picked, setPicked] = useState<string | null>(null)

  const weekCount = DOW.reduce((n, _, i) => n + (dayLevel(days.get(addDays(thisWeek, i))) > 0 ? 1 : 0), 0)
  // streak: tuần có ít nhất 4 ngày tập (hoặc số ngày trong lịch nếu lịch ít hơn 4)
  const streakTarget = Math.max(1, Math.min(STREAK_DAYS, target))
  const streak = weekStreak(days, streakTarget, now)
  const toKeep = Math.max(0, streakTarget - weekCount)
  const monthDays = [...days.keys()].filter((d) => d.startsWith(month) && dayLevel(days.get(d)) > 0).length

  // nhãn tháng phía trên cột đầu tiên của mỗi tháng
  const monthLabels: { col: number; label: string }[] = []
  // gắn nhãn tháng vào cột (tuần) chứa ngày mùng 1 của tháng đó
  for (let w = 0; w < WEEKS; w++) {
    for (let i = 0; i < 7; i++) {
      const d = addDays(gridStart, w * 7 + i)
      if (d.slice(8) === '01') monthLabels.push({ col: w, label: MONTHS[Number(d.slice(5, 7)) - 1] })
    }
  }

  // lịch tháng
  const [y, m] = month.split('-').map(Number)
  const first = `${month}-01`
  const calStart = startOfWeek(first)
  const daysInMonth = new Date(y, m, 0).getDate()
  const lastDay = `${month}-${String(daysInMonth).padStart(2, '0')}`
  const cells: string[] = []
  for (let d = calStart; d <= lastDay || cells.length % 7 !== 0; d = addDays(d, 1)) cells.push(d)
  const shiftMonth = (delta: number) => {
    const dt = new Date(y, m - 1 + delta, 1)
    setMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`)
    setPicked(null)
  }
  const info = picked ? days.get(picked) : undefined

  return (
    <section className="card activity">
      <div className="row between">
        <div>
          <h2>Training calendar</h2>
          <p className="muted small">Days with a gym session or a run</p>
        </div>
      </div>

      <div className="heat-wrap">
        <div className="heat-months" style={{ gridTemplateColumns: `repeat(${WEEKS}, 1fr)` }}>
          {monthLabels.map((ml) => (
            <span
              key={ml.col}
              // nhãn sát mép phải: canh phải để không bị cắt
              style={ml.col + 3 > WEEKS ? { gridColumn: `${WEEKS - 2} / span 3`, textAlign: 'right' } : { gridColumn: `${ml.col + 1} / span 3` }}
            >
              {ml.label}
            </span>
          ))}
        </div>
        <div className="heat" style={{ gridTemplateColumns: `repeat(${WEEKS}, 1fr)` }} role="img" aria-label={`Last ${WEEKS} weeks`}>
          {Array.from({ length: WEEKS * 7 }, (_, i) => {
            const w = Math.floor(i / 7)
            const dIdx = i % 7
            const date = addDays(gridStart, w * 7 + dIdx)
            const future = date > now
            const lv = dayLevel(days.get(date))
            return (
              <button
                key={date}
                className={`hc l${lv} ${future ? 'future' : ''} ${date === now ? 'today' : ''} ${date === picked ? 'picked' : ''}`}
                style={{ gridColumn: w + 1, gridRow: dIdx + 1 }}
                disabled={future}
                title={date}
                aria-label={`${date}${lv ? ': trained' : ': rest'}`}
                onClick={() => {
                  setPicked(date)
                  setMonth(date.slice(0, 7))
                }}
              />
            )
          })}
        </div>
      </div>

      <div className="chips">
        <span className="chip-stat">
          <b className="num">
            {weekCount}/{target}
          </b>{' '}
          sessions this week
        </span>
        <span className="chip-stat">
          🔥 <b className="num">{streak}</b>-week streak <span className="muted">({streakTarget}+ days/week)</span>
          {toKeep > 0 && (
            <span className="muted">
              {' '}
              · {toKeep} more this week
            </span>
          )}
        </span>
        <span className="chip-stat">
          <b className="num">{monthDays}</b> training day{monthDays === 1 ? "" : "s"} in {MONTHS_LONG[m - 1]}
        </span>
      </div>

      <div className="cal">
        <div className="cal-head">
          {DOW.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="cal-grid">
          {cells.map((d) => {
            const inMonth = d.startsWith(month)
            const di = days.get(d)
            const lv = dayLevel(di)
            return (
              <button
                key={d}
                className={`cd ${inMonth ? '' : 'out'} ${lv ? 'active' : ''} ${d === now ? 'today' : ''} ${d === picked ? 'picked' : ''}`}
                onClick={() => setPicked(d)}
                aria-label={`Day ${Number(d.slice(8))}${lv ? ', trained' : ''}`}
              >
                <span className="num">{Number(d.slice(8))}</span>
                <span className="cd-dots">
                  {di && di.sessions.length > 0 && <i className="g" />}
                  {di && di.runs.length > 0 && <i className="r" />}
                </span>
              </button>
            )
          })}
        </div>
        <div className="cal-nav">
          <span className="cal-month">
            {MONTHS_LONG[m - 1]} {y}
          </span>
          <div className="row gap">
            <button className="btn round small-round" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              ‹
            </button>
            <button className="btn round small-round" onClick={() => shiftMonth(1)} aria-label="Next month" disabled={month >= now.slice(0, 7)}>
              ›
            </button>
          </div>
        </div>
      </div>

      {picked && (
        <DayDetail
          key={picked}
          date={picked}
          info={info}
          program={program}
          trainingDays={trainingDays}
          progress={progress}
          onLogs={onLogs}
          onMoved={(d) => {
            setPicked(d)
            setMonth(d.slice(0, 7))
          }}
        />
      )}

      <div className="legend-row small muted">
        <span>
          <i className="g" /> Gym
        </span>
        <span>
          <i className="r" /> Run
        </span>
        <span className="heat-scale">
          <i className="hc l1" /> &lt;1h <i className="hc l2" /> 1h <i className="hc l3" /> 1h30+
        </span>
      </div>
    </section>
  )
}

/** Chi tiết một ngày: xem, tích tay "đã tập", đổi ngày / thời lượng, xoá */
function DayDetail({
  date,
  info,
  program,
  trainingDays,
  progress,
  onLogs,
  onMoved,
}: {
  date: string
  info: DayInfo | undefined
  program: Program
  trainingDays: number[]
  progress: Record<string, ProgressState>
  onLogs: (fn: (logs: SessionLog[]) => SessionLog[]) => void
  onMoved: (date: string) => void
}) {
  const dow = (new Date(`${date}T12:00:00`).getDay() + 6) % 7
  const scheduled = weekSchedule(program, trainingDays)[dow]
  const [adding, setAdding] = useState<{ dayId: string; minutes: string } | null>(null)
  const [editing, setEditing] = useState<{ id: string; date: string; minutes: string } | null>(null)
  const future = date > today()
  const doneSets = (s: SessionLog) => s.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0)

  const startAdd = () => {
    const d = scheduled ?? program.days[0]
    setAdding({ dayId: d.id, minutes: String(dayMinutes(d)) })
  }
  const saveAdd = () => {
    if (!adding) return
    const d = program.days.find((x) => x.id === adding.dayId) ?? program.days[0]
    onLogs((ls) => sortLogs([...ls, quickLog(program, d, date, Number(adding.minutes) || dayMinutes(d), progress)]))
    setAdding(null)
  }
  const saveEdit = () => {
    if (!editing) return
    onLogs((ls) => sortLogs(ls.map((l) => (l.id === editing.id ? retime(l, editing.date, Number(editing.minutes) || 1) : l))))
    if (editing.date !== date) onMoved(editing.date)
    setEditing(null)
  }

  return (
    <div className="day-detail">
      <b>
        {formatDate(date)}, {date.slice(0, 4)}
        {info && dayLevel(info) > 0 && <span className="muted"> · {formatMinutes(info.minutes)} total</span>}
      </b>
      {(!info || dayLevel(info) === 0) && <span className="muted small">{future ? 'Upcoming' : 'Rest day'}</span>}
      {info && dayLevel(info) > 0 && (
        <ul>
          {info.sessions.map((s) => (
            <li key={s.id}>
              <div className="dd-row">
                <span>
                  <i className="g" /> {sessionName(s)} · {doneSets(s)} sets · {formatMinutes(sessionMinutes(s, doneSets(s)))}
                </span>
                <span className="row gap">
                  <button className="btn ghost tiny wide" onClick={() => setEditing({ id: s.id, date: s.date, minutes: String(Math.round(sessionMinutes(s, doneSets(s)))) })}>
                    Edit
                  </button>
                  <ConfirmButton className="btn ghost tiny" confirmLabel="Delete" ariaLabel="Delete workout" onConfirm={() => onLogs((ls) => ls.filter((l) => l.id !== s.id))}>
                    ✕
                  </ConfirmButton>
                </span>
              </div>
              {editing?.id === s.id && (
                <div className="log-edit">
                  <label>
                    <span className="small muted">Date</span>
                    <input id={`cal-date-${s.id}`} type="date" max={today()} value={editing.date} onChange={(e) => e.target.value && setEditing({ ...editing, date: e.target.value })} />
                  </label>
                  <label>
                    <span className="small muted">Duration (min)</span>
                    <input id={`cal-min-${s.id}`} type="number" inputMode="numeric" min={1} value={editing.minutes} onChange={(e) => setEditing({ ...editing, minutes: e.target.value })} />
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
          ))}
          {info.runs.map((r) => (
            <li key={r.id}>
              <i className="r" /> {r.title} · {formatKm(r.distanceM)} km · {formatMinutes(r.durationMs / 60000)}
            </li>
          ))}
        </ul>
      )}

      {!future &&
        (adding ? (
          <div className="log-edit">
            <div className="dd-days">
              {program.days.map((d) => (
                <button key={d.id} className={`chip ${adding.dayId === d.id ? 'on' : ''}`} onClick={() => setAdding({ dayId: d.id, minutes: String(dayMinutes(d)) })}>
                  {d.name.replace(/^Day \d+: /, '')}
                </button>
              ))}
            </div>
            <label>
              <span className="small muted">Duration (min)</span>
              <input id="cal-add-min" type="number" inputMode="numeric" min={1} value={adding.minutes} onChange={(e) => setAdding({ ...adding, minutes: e.target.value })} />
            </label>
            <div className="row gap">
              <button className="btn ghost small grow" onClick={() => setAdding(null)}>
                Cancel
              </button>
              <button className="btn primary small grow" onClick={saveAdd}>
                Save
              </button>
            </div>
          </div>
        ) : (
          <button className="btn small left" onClick={startAdd}>
            + Mark as trained
          </button>
        ))}
    </div>
  )
}
