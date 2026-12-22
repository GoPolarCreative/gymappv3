export type Unit = 'kg' | 'pin'

export interface SlotItem {
  id: string // unique, e.g. d1-s6a
  options: string[] // first = planned exercise, rest = swaps
  sets: number
  reps: [number, number]
}

export interface Slot {
  id: string
  items: SlotItem[] // 1 = single, 2 = superset
  rest: number // seconds (0 = no rest timer)
  opener?: string // set on blocks done before the main lifts; shown as a label in the app
}

export interface Day {
  id: string
  label: string // "Day 1"
  short: string // "1"
  name: string
  slots: Slot[]
}

/** Default unit per exercise. Anything not listed defaults to kg. Tap the unit in the app to flip it. */
const PIN = new Set([
  'Incline Machine Press', 'Chest-Supported Machine Row', 'Seated Cable Row', 'Machine Chest Press',
  'Lat Pulldown', 'Single-Arm Cable Pulldown', 'Machine Pulldown', 'Cable Lateral Raise',
  'Machine Lateral Raise', 'Cable Curl', 'Rope Pushdown', 'V-Bar Pushdown', 'Lying Leg Curl',
  'Seated Leg Curl', 'Leg Extension', 'Single-Leg Extension', 'Standing Calf Raise', 'Cable Crunch',
  'Ab Crunch Machine', 'Machine Shoulder Press', 'Reverse Pec Deck', 'Face Pull', 'Rear Delt Cable Fly',
  'Bayesian Cable Curl', 'Overhead Cable Extension', 'Machine Preacher Curl', 'Tricep Pushdown',
  'Cable Kickback', 'Leaning Cable Lateral Raise', 'Rope Hammer Curl', 'Machine Row', 'Pec Deck', 'Cable Fly', 'Straight-Arm Pulldown',
])

/** Logged as minutes, not weight × reps. Saved as { w: 0, r: minutes } so the history format is unchanged. */
export const TIMED = new Set(['Bike', 'Incline Treadmill Walk', 'Cross Trainer'])

export const defaultUnit = (ex: string): Unit => (PIN.has(ex) ? 'pin' : 'kg')

const one = (id: string, options: string[], sets: number, reps: [number, number], rest: number): Slot => ({
  id,
  rest,
  items: [{ id, options, sets, reps }],
})

const opener = (label: string, slot: Slot): Slot => ({ ...slot, opener: label })

const ss = (
  id: string,
  a: string[],
  b: string[],
  sets: number,
  reps: [number, number],
  rest: number,
  repsB: [number, number] = reps,
): Slot => ({
  id,
  rest,
  items: [
    { id: `${id}a`, options: a, sets, reps },
    { id: `${id}b`, options: b, sets, reps: repsB },
  ],
})

/**
 * Five focused days: one main muscle group each, one leg day, about 10 hard sets per big muscle a week.
 * Order matters: back comes after legs, not the day before, and the two calf days are never back to back.
 * Heavy lift first, isolation last. Core stays off the back and leg days, the bike stays off leg day.
 * Exercise names double as the key for "last time", so reuse a name to keep its history.
 */
