import { CORE_DAYS, DAYS, dayById, defaultUnit, increment, type SlotItem, type Unit } from '../data/program'
import type { Active, DB, LoggedItem, Row, Session } from './db'
import { weekKey, ymd } from './dates'

export const BODYWEIGHT = new Set([
  'Pull-Ups', 'Dips', 'Hanging Leg Raise', "Captain's Chair Raise", 'Reverse Crunch', 'Decline Sit-Up', '45° Back Extension',
])

export const unitFor = (db: DB, ex: string): Unit => db.units[ex] ?? defaultUnit(ex)

export const exFor = (db: DB, item: SlotItem, active?: Active | null) =>
  active?.choice[item.id] ?? db.swaps[item.id] ?? item.options[0]

/** Most recent logged performance of an exercise */
export function lastFor(sessions: Session[], ex: string): { item: LoggedItem; date: string } | null {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const it = sessions[i].items.find((x) => x.ex === ex && x.sets.length)
    if (it) return { item: it, date: sessions[i].date }
  }
  return null
}

export const fmtW = (w: number) => (w === 0 ? 'BW' : String(+w.toFixed(2)))

export interface Hint {
  w: string[] // placeholder weight per set
  r: string[] // placeholder reps per set
  up: boolean
  upTo: number | null
  last: { item: LoggedItem; date: string } | null
}

/** Placeholders for each set + whether to go heavier */
export function hintFor(db: DB, item: SlotItem, ex: string, setCount: number): Hint {
  const last = lastFor(db.sessions, ex)
  const unit = unitFor(db, ex)
  const bw = BODYWEIGHT.has(ex)
  if (!last) {
    return {
      w: Array(setCount).fill(bw ? '0' : ''),
      r: Array(setCount).fill(''),
      up: false,
      upTo: null,
      last: null,
    }
  }
  const sets = last.item.sets
  const top = item.reps[1]
  const up = sets.length >= item.sets && sets.every((s) => s.r >= top)
  const maxW = Math.max(...sets.map((s) => s.w))
  const upTo = up ? +(maxW + increment(unit)).toFixed(2) : null
  const w: string[] = []
  const r: string[] = []
  for (let i = 0; i < setCount; i++) {
    const s = sets[Math.min(i, sets.length - 1)]
    w.push(String(up ? upTo : s.w))
    r.push(String(up ? item.reps[0] : s.r))
  }
  return { w, r, up, upTo, last }
}

export const freshRows = (n: number): Row[] => Array.from({ length: n }, () => ({ w: '', r: '', done: false }))

export function newActive(db: DB, dayId: string): Active {
  const day = dayById(dayId)
  const rows: Record<string, Row[]> = {}
  const choice: Record<string, string> = {}
  for (const slot of day.slots)
    for (const it of slot.items) {
      rows[it.id] = freshRows(it.sets)
      choice[it.id] = db.swaps[it.id] ?? it.options[0]
    }
  return { dayId, created: Date.now(), start: null, idx: 0, choice, rows }
}

export const doneCount = (a: Active) => Object.values(a.rows).reduce((n, rs) => n + rs.filter((r) => r.done).length, 0)

export function plan(sessions: Session[], today = ymd()) {
  const wk = weekKey(today)
  const thisWeek = sessions.filter((s) => weekKey(s.date) === wk)
  const core = thisWeek.filter((s) => s.dayId !== 'bonus')
  const doneIds = new Set(thisWeek.map((s) => s.dayId))
  const bonusUnlocked = core.length >= 4
  const lastCore = [...sessions].reverse().find((s) => s.dayId !== 'bonus')
  const nextIdx = lastCore ? (CORE_DAYS.findIndex((d) => d.id === lastCore.dayId) + 1) % CORE_DAYS.length : 0
  const next = bonusUnlocked && !doneIds.has('bonus') ? 'bonus' : CORE_DAYS[nextIdx].id
  return { next, doneIds, bonusUnlocked, coreThisWeek: core.length }
}

/** Convert an active session into a saved session (done sets only) */
export function toSession(db: DB, a: Active): Session {
  const day = dayById(a.dayId)
  const items: LoggedItem[] = []
  for (const slot of day.slots)
    for (const it of slot.items) {
      const ex = a.choice[it.id] ?? it.options[0]
      const sets = (a.rows[it.id] ?? [])
        .filter((r) => r.done)
        .map((r) => ({ w: parseFloat(r.w) || 0, r: parseInt(r.r) || 0 }))
      if (sets.length) items.push({ itemId: it.id, ex, unit: unitFor(db, ex), sets })
    }
  const start = a.start ?? a.created
  return { id: `${start}`, dayId: a.dayId, date: ymd(new Date(start)), start, end: Date.now(), items }
}

/** Best set per exercise (heaviest, then most reps) */
export function bests(sessions: Session[]) {
  const map = new Map<string, { w: number; r: number; unit: Unit; date: string; last: string; count: number }>()
  for (const s of sessions)
    for (const it of s.items) {
      for (const st of it.sets) {
        const cur = map.get(it.ex)
        if (!cur || st.w > cur.w || (st.w === cur.w && st.r > cur.r))
          map.set(it.ex, { w: st.w, r: st.r, unit: it.unit, date: s.date, last: s.date, count: (cur?.count ?? 0) })
      }
      const cur = map.get(it.ex)
      if (cur) {
        cur.last = s.date
        cur.count += 1
      }
    }
  return map
}

export const allDays = DAYS
