import type { ExerciseDef, PlanExercise, Program } from '../types'

export const EXERCISES: ExerciseDef[] = [
  { id: 'squat', group: 'Quads', name: 'Back Squat', nameEn: 'Back Squat', muscle: 'Quads, glutes', increment: 5, startWeight: 40 },
  { id: 'deadlift', group: 'Hamstrings', name: 'Deadlift', nameEn: 'Deadlift', muscle: 'Lower back, hamstrings', increment: 5, startWeight: 60 },
  { id: 'rdl', group: 'Hamstrings', name: 'Romanian Deadlift', nameEn: 'Romanian Deadlift', muscle: 'Hamstrings, glutes', increment: 5, startWeight: 40 },
  { id: 'legpress', group: 'Quads', name: 'Leg Press', nameEn: 'Leg Press', muscle: 'Quads', increment: 10, startWeight: 80 },
  { id: 'lunge', group: 'Quads', name: 'Dumbbell Lunge', nameEn: 'Dumbbell Lunge', muscle: 'Legs, glutes', increment: 2, startWeight: 10 },
  { id: 'legext', group: 'Quads', name: 'Leg Extension', nameEn: 'Leg Extension', muscle: 'Quads', increment: 5, startWeight: 30 },
  { id: 'legcurl', group: 'Hamstrings', name: 'Leg Curl', nameEn: 'Leg Curl', muscle: 'Hamstrings', increment: 2.5, startWeight: 25 },
  { id: 'calf', group: 'Calves', name: 'Calf Raise', nameEn: 'Calf Raise', muscle: 'Calves', increment: 5, startWeight: 40 },
  { id: 'hipthrust', group: 'Glutes', name: 'Hip Thrust', nameEn: 'Hip Thrust', muscle: 'Glutes', increment: 5, startWeight: 40 },
  { id: 'bench', group: 'Chest', name: 'Barbell Bench Press', nameEn: 'Bench Press', muscle: 'Chest, triceps', increment: 2.5, startWeight: 40 },
  { id: 'incline_db', group: 'Chest', name: 'Incline Dumbbell Press', nameEn: 'Incline DB Press', muscle: 'Upper chest', increment: 2, startWeight: 14 },
  { id: 'machine_incline', group: 'Chest', name: 'Incline Machine Press', nameEn: 'Incline Machine Press', muscle: 'Upper chest', increment: 5, startWeight: 30 },
  { id: 'db_ohp', group: 'Shoulders', name: 'Dumbbell Shoulder Press', nameEn: 'Seated DB Shoulder Press', muscle: 'Front delts', increment: 2, startWeight: 12 },
  { id: 'machine_ohp', group: 'Shoulders', name: 'Machine Shoulder Press', nameEn: 'Machine Shoulder Press', muscle: 'Front delts', increment: 5, startWeight: 25 },
  { id: 'reardelt', group: 'Shoulders', name: 'Reverse Pec Deck', nameEn: 'Reverse Pec Deck', muscle: 'Rear delts', increment: 2.5, startWeight: 15 },
  { id: 'abs', group: 'Abs', name: 'Cable Crunch', nameEn: 'Cable Crunch', muscle: 'Abs', increment: 2.5, startWeight: 20 },
  { id: 'ohp', group: 'Shoulders', name: 'Barbell Overhead Press', nameEn: 'Overhead Press', muscle: 'Shoulders', increment: 2.5, startWeight: 25 },
  { id: 'lateral', group: 'Shoulders', name: 'Lateral Raise', nameEn: 'Lateral Raise', muscle: 'Side delts', increment: 1, startWeight: 6 },
  { id: 'fly', group: 'Chest', name: 'Cable Fly / Pec Deck', nameEn: 'Cable Fly / Pec Deck', muscle: 'Chest', increment: 2.5, startWeight: 10 },
  { id: 'pushdown', group: 'Triceps', name: 'Triceps Pushdown', nameEn: 'Triceps Pushdown', muscle: 'Triceps', increment: 2.5, startWeight: 15 },
  { id: 'pullup', group: 'Back', name: 'Pull-up', nameEn: 'Pull-up', muscle: 'Lats', increment: 2.5, startWeight: 0, bodyweight: true },
  { id: 'straightarm', group: 'Back', name: 'Straight-arm Pulldown', nameEn: 'Straight-arm Pulldown', muscle: 'Lats', increment: 2.5, startWeight: 15 },
  { id: 'row', group: 'Back', name: 'Barbell Row', nameEn: 'Barbell Row', muscle: 'Mid back', increment: 2.5, startWeight: 40 },
  { id: 'pulldown', group: 'Back', name: 'Lat Pulldown', nameEn: 'Lat Pulldown', muscle: 'Lats', increment: 2.5, startWeight: 35 },
  { id: 'cablerow', group: 'Back', name: 'Seated Cable Row', nameEn: 'Seated Cable Row', muscle: 'Mid back', increment: 2.5, startWeight: 35 },
  { id: 'facepull', group: 'Shoulders', name: 'Face Pull', nameEn: 'Face Pull', muscle: 'Rear delts', increment: 2.5, startWeight: 15 },
  { id: 'curl', group: 'Biceps', name: 'Biceps Curl', nameEn: 'Biceps Curl', muscle: 'Biceps', increment: 1, startWeight: 8 },
  { id: 'wristcurl', group: 'Forearms', name: 'Wrist Curl', nameEn: 'Wrist Curl', muscle: 'Forearms', increment: 1, startWeight: 10 },
  { id: 'hammer', group: 'Biceps', name: 'Hammer Curl', nameEn: 'Hammer Curl', muscle: 'Biceps, forearms', increment: 1, startWeight: 8 },
]

