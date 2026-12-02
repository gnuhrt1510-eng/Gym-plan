import { EXERCISE_MAP } from '../data/programs'
import type { Program, ProgramDay, ProgressState, SessionLog } from '../types'
import { currentWeight, newExerciseLog } from './progression'
import { uid } from './store'

/** Giờ kết thúc mặc định cho buổi ghi bù / tích tay: 18:00 ngày đó */
const endOf = (date: string) => new Date(`${date}T18:00:00`).getTime()

/** Đổi ngày và/hoặc thời lượng của buổi đã lưu */
export function retime(l: SessionLog, date: string, minutes: number): SessionLog {
  const end = date === l.date ? l.finishedAt : endOf(date)
  return { ...l, date, finishedAt: end, startedAt: end - Math.max(1, minutes) * 60000 }
}

/**
 * Tích tay "đã tập" từ calendar: lưu buổi với mọi set coi như hoàn thành ở mức tạ hiện tại.
 * Không thay đổi mức tạ (changes rỗng) vì không có số rep thực tế.
 */
export function quickLog(program: Program, day: ProgramDay, date: string, minutes: number, progress: Record<string, ProgressState>): SessionLog {
  const end = endOf(date)
  return {
    id: uid(),
    date,
    programId: program.id,
    dayId: day.id,
    dayName: day.name,
    startedAt: end - Math.max(1, minutes) * 60000,
    finishedAt: end,
    exercises: day.exercises.map((pe) => {
      const log = newExerciseLog(pe, currentWeight(EXERCISE_MAP[pe.exerciseId], progress))
      return { ...log, sets: log.sets.map((s) => ({ ...s, done: true })) }
    }),
    changes: [],
  }
}

export const sortLogs = (logs: SessionLog[]) => [...logs].sort((a, b) => a.finishedAt - b.finishedAt)