export const DAYS: Day[] = [
  {
    id: 'chest',
    label: 'Day 1',
    short: '1',
    name: 'Chest + Core',
    slots: [
      opener('Core opener', one('chest-1', ['Cable Crunch', 'Ab Crunch Machine', 'Decline Sit-Up'], 3, [10, 15], 60)),
      opener('Core opener', one('chest-2', ['Hanging Leg Raise', 'Ab Wheel', "Captain's Chair Raise", 'Reverse Crunch'], 3, [10, 15], 60)),
      one('chest-3', ['Barbell Bench Press', 'Flat DB Press', 'Machine Chest Press', 'Smith Flat Press'], 4, [5, 8], 180),
      one('chest-4', ['Incline DB Press', 'Incline Machine Press', 'Incline Smith Press', 'Incline Barbell Press'], 3, [8, 12], 120),
      one('chest-5', ['Cable Fly', 'Pec Deck', 'DB Fly'], 3, [12, 15], 75),
    ],
  },
  {
    id: 'legs',
    label: 'Day 2',
    short: '2',
    name: 'Legs',
    slots: [
      one('legs-1', ['Hack Squat', 'Pendulum Squat', 'Belt Squat', 'Barbell Back Squat'], 4, [6, 10], 180),
      one('legs-2', ['Romanian Deadlift', 'DB RDL', 'Smith RDL'], 3, [8, 10], 150),
      one('legs-3', ['Leg Press', 'Bulgarian Split Squat', 'Walking Lunge'], 3, [10, 15], 120),
      one('legs-4', ['Lying Leg Curl', 'Seated Leg Curl'], 3, [10, 15], 90),
      one('legs-5', ['Leg Extension', 'Single-Leg Extension'], 3, [12, 15], 75),
    ],
  },
  {
    id: 'back',
    label: 'Day 3',
    short: '3',
    name: 'Back + Calves',
    slots: [
      opener('Warm-up block', one('back-1', ['Standing Calf Raise', 'Leg Press Calf Raise', 'Seated Calf Raise'], 3, [10, 15], 60)),
      one('back-2', ['Lat Pulldown', 'Pull-Ups', 'Machine Pulldown', 'Single-Arm Cable Pulldown'], 4, [6, 10], 150),
      one('back-3', ['Chest-Supported Machine Row', 'T-Bar Row (Chest Pad)', 'Chest-Supported DB Row'], 3, [8, 12], 120),
      one('back-4', ['Seated Cable Row', 'Machine Row', 'Straight-Arm Pulldown'], 3, [10, 12], 90),
      one('back-5', ['Face Pull', 'Rear Delt Cable Fly', 'Reverse Pec Deck'], 3, [15, 20], 60),
    ],
  },
  {
    id: 'shoulders',
    label: 'Day 4',
    short: '4',
    name: 'Shoulders + Bike',
    slots: [
      opener('Warm-up block', one('shoulders-1', ['Bike', 'Incline Treadmill Walk', 'Cross Trainer'], 1, [10, 10], 0)),
      one('shoulders-2', ['Seated DB Shoulder Press', 'Machine Shoulder Press', 'Smith Seated Press'], 4, [6, 10], 150),
      one('shoulders-3', ['Cable Lateral Raise', 'Leaning Cable Lateral Raise'], 3, [12, 20], 60),
      one('shoulders-4', ['Reverse Pec Deck', 'Rear Delt Cable Fly', 'Chest-Supported Rear Delt Raise', 'Face Pull'], 3, [15, 20], 60),
      one('shoulders-5', ['Machine Lateral Raise', 'DB Lateral Raise'], 3, [12, 20], 60),
    ],
  },
  {
    id: 'arms',
    label: 'Day 5',
    short: '5',
    name: 'Arms + Calves',
    slots: [
      opener('Warm-up block', one('arms-1', ['Seated Calf Raise', 'Standing Calf Raise', 'Leg Press Calf Raise'], 3, [15, 20], 60)),
      ss('arms-2', ['Incline DB Curl', 'EZ Bar Curl', 'Bayesian Cable Curl', 'DB Curl'], ['Overhead Cable Extension', 'DB Overhead Extension', 'Skull Crusher'], 3, [8, 12], 90),
      ss('arms-3', ['Machine Preacher Curl', 'EZ Preacher Curl', 'Cable Curl'], ['Rope Pushdown', 'Tricep Pushdown', 'V-Bar Pushdown'], 3, [10, 15], 75),
      one('arms-4', ['Hammer Curl', 'Rope Hammer Curl', 'Cross-Body Hammer Curl'], 2, [10, 15], 60),
    ],
  },
  {
    id: 'bonus',
    label: 'Bonus',
    short: 'B',
    name: 'Upper Pump',
    slots: [
      one('b-s1', ['Incline Machine Press', 'Incline DB Press', 'Incline Smith Press'], 3, [10, 15], 90),
      one('b-s2', ['Seated Cable Row', 'Machine Row', 'Chest-Supported DB Row'], 3, [10, 15], 90),
      one('b-s3', ['Pec Deck', 'Cable Fly', 'DB Fly'], 2, [12, 15], 60),
      one('b-s4', ['Straight-Arm Pulldown', 'Single-Arm Cable Pulldown', 'Lat Pulldown'], 2, [12, 15], 60),
      one('b-s5', ['Cable Lateral Raise', 'DB Lateral Raise', 'Machine Lateral Raise'], 3, [15, 20], 60),
      ss('b-s6', ['Cable Curl', 'EZ Bar Curl', 'DB Curl'], ['Rope Pushdown', 'V-Bar Pushdown', 'Overhead Cable Extension'], 3, [12, 15], 60),
    ],
  },
]

export const CORE_DAYS = DAYS.filter((d) => d.id !== 'bonus')

/** Days from the earlier 4-day plan, so workouts already in the history keep their real names. */
const OLD_DAYS: Record<string, { label: string; name: string }> = {
  d1: { label: 'Day 1', name: 'Chest & Back' },
  d2: { label: 'Day 2', name: 'Legs' },
  d3: { label: 'Day 3', name: 'Shoulders & Arms' },
  d4: { label: 'Day 4', name: 'Legs Lite + Delts' },
}
export const isCurrentDay = (id: string) => DAYS.some((d) => d.id === id)
export const dayTitle = (id: string): { label: string; name: string } => OLD_DAYS[id] ?? dayById(id)

export const dayById = (id: string) => DAYS.find((d) => d.id === id) ?? DAYS[0]

/** Weight jump suggested once every set hits the top of the rep range. */
export const increment = (u: Unit) => (u === 'pin' ? 1 : 2.5)
