import { useCallback, useEffect, useRef, useState } from 'react'
import Train from './screens/Train'
import Food from './screens/Food'
import Progress from './screens/Progress'
import { IconCamera, IconChart, IconDumbbell, IconFood, IconX, Toast } from './components/ui'
import { PHOTOS_CHANGED, dueText, photoStatus } from './lib/photos'
import { ymd } from './lib/dates'

const DISMISS_KEY = 'gym3.photoBannerDismissed'

type Tab = 'train' | 'food' | 'progress'

const TABS: { id: Tab; label: string; Icon: typeof IconDumbbell }[] = [
  { id: 'train', label: 'Train', Icon: IconDumbbell },
  { id: 'food', label: 'Food', Icon: IconFood },
  { id: 'progress', label: 'Progress', Icon: IconChart },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('train')
  const [msg, setMsg] = useState<string | null>(null)
  const t = useRef<number | null>(null)
  const toast = useCallback((m: string) => {
    setMsg(m)
    if (t.current) clearTimeout(t.current)
    t.current = window.setTimeout(() => setMsg(null), 2200)
  }, [])

  // Monthly progress photos: blue dot on Progress + a "due today" banner on open
  const [photo, setPhoto] = useState<{ due: boolean; daysLate: number }>({ due: false, daysLate: 0 })
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === ymd()
    } catch {
      return false
    }
  })
  const [progressTab, setProgressTab] = useState<'body' | 'photos'>('body')
  useEffect(() => {
    const check = () => photoStatus().then(setPhoto)
    check()
    const vis = () => document.visibilityState === 'visible' && check()
    window.addEventListener(PHOTOS_CHANGED, check)
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener(PHOTOS_CHANGED, check)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])
  const dismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(DISMISS_KEY, ymd())
    } catch {
      /* ignore */
    }
  }
  const openPhotos = () => {
    dismiss()
    setProgressTab('photos')
    setTab('progress')
  }
  const goTab = (id: Tab) => {
    if (id === 'progress') setProgressTab('body')
    setTab(id)
  }
  // Banner shows each time the app opens on a due day, tucks away after 10s (X hides it for the day)
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    if (!photo.due || dismissed) return
    setHidden(false)
    const t = window.setTimeout(() => setHidden(true), 10000)
    return () => clearTimeout(t)
  }, [photo.due, dismissed])
  const photoDue = photo.due
  const showBanner = photo.due && !dismissed && !hidden && !(tab === 'progress' && progressTab === 'photos')

  return (
    <div className="h-dvh flex flex-col bg-white max-w-[520px] mx-auto">
      <main className="flex-1 min-h-0">
        {tab === 'train' && <Train toast={toast} />}
        {tab === 'food' && <Food />}
        {tab === 'progress' && <Progress toast={toast} startTab={progressTab} onTab={(t) => setProgressTab(t === 'photos' ? 'photos' : 'body')} />}
      </main>
      <nav className="shrink-0 border-t border-line bg-white pb-safe">
        <div className="grid grid-cols-3 px-2">
          {TABS.map(({ id, label, Icon }) => {
            const on = tab === id
            return (
              <button
                key={id}
                onClick={() => goTab(id)}
                aria-current={on ? 'page' : undefined}
                className="h-16 flex flex-col items-center justify-center gap-1 select-none"
              >
                <span className={`relative w-16 h-8 rounded-full grid place-items-center transition-colors ${on ? 'bg-ocean text-white' : 'text-ink'}`}>
                  <Icon className="w-6 h-6" />
                  {id === 'progress' && photoDue && (
                    <span aria-label="Photos due" className={`absolute top-0 right-3 w-3 h-3 rounded-full border-2 ${on ? 'bg-white border-ocean' : 'bg-ocean border-white'}`} />
                  )}
                </span>
                <span className={`text-xs leading-none ${on ? 'font-extrabold text-ink' : 'font-semibold text-sub'}`}>{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
      {showBanner && (
        <div className="fixed left-5 right-5 top-[max(env(safe-area-inset-top),12px)] z-[55] max-w-[480px] mx-auto pop">
          <div className="bg-ocean text-white rounded-2xl shadow-xl flex items-center gap-1 pl-4 pr-1.5 py-1.5">
            <button onClick={openPhotos} className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-[52px]">
              <IconCamera className="w-7 h-7 shrink-0" />
              <span className="min-w-0">
                <span className="block text-base font-extrabold leading-tight">{dueText(photo.daysLate)}</span>
                <span className="block text-[15px] font-semibold text-white/85 leading-snug">Front, side, back · tap to add</span>
              </span>
            </button>
            <button onClick={dismiss} aria-label="Dismiss for today" className="w-11 h-11 shrink-0 rounded-xl grid place-items-center active:bg-white/15">
              <IconX className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
      <Toast msg={msg} />
    </div>
  )
}
