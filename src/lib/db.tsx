import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Unit } from '../data/program'
import { syncActive } from './training'

export interface Row {
  w: string
  r: string
  done: boolean
}

export interface Active {
  dayId: string
  created: number
  start: number | null // first set ticked
  idx: number // current slot
  choice: Record<string, string> // itemId -> exercise name
  rows: Record<string, Row[]>
}

export interface LoggedSet {
  w: number
  r: number
}

export interface LoggedItem {
  itemId: string
  ex: string
  unit: Unit
  sets: LoggedSet[]
}

export interface Session {
  id: string
  dayId: string
  date: string
  start: number
  end: number
  items: LoggedItem[]
}

export interface Run {
  id: string
  date: string
  km: number
  min: number
}

export interface DB {
  v: 1
  sessions: Session[]
  active: Active | null
  swaps: Record<string, string>
  units: Record<string, Unit>
  weights: Record<string, number>
  waist: Record<string, number>
  runs: Run[]
  meals: Record<string, string[]>
  shop: Record<string, string[]>
  weekPick: Record<string, { smoothie?: string; batch?: string }>
  lastBackup: number | null
}

const KEY = 'gym3.db'

export const emptyDB = (): DB => ({
  v: 1,
  sessions: [],
  active: null,
  swaps: {},
  units: {},
  weights: {},
  waist: {},
  runs: [],
  meals: {},
  shop: {},
  weekPick: {},
  lastBackup: null,
})

export const normalise = (raw: unknown): DB => {
  const base = emptyDB()
  if (!raw || typeof raw !== 'object') return base
  return { ...base, ...(raw as Partial<DB>), v: 1 }
}

const load = (): DB => {
  try {
    const s = localStorage.getItem(KEY)
    return s ? syncActive(normalise(JSON.parse(s))) : emptyDB()
  } catch {
    return emptyDB()
  }
}

type Updater = (fn: (db: DB) => DB) => void

const Ctx = createContext<{ db: DB; update: Updater } | null>(null)

export function DBProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(load)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(db))
    } catch {
      /* storage full or blocked — nothing sensible to do */
    }
  }, [db])

  // Ask the browser not to evict our data
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  const update = useCallback<Updater>((fn) => setDb((d) => fn(d)), [])
  return <Ctx.Provider value={{ db, update }}>{children}</Ctx.Provider>
}

export const useDB = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('DBProvider missing')
  return c
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
