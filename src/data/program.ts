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
  'Cable Kickback', 'Rope Hammer Curl', 'Machine Row', 'Pec Deck', 'Cable Fly', 'Straight-Arm Pulldown',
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

export const DAYS: Day[] = [
  {
    id: 'd1',
    label: 'Day 1',
    short: '1',
    name: 'Chest & Back',
    slots: [
      one('d1-s1', ['Incline DB Press', 'Incline Machine Press', 'Incline Smith Press', 'Incline Barbell Press'], 3, [6, 10], 150),
      one('d1-s2', ['Chest-Supported Machine Row', 'Seated Cable Row', 'Chest-Supported DB Row', 'T-Bar Row (Chest Pad)'], 3, [8, 12], 120),
      one('d1-s3', ['Machine Chest Press', 'Flat DB Press', 'Smith Flat Press', 'Dips'], 3, [8, 12], 120),
      one('d1-s4', ['Lat Pulldown', 'Pull-Ups', 'Single-Arm Cable Pulldown', 'Machine Pulldown'], 3, [8, 12], 120),
      one('d1-s5', ['Cable Lateral Raise', 'DB Lateral Raise', 'Machine Lateral Raise'], 3, [12, 20], 60),
      ss('d1-s6', ['EZ Bar Curl', 'Cable Curl', 'DB Curl'], ['Rope Pushdown', 'V-Bar Pushdown', 'DB Overhead Extension'], 2, [10, 15], 75),
    ],
  },
  {
    id: 'd2',
    label: 'Day 2',
    short: '2',
    name: 'Legs',
    slots: [
      one('d2-s1', ['Hack Squat', 'Leg Press', 'Pendulum Squat', 'Belt Squat'], 3, [6, 10], 180),
      one('d2-s2', ['Romanian Deadlift', 'DB RDL', 'Smith RDL'], 3, [8, 10], 150),
      one('d2-s3', ['Leg Press', 'Bulgarian Split Squat', 'Walking Lunge'], 3, [10, 15], 120),
      one('d2-s4', ['Lying Leg Curl', 'Seated Leg Curl'], 3, [10, 15], 90),
      one('d2-s5', ['Leg Extension', 'Single-Leg Extension'], 3, [12, 15], 75),
      { id: 'd2-s6', rest: 60, items: [{ id: 'd2-s6a', options: ['Standing Calf Raise', 'Leg Press Calf Raise', 'Seated Calf Raise'], sets: 3, reps: [10, 15] }] },
    ],
  },
  {
    id: 'd3',
    label: 'Day 3',
    short: '3',
    name: 'Shoulders & Arms',
    slots: [
      // Openers always come first. Core stays off back and leg days (1, 2, 4) so it's fresh for the heavy lifts.
      opener('Warm-up block', one('d3-o1', ['Bike', 'Incline Treadmill Walk', 'Cross Trainer'], 1, [10, 10], 0)),
      opener('Warm-up block', one('d3-o2', ['Standing Calf Raise', 'Seated Calf Raise', 'Leg Press Calf Raise'], 3, [15, 20], 60)),
      // These two keep the ids they had on days 2 and 4 so saved swaps still apply.
      opener('Core opener', one('d2-s6b', ['Cable Crunch', 'Ab Crunch Machine', 'Decline Sit-Up'], 3, [10, 15], 60)),
      opener('Core opener', one('d4-s6', ['Hanging Leg Raise', 'Ab Wheel', "Captain's Chair Raise", 'Reverse Crunch', 'Cable Crunch'], 3, [10, 15], 60)),
      one('d3-s1', ['Seated DB Shoulder Press', 'Machine Shoulder Press', 'Smith Seated Press'], 3, [8, 12], 120),
      one('d3-s2', ['Cable Lateral Raise', 'DB Lateral Raise', 'Machine Lateral Raise'], 4, [12, 20], 60),
      one('d3-s3', ['Reverse Pec Deck', 'Face Pull', 'Rear Delt Cable Fly', 'Chest-Supported Rear Delt Raise'], 3, [15, 20], 60),
      ss('d3-s4', ['Incline DB Curl', 'Bayesian Cable Curl', 'Spider Curl'], ['Overhead Cable Extension', 'DB Overhead Extension', 'Skull Crusher'], 3, [10, 12], 75),
      ss('d3-s5', ['Machine Preacher Curl', 'EZ Preacher Curl', 'Cable Curl'], ['Tricep Pushdown', 'Cable Kickback', 'V-Bar Pushdown'], 3, [10, 15], 60),
      one('d3-s6', ['Hammer Curl', 'Rope Hammer Curl', 'Cross-Body Hammer Curl'], 2, [12, 15], 60),
    ],
  },
  {
    id: 'd4',
    label: 'Day 4',
    short: '4',
    name: 'Legs Lite + Delts',
    slots: [
      one('d4-s1', ['Bulgarian Split Squat', 'Walking Lunge', 'Smith Reverse Lunge', 'Leg Press'], 3, [8, 12], 120),
      one('d4-s2', ['Seated Leg Curl', 'Lying Leg Curl', '45° Back Extension'], 3, [10, 15], 75),
      one('d4-s3', ['Seated Calf Raise', 'Standing Calf Raise', 'Leg Press Calf Raise'], 3, [12, 20], 60),
      one('d4-s4', ['Machine Lateral Raise', 'DB Lateral Raise', 'Cable Lateral Raise'], 4, [12, 20], 60),
      one('d4-s5', ['Face Pull', 'Reverse Pec Deck', 'Rear Delt Cable Fly'], 3, [15, 20], 60),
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
export const dayById = (id: string) => DAYS.find((d) => d.id === id) ?? DAYS[0]

/** Weight jump suggested once every set hits the top of the rep range. */
export const increment = (u: Unit) => (u === 'pin' ? 1 : 2.5)