export const EXERCISE_MAP: Record<string, ExerciseDef> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]))

const ex = (exerciseId: string, sets: number, repsMin: number, repsMax: number, restSec = 90): PlanExercise => ({
  exerciseId,
  sets,
  repsMin,
  repsMax,
  restSec,
})

export const PROGRAMS: Program[] = [
  {
    id: 'bcl',
    name: 'Back • Chest • Legs',
    description: '5 days/week: Mon Back · Tue Chest & shoulders · Wed Legs · Fri Back · Sat Chest & shoulders (Thu, Sun rest).',
    days: [
      {
        id: 'bcl-back',
        name: 'Day 1: Back',
        focus: 'Lats • Mid back • Biceps',
        exercises: [ex('pullup', 3, 6, 10, 120), ex('pulldown', 3, 8, 12, 90), ex('cablerow', 3, 8, 12, 90), ex('curl', 3, 10, 12, 60)],
      },
      {
        id: 'bcl-chest',
        name: 'Day 2: Chest',
        focus: 'Chest • Shoulders • Triceps',
        exercises: [
          ex('bench', 4, 6, 10, 150),
          ex('machine_incline', 3, 8, 12, 90),
          ex('fly', 3, 12, 15, 60),
          ex('db_ohp', 3, 8, 12, 90),
          ex('lateral', 3, 12, 15, 60),
          ex('pushdown', 3, 10, 15, 60),
        ],
      },
      {
        id: 'bcl-legs',
        name: 'Day 3: Legs',
        focus: 'Quads • Hamstrings • Calves • Abs',
        exercises: [
          ex('squat', 4, 6, 10, 150),
          ex('legpress', 3, 8, 12, 120),
          ex('legcurl', 3, 10, 15, 60),
          ex('calf', 4, 12, 15, 60),
          ex('abs', 3, 12, 15, 60),
        ],
      },
    ],
  },
  {
    id: 'my4',
    name: 'Chest • Back • Legs • Shoulders',
    description: '4 days/week (e.g. Mon – Tue – Thu – Fri), one main muscle group per day.',
    days: [
      {
        id: 'my4-chest',
        name: 'Day 1: Chest',
        focus: 'Mid chest • Upper chest • Triceps',
        exercises: [ex('bench', 4, 6, 10, 150), ex('machine_incline', 3, 8, 12, 90), ex('fly', 3, 12, 15, 60), ex('pushdown', 3, 10, 15, 60)],
      },
      {
        id: 'my4-back',
        name: 'Day 2: Back',
        focus: 'Lats • Mid back • Biceps • Forearms',
        exercises: [
          ex('pullup', 3, 6, 10, 120),
          ex('pulldown', 3, 8, 12, 90),
          ex('cablerow', 3, 8, 12, 90),
          ex('straightarm', 3, 12, 15, 60),
          ex('curl', 3, 10, 12, 60),
          ex('wristcurl', 2, 12, 15, 60),
        ],
      },
      {
        id: 'my4-legs',
        name: 'Day 3: Legs',
        focus: 'Quads • Hamstrings • Calves',
        exercises: [ex('legext', 3, 12, 15, 60), ex('legpress', 4, 8, 12, 120), ex('legcurl', 3, 10, 15, 60), ex('calf', 4, 12, 15, 60)],
      },
      {
        id: 'my4-shoulders',
        name: 'Day 4: Shoulders',
        focus: 'Front delts • Side delts • Rear delts • Abs',
        exercises: [
          ex('db_ohp', 3, 8, 12, 90),
          ex('machine_ohp', 3, 8, 12, 90),
          ex('lateral', 4, 12, 15, 60),
          ex('reardelt', 3, 12, 15, 60),
          ex('abs', 3, 12, 15, 60),
        ],
      },
    ],
  },
  {
    id: 'fullbody3',
    name: 'Full Body 3 days',
    description: 'Beginner: 3 days/week (e.g. Mon – Wed – Fri), full body each session.',
    days: [
      {
        id: 'fb-a',
        name: 'Workout A',
        focus: 'Squat • Bench • Row',
        exercises: [ex('squat', 3, 5, 8, 150), ex('bench', 3, 5, 8, 150), ex('row', 3, 6, 10, 120), ex('lateral', 2, 12, 15, 60), ex('curl', 2, 10, 12, 60)],
      },
      {
        id: 'fb-b',
        name: 'Workout B',
        focus: 'Deadlift • OHP • Pulldown',
        exercises: [ex('deadlift', 3, 4, 6, 180), ex('ohp', 3, 5, 8, 120), ex('pulldown', 3, 8, 12, 90), ex('lunge', 2, 8, 12, 90), ex('pushdown', 2, 10, 15, 60)],
      },
      {
        id: 'fb-c',
        name: 'Workout C',
        focus: 'Squat • Incline • Cable row',
        exercises: [ex('squat', 3, 6, 10, 150), ex('incline_db', 3, 8, 12, 90), ex('cablerow', 3, 8, 12, 90), ex('legcurl', 2, 10, 15, 60), ex('facepull', 2, 12, 15, 60)],
      },
    ],
  },
  {
    id: 'upperlower4',
    name: 'Upper / Lower 4 days',
    description: 'Intermediate: 4 days/week, alternating upper and lower body.',
    days: [
      {
        id: 'ul-u1',
        name: 'Upper 1',
        focus: 'Strength',
        exercises: [ex('bench', 4, 5, 8, 150), ex('row', 4, 6, 10, 120), ex('ohp', 3, 6, 10, 120), ex('pulldown', 3, 8, 12, 90), ex('curl', 2, 10, 12, 60), ex('pushdown', 2, 10, 12, 60)],
      },
      {
        id: 'ul-l1',
        name: 'Lower 1',
        focus: 'Strength',
        exercises: [ex('squat', 4, 5, 8, 180), ex('rdl', 3, 6, 10, 120), ex('legpress', 3, 10, 12, 90), ex('legcurl', 3, 10, 15, 60), ex('calf', 3, 10, 15, 60)],
      },
      {
        id: 'ul-u2',
        name: 'Upper 2',
        focus: 'Volume',
        exercises: [ex('incline_db', 4, 8, 12, 90), ex('cablerow', 4, 8, 12, 90), ex('lateral', 3, 12, 15, 60), ex('fly', 3, 12, 15, 60), ex('facepull', 3, 12, 15, 60), ex('hammer', 3, 10, 12, 60)],
      },
      {
        id: 'ul-l2',
        name: 'Lower 2',
        focus: 'Volume',
        exercises: [ex('deadlift', 3, 4, 6, 180), ex('hipthrust', 3, 8, 12, 90), ex('lunge', 3, 10, 12, 90), ex('legcurl', 3, 12, 15, 60), ex('calf', 3, 12, 15, 60)],
      },
    ],
  },
  {
    id: 'ppl',
    name: 'Push / Pull / Legs',
    description: 'Advanced: 3 or 6 days/week (Push → Pull → Legs on repeat).',
    days: [
      {
        id: 'ppl-push',
        name: 'Push',
        focus: 'Chest • Shoulders • Triceps',
        exercises: [ex('bench', 4, 5, 8, 150), ex('ohp', 3, 6, 10, 120), ex('incline_db', 3, 8, 12, 90), ex('lateral', 3, 12, 15, 60), ex('fly', 3, 12, 15, 60), ex('pushdown', 3, 10, 15, 60)],
      },
      {
        id: 'ppl-pull',
        name: 'Pull',
        focus: 'Back • Rear delts • Biceps',
        exercises: [ex('deadlift', 3, 4, 6, 180), ex('pulldown', 4, 8, 12, 90), ex('cablerow', 3, 8, 12, 90), ex('facepull', 3, 12, 15, 60), ex('curl', 3, 10, 12, 60), ex('hammer', 2, 10, 12, 60)],
      },
      {
        id: 'ppl-legs',
        name: 'Legs',
        focus: 'Legs • Glutes • Calves',
        exercises: [ex('squat', 4, 5, 8, 180), ex('rdl', 3, 6, 10, 120), ex('legpress', 3, 10, 12, 90), ex('legcurl', 3, 10, 15, 60), ex('calf', 4, 10, 15, 60)],
      },
    ],
  },
]

export const PROGRAM_MAP: Record<string, Program> = Object.fromEntries(PROGRAMS.map((p) => [p.id, p]))
