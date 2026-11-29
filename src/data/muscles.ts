export type MuscleId =
  | 'chest'
  | 'frontDelt'
  | 'sideDelt'
  | 'rearDelt'
  | 'traps'
  | 'biceps'
  | 'triceps'
  | 'forearm'
  | 'abs'
  | 'obliques'
  | 'lats'
  | 'midBack'
  | 'lowerBack'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves'

export interface MuscleTargets {
  primary: MuscleId[]
  secondary: MuscleId[]
}

export const MUSCLE_LABEL: Record<MuscleId, string> = {
  chest: 'Chest',
  frontDelt: 'Front delts',
  sideDelt: 'Side delts',
  rearDelt: 'Rear delts',
  traps: 'Traps',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearm: 'Forearms',
  abs: 'Abs',
  obliques: 'Obliques',
  lats: 'Lats',
  midBack: 'Mid back',
  lowerBack: 'Lower back',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
}

const t = (primary: MuscleId[], secondary: MuscleId[] = []): MuscleTargets => ({ primary, secondary })

/** Cơ chính / cơ phụ của từng bài */
export const EXERCISE_MUSCLES: Record<string, MuscleTargets> = {
  bench: t(['chest'], ['frontDelt', 'triceps']),
  machine_incline: t(['chest', 'frontDelt'], ['triceps']),
  incline_db: t(['chest', 'frontDelt'], ['triceps']),
  fly: t(['chest'], ['frontDelt']),
  pushdown: t(['triceps']),
  pullup: t(['lats'], ['biceps', 'midBack', 'rearDelt', 'forearm']),
  pulldown: t(['lats'], ['biceps', 'midBack']),
  cablerow: t(['midBack', 'lats'], ['biceps', 'rearDelt', 'traps']),
  row: t(['midBack', 'lats'], ['biceps', 'rearDelt', 'lowerBack']),
  straightarm: t(['lats'], ['triceps']),
  curl: t(['biceps'], ['forearm']),
  hammer: t(['biceps', 'forearm']),
  wristcurl: t(['forearm']),
  legext: t(['quads']),
  legpress: t(['quads', 'glutes'], ['hamstrings']),
  legcurl: t(['hamstrings'], ['calves']),
  calf: t(['calves']),
  squat: t(['quads', 'glutes'], ['hamstrings', 'lowerBack', 'abs']),
  deadlift: t(['hamstrings', 'glutes', 'lowerBack'], ['traps', 'lats', 'forearm', 'quads']),
  rdl: t(['hamstrings', 'glutes'], ['lowerBack']),
  lunge: t(['quads', 'glutes'], ['hamstrings']),
  hipthrust: t(['glutes'], ['hamstrings']),
  db_ohp: t(['frontDelt'], ['sideDelt', 'triceps', 'traps']),
  machine_ohp: t(['frontDelt'], ['sideDelt', 'triceps']),
  ohp: t(['frontDelt'], ['sideDelt', 'triceps', 'traps']),
  lateral: t(['sideDelt'], ['traps']),
  reardelt: t(['rearDelt'], ['midBack', 'traps']),
  facepull: t(['rearDelt'], ['midBack', 'traps']),
  abs: t(['abs'], ['obliques']),
}

/** Nhóm cơ (dùng ở thẻ "set tuần này") → vùng tô trên hình */
export const GROUP_MUSCLES: Record<string, MuscleId[]> = {
  Chest: ['chest'],
  Back: ['lats', 'midBack'],
  Shoulders: ['frontDelt', 'sideDelt', 'rearDelt'],
  Biceps: ['biceps'],
  Triceps: ['triceps'],
  Forearms: ['forearm'],
  Quads: ['quads'],
  Hamstrings: ['hamstrings'],
  Glutes: ['glutes'],
  Calves: ['calves'],
  Abs: ['abs', 'obliques'],
}

export const FRONT: MuscleId[] = ['chest', 'frontDelt', 'sideDelt', 'traps', 'biceps', 'forearm', 'abs', 'obliques', 'quads', 'calves']
export const BACK: MuscleId[] = ['traps', 'rearDelt', 'sideDelt', 'midBack', 'lats', 'lowerBack', 'triceps', 'forearm', 'glutes', 'hamstrings', 'calves']

/** Mặt nào thể hiện bài tập rõ hơn (nhiều cơ chính hơn) */
export function bestView(m: MuscleTargets): 'front' | 'back' {
  const score = (side: MuscleId[]) => m.primary.filter((x) => side.includes(x)).length * 3 + m.secondary.filter((x) => side.includes(x)).length
  return score(BACK) > score(FRONT) ? 'back' : 'front'
}
