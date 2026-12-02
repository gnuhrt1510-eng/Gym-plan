import { useEffect, useState } from 'react'
import type { AppState, FoodEntry, SessionLog } from '../types'
import { byMonth, useCloudSync, type Chunks } from './cloud'

const KEY = 'gymplan:v1'

/** Tăng số này khi đổi lịch mặc định → máy/bản lưu cũ được chuyển sang lịch mới đúng 1 lần */
export const PLAN_VERSION = 2

/** Lịch 12/2026: Back · Chest · Legs, tập T2 T3 T4 T6 T7 */
export function migratePlan(s: AppState, savedVersion: number | undefined): AppState {
  if ((savedVersion ?? 1) >= PLAN_VERSION) return { ...s, planVersion: savedVersion }
  return { ...s, programId: 'bcl', trainingDays: [0, 1, 2, 4, 5], planVersion: PLAN_VERSION }
}

export const DEFAULT_STATE: AppState = {
  version: 1,
  profile: { sex: 'male', age: 25, heightCm: 170, weightKg: 65, activity: 1.55, goal: 'bulk' },
  programId: 'bcl',
  progress: {},
  logs: [],
  draft: null,
  meals: {},
  foodLog: {},
  bodyWeights: [],
  trainingDays: [0, 1, 2, 4, 5],
  planVersion: PLAN_VERSION,
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<AppState>
    const saved = { ...DEFAULT_STATE, ...parsed }
    // Chưa tập buổi nào với chương trình mặc định cũ → chuyển sang chương trình 4 buổi
    return migratePlan(saved, parsed.planVersion)
  } catch {
    return DEFAULT_STATE
  }
}

/** Chia dữ liệu thành các document nhỏ để lưu lên Claude */
export function appToChunks(s: AppState): Chunks {
  // draft (buổi đang tập dở) giữ riêng trên từng máy
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { logs, foodLog, draft, ...core } = s
  const chunks: Chunks = { core: core as unknown as Record<string, unknown> }
  for (const [m, items] of Object.entries(byMonth(logs, (l) => l.date))) chunks[`logs-${m}`] = { items }
  const days = Object.keys(foodLog).filter((d) => foodLog[d].length > 0)
  for (const [m, ds] of Object.entries(byMonth(days, (d) => d))) chunks[`food-${m}`] = { days: Object.fromEntries(ds.map((d) => [d, foodLog[d]])) }
  return chunks
}

export function appFromChunks(c: Chunks): AppState {
  const core = (c.core ?? {}) as Partial<AppState>
  const logs: SessionLog[] = []
  const foodLog: Record<string, FoodEntry[]> = {}
  for (const [k, body] of Object.entries(c)) {
    if (k.startsWith('logs-')) logs.push(...((body.items as SessionLog[]) ?? []))
    if (k.startsWith('food-')) Object.assign(foodLog, body.days as Record<string, FoodEntry[]>)
  }
  logs.sort((a, b) => a.finishedAt - b.finishedAt)
  return migratePlan({ ...DEFAULT_STATE, ...core, draft: null, logs, foodLog }, core.planVersion)
}

/** Máy này chưa có dữ liệu gì của người dùng */
export function isPristine(s: AppState): boolean {
  return (
    s.logs.length === 0 &&
    Object.keys(s.foodLog).length === 0 &&
    Object.keys(s.progress).length === 0 &&
    s.bodyWeights.length === 0 &&
    JSON.stringify(s.profile) === JSON.stringify(DEFAULT_STATE.profile)
  )
}

export function useAppState() {
  const [state, setState] = useState<AppState>(loadState)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full / blocked — keep in memory */
    }
  }, [state])
  useCloudSync('app', state, (remote) => setState((cur) => ({ ...remote, draft: cur.draft })), appToChunks, appFromChunks, isPristine)
  return [state, setState] as const
}

export type Update = (fn: (s: AppState) => AppState) => void

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}
