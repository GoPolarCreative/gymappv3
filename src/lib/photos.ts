/* Progress photos — stored on this phone in IndexedDB (too big for localStorage). */
import { parseYmd, ymd } from './dates'

export type Pose = 'front' | 'side' | 'back'
export const POSES: { id: Pose; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
]

/** Photos are due on this day of every month (first photos: 2 Nov 2026) */
export const PHOTO_DAY = 2

export interface Photo {
  id: string
  cycle: string // YYYY-MM of the due date it belongs to
  pose: Pose
  date: string // YYYY-MM-DD taken/added
  blob: Blob
}

const DB_NAME = 'gym3-photos'
const STORE = 'photos'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const s = req.result.createObjectStore(STORE, { keyPath: 'id' })
      s.createIndex('cycle', 'cycle')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const r = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(r.result)
    t.onerror = () => reject(t.error)
  })
}

export const listPhotos = () => tx<Photo[]>('readonly', (s) => s.getAll() as IDBRequest<Photo[]>)
export const savePhoto = (p: Photo) => tx('readwrite', (s) => s.put(p))
export const deletePhoto = (id: string) => tx('readwrite', (s) => s.delete(id))

/* ---------- cycles ---------- */
const pad = (n: number) => String(n).padStart(2, '0')

/** The photo cycle today falls in: this month once we're on/after the photo day, else last month */
export function currentCycle(today = ymd()) {
  const d = parseYmd(today)
  if (d.getDate() < PHOTO_DAY) d.setMonth(d.getMonth() - 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export const cycleDate = (cycle: string) => `${cycle}-${pad(PHOTO_DAY)}`

export function nextDue(today = ymd()) {
  const [y, m] = currentCycle(today).split('-').map(Number)
  return ymd(new Date(y, m, PHOTO_DAY)) // month index m = next month
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const cycleLabel = (cycle: string) => {
  const [y, m] = cycle.split('-').map(Number)
  return `${PHOTO_DAY} ${MON[m - 1]} ${y}`
}

/** Shrink a camera photo to ~1440px JPEG so a year of photos stays small */
export async function compress(file: File, max = 1440, quality = 0.82): Promise<Blob> {
  let src: ImageBitmap | HTMLImageElement
  try {
    src = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    src = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = URL.createObjectURL(file)
    })
  }
  const w = 'naturalWidth' in src ? src.naturalWidth : src.width
  const h = 'naturalHeight' in src ? src.naturalHeight : src.height
  const scale = Math.min(1, max / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  canvas.getContext('2d')!.drawImage(src, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('compress failed'))), 'image/jpeg', quality))
}

/** Fewer than 3 poses saved for the current cycle → photos are due */
export async function photosDue(today = ymd()) {
  try {
    const cyc = currentCycle(today)
    const all = await listPhotos()
    return new Set(all.filter((p) => p.cycle === cyc).map((p) => p.pose)).size < 3
  } catch {
    return false
  }
}

export const PHOTOS_CHANGED = 'gym3-photos-changed'

/** Where this month's photos stand — drives the in-app "due today" message */
export async function photoStatus(today = ymd()) {
  const cyc = currentCycle(today)
  const due = cycleDate(cyc)
  let done = 0
  try {
    const all = await listPhotos()
    done = new Set(all.filter((p) => p.cycle === cyc).map((p) => p.pose)).size
  } catch {
    /* storage unavailable */
  }
  const daysLate = Math.round((parseYmd(today).getTime() - parseYmd(due).getTime()) / 864e5)
  return { due: done < 3, done, daysLate, dueDate: due }
}

export const dueText = (daysLate: number) =>
  daysLate <= 0 ? 'Progress photos due today' : `Progress photos due — ${daysLate} day${daysLate === 1 ? '' : 's'} late`
