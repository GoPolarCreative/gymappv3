import { useEffect, useRef, useState } from 'react'
import { DAYS, TIMED, dayById, type Slot, type SlotItem, type Unit } from '../data/program'
import { useDB, type Active, type DB, type Row } from '../lib/db'
import { hmm, mmss, nice, ymd } from '../lib/dates'
import { doneCount, exFor, fmtW, freshRows, hintFor, lastFor, newActive, plan, toSession, unitFor, type Hint } from '../lib/training'
import { Btn, IconCheck, IconDown, IconLeft, IconLock, IconPlus, IconRight, IconSwap, IconUp, Label, Sheet, btn } from '../components/ui'

/* ---------- small hooks ---------- */
function useNow(on: boolean, ms = 500) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [on, ms])
  return now
}

function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    const get = () => navigator.wakeLock.request('screen').then((l) => (lock = l)).catch(() => {})
    get()
    const vis = () => document.visibilityState === 'visible' && get()
    document.addEventListener('visibilitychange', vis)
    return () => {
      document.removeEventListener('visibilitychange', vis)
      lock?.release().catch(() => {})
    }
  }, [on])
}

/* ---------- helpers ---------- */
const clean = (s: string, dec: boolean) => (dec ? s.replace(',', '.').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1') : s.replace(/[^0-9]/g, ''))

function fmtSets(sets: { w: number; r: number }[], unit: Unit, timed = false) {
  if (timed) return `${sets.map((s) => s.r).join(', ')} min`
  const same = sets.every((s) => s.w === sets[0].w)
  return same
    ? `${fmtW(sets[0].w)}${sets[0].w ? ' ' + unit : ''} × ${sets.map((s) => s.r).join(', ')}`
    : sets.map((s) => `${fmtW(s.w)}×${s.r}`).join('  ')
}

function fmtLast(h: Hint, unit: Unit, timed: boolean) {
  if (!h.last) return null
  return { body: fmtSets(h.last.item.sets, unit, timed), date: nice(h.last.date) }
}

const slotDone = (a: Active, slot: Slot) => slot.items.every((it) => (a.rows[it.id] ?? []).every((r) => r.done))
const slotStarted = (a: Active, slot: Slot) => slot.items.some((it) => (a.rows[it.id] ?? []).some((r) => r.done))

let audio: AudioContext | null = null
function beep() {
  try {
    if (!audio) return
    ;[0, 0.25].forEach((t) => {
      const o = audio!.createOscillator()
      const g = audio!.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.25, audio!.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.001, audio!.currentTime + t + 0.18)
      o.connect(g).connect(audio!.destination)
      o.start(audio!.currentTime + t)
      o.stop(audio!.currentTime + t + 0.2)
    })
  } catch {
    /* ignore */
  }
}
function primeAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!audio && AC) audio = new AC()
    if (audio?.state === 'suspended') audio.resume()
  } catch {
    /* ignore */
  }
}

/* ======================================================================= */

export default function Train({ toast }: { toast: (m: string) => void }) {
  const { db, update } = useDB()
  const p = plan(db.sessions)
  const active = db.active
  const [rest, setRest] = useState<{ end: number; total: number } | null>(null)
  const [swapFor, setSwapFor] = useState<SlotItem | null>(null)
  const [daySheet, setDaySheet] = useState(false)
  const advanceTimer = useRef<number | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)

  // Make sure there's always a session to log into; refresh a stale untouched one
  useEffect(() => {
    if (!active) {
      update((d) => ({ ...d, active: newActive(d, plan(d.sessions).next) }))
    } else if (doneCount(active) === 0 && ymd(new Date(active.created)) !== ymd()) {
      update((d) => ({ ...d, active: newActive(d, plan(d.sessions).next) }))
    }
  }, [active, update])

  const now = useNow(!!rest || !!active?.start)
  useWakeLock(!!active?.start)

  // new exercise → back to the top of the card
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
    // long days scroll the number strip — keep the current one in the middle
    const cur = strip.current?.querySelector<HTMLElement>('[aria-current]')
    if (cur && strip.current) strip.current.scrollTo({ left: cur.offsetLeft - (strip.current.clientWidth - cur.offsetWidth) / 2 })
  }, [active?.idx, active?.dayId])

  // rest finished → buzz + beep, then clear
  const remaining = rest ? (rest.end - now) / 1000 : 0
  const fired = useRef(false)
  useEffect(() => {
    if (!rest) {
      fired.current = false
      return
    }
    if (remaining <= 0 && !fired.current) {
      fired.current = true
      navigator.vibrate?.([250, 120, 250])
      beep()
      window.setTimeout(() => setRest((r) => (r && r.end <= Date.now() ? null : r)), 4000)
    }
  }, [remaining, rest])

  if (!active) return null
  const day = dayById(active.dayId)
  const idx = Math.min(active.idx, day.slots.length - 1)
  const slot = day.slots[idx]
  const superset = slot.items.length === 2
  const slotTimed = slot.items.every((it) => TIMED.has(exFor(db, it, active)))
  const done = doneCount(active)

  const setA = (fn: (a: Active, d: DB) => Active) => update((d) => (d.active ? { ...d, active: fn(d.active, d) } : d))

  const goto = (i: number) => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
    setA((a) => ({ ...a, idx: Math.max(0, Math.min(day.slots.length - 1, i)) }))
  }

  const pickDay = (id: string) => {
    if (id === active.dayId) return
    if (done > 0 && !confirm('Switch day? Sets logged in this session will be lost — hit Finish first to save them.')) return
    setRest(null)
    update((d) => ({ ...d, active: newActive(d, id) }))
  }

  const finish = () => {
    if (done === 0) {
      if (confirm('Nothing logged yet. Reset this session?')) update((d) => ({ ...d, active: newActive(d, active.dayId) }))
      return
    }
    const s = toSession(db, active)
    const sets = s.items.reduce((n, it) => n + it.sets.length, 0)
    update((d) => {
      const sessions = [...d.sessions, s]
      return { ...d, sessions, active: newActive({ ...d, sessions }, plan(sessions).next) }
    })
    setRest(null)
    toast(`Saved · ${sets} sets · ${hmm(s.end - s.start)}`)
  }

  const editRow = (itemId: string, i: number, patch: Partial<Row>) =>
    setA((a) => ({ ...a, rows: { ...a.rows, [itemId]: a.rows[itemId].map((r, j) => (j === i ? { ...r, ...patch } : r)) } }))

  const tick = (item: SlotItem, i: number, hint: Hint) => {
    primeAudio()
    const row = active.rows[item.id][i]
    if (row.done) {
      editRow(item.id, i, { done: false })
      return
    }
    const w = row.w || hint.w[i] || ''
    const r = row.r || hint.r[i] || ''
    if (w === '') {
      document.getElementById(`w-${item.id}-${i}`)?.focus()
      toast('Add the weight first')
      return
    }
    if (r === '') {
      document.getElementById(`r-${item.id}-${i}`)?.focus()
      toast(TIMED.has(exFor(db, item, active)) ? 'Add your minutes' : 'Add your reps')
      return
    }
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    const isSuperA = slot.items.length === 2 && slot.items[0].id === item.id
    const next: Active = {
      ...active,
      start: active.start ?? Date.now(),
      rows: { ...active.rows, [item.id]: active.rows[item.id].map((x, j) => (j === i ? { w, r, done: true } : x)) },
    }
    update((d) => ({ ...d, active: next }))
    const workoutDone = slotDone(next, slot) && idx === day.slots.length - 1
    if (!isSuperA && !workoutDone && slot.rest) setRest({ end: Date.now() + slot.rest * 1000, total: slot.rest })
    if (workoutDone) setRest(null)
    window.setTimeout(() => scroller.current?.querySelector('[data-pending]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60)
    if (slotDone(next, slot) && idx < day.slots.length - 1) {
      advanceTimer.current = window.setTimeout(() => setA((a) => ({ ...a, idx: idx + 1 })), 450)
    }
  }

  const addSet = () =>
    setA((a) => {
      const rows = { ...a.rows }
      for (const it of slot.items) rows[it.id] = [...rows[it.id], ...freshRows(1)]
      return { ...a, rows }
    })
  const canRemove = slot.items.every((it) => {
    const rs = active.rows[it.id]
    return rs.length > 1 && !rs[rs.length - 1].done
  })
  const removeSet = () =>
    setA((a) => {
      const rows = { ...a.rows }
      for (const it of slot.items) rows[it.id] = rows[it.id].slice(0, -1)
      return { ...a, rows }
    })

  const flipUnit = (ex: string) =>
    update((d) => ({ ...d, units: { ...d.units, [ex]: unitFor(d, ex) === 'kg' ? 'pin' : 'kg' } }))

  const chooseSwap = (item: SlotItem, ex: string) => {
    update((d) => {
      const swaps = { ...d.swaps }
      if (ex === item.options[0]) delete swaps[item.id]
      else swaps[item.id] = ex
      if (!d.active) return { ...d, swaps }
      const rows = d.active.rows[item.id]
      const untouched = rows.every((r) => !r.done)
      return {
        ...d,
        swaps,
        active: {
          ...d.active,
          choice: { ...d.active.choice, [item.id]: ex },
          rows: untouched ? { ...d.active.rows, [item.id]: freshRows(rows.length) } : d.active.rows,
        },
      }
    })
    setSwapFor(null)
  }

  const isLast = idx === day.slots.length - 1
  const nextSlot = day.slots[idx + 1]
  const nextName = nextSlot ? exFor(db, nextSlot.items[0], active) : ''
  const elapsed = active.start ? hmm(now - active.start) : null

  return (
    <div className="flex flex-col h-full">
      {/* ---------- header ---------- */}
      <div className="pt-safe px-5 shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => setDaySheet(true)} className="group min-w-0 flex-1 text-left" aria-label="Change day">
            <span className="flex items-center gap-2 min-w-0">
              <span className="h-7 pl-2.5 pr-2 rounded-lg bg-ink text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-colors group-active:bg-sub">
                {day.label}
                <IconDown className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-extrabold uppercase tracking-wider text-sub truncate">
                {[elapsed ?? (active.dayId === p.next ? 'Up next' : ''), `${p.coreThisWeek}/4 this week`].filter(Boolean).join(' · ')}
              </span>
            </span>
            <h1 className="text-[28px] font-extrabold leading-tight truncate mt-1">{day.name}</h1>
          </button>
          {done > 0 && (
            <Btn variant="dark" size="sm" onClick={finish} className="shrink-0">
              Finish
            </Btn>
          )}
        </div>

        {/* exercise strip */}
        <div ref={strip} className="relative flex gap-2 mt-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(max-height:719px)]:mt-2.5">
          {day.slots.map((s, i) => {
            const full = slotDone(active, s)
            const part = slotStarted(active, s)
            const cur = i === idx
            return (
              <button
                key={s.id}
                onClick={() => goto(i)}
                className={`flex-1 min-w-11 h-11 rounded-xl border-2 text-base font-extrabold grid place-items-center transition-colors ${
                  cur
                    ? 'bg-ocean border-ocean text-white'
                    : full
                      ? 'bg-ocean-soft border-ocean text-ocean-deep'
                      : part
                        ? 'bg-soft border-ink'
                        : 'bg-soft border-soft'
                }`}
                aria-label={`Exercise ${i + 1}`}
                aria-current={cur ? 'step' : undefined}
              >
                {full && !cur ? <IconCheck className="w-5 h-5" /> : i + 1}
              </button>
            )
          })}
        </div>
      </div>

      {/* ---------- current exercise ---------- */}
      <div ref={scroller} className="flex-1 min-h-0 overflow-y-auto px-5 pt-4 pb-2 [@media(max-height:719px)]:pt-3 [@media(max-height:719px)]:pb-1">
        {slot.opener && <Label className="mb-1.5">{slot.opener}</Label>}
        {slot.items.map((it, k) => {
          const ex = exFor(db, it, active)
          const timed = TIMED.has(ex)
          const unit = unitFor(db, ex)
          const hint = hintFor(db, it, ex, active.rows[it.id].length)
          const last = fmtLast(hint, unit, timed)
          const meta = timed ? `${it.reps[0]} min` : `${it.sets} × ${it.reps[0]}–${it.reps[1]}${superset && k === 0 ? ' · then B' : ` · rest ${mmss(slot.rest)}`}`
          return (
            <div key={it.id} className={k ? 'mt-4' : ''}>
              <div className="flex items-start gap-2.5">
                {superset && (
                  <span className="w-7 h-7 rounded-lg bg-ink text-white text-[15px] font-extrabold grid place-items-center shrink-0">{k ? 'B' : 'A'}</span>
                )}
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-extrabold leading-tight text-balance">{ex}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[15px] font-semibold text-sub">
                    <span>{meta}</span>
                    {!timed && <UnitToggle unit={unit} onClick={() => flipUnit(ex)} />}
                  </div>
                </div>
                <Btn variant="outline" size="sm" onClick={() => setSwapFor(it)} className="shrink-0 ml-0.5">
                  <IconSwap className="w-5 h-5" />
                  Swap
                </Btn>
              </div>
              {(last || !superset) && (
                <div className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[15px] leading-snug ${superset ? 'pl-[38px]' : ''}`}>
                  {last ? (
                    <span className="font-bold">
                      Last: {last.body}
                      {!hint.up && <span className="font-semibold text-sub whitespace-nowrap"> · {last.date}</span>}
                    </span>
                  ) : (
                    <span className="font-semibold text-sub">{timed ? 'First time — log your minutes' : 'First time — log your working weight'}</span>
                  )}
                  {hint.up && (
                    <span className="h-6 pl-1.5 pr-2 rounded-md bg-ocean text-white font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                      <IconUp className="w-4 h-4" />
                      Go {hint.upTo} {unit}
                    </span>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {/* set rows */}
        <div className={`${ROW_GRID} mt-4 mb-2 [@media(max-height:719px)]:mt-3`}>
          <Label className="text-center">Set</Label>
          {!slotTimed && <Label className="text-center">Weight</Label>}
          <Label className={slotTimed ? 'text-center col-span-2' : 'text-center'}>{slotTimed ? 'Minutes' : 'Reps'}</Label>
          <span />
        </div>
        <div className="flex flex-col gap-2 [@media(max-height:719px)]:gap-1.5">
          {Array.from({ length: Math.max(...slot.items.map((it) => active.rows[it.id].length)) }).flatMap((_, i) =>
            slot.items.map((it, k) => {
              const row = active.rows[it.id][i]
              if (!row) return null
              const ex = exFor(db, it, active)
              const unit = unitFor(db, ex)
              const hint = hintFor(db, it, ex, active.rows[it.id].length)
              return (
                <SetRow
                  key={`${it.id}-${i}`}
                  id={`${it.id}-${i}`}
                  label={`${i + 1}${superset ? (k ? 'B' : 'A') : ''}`}
                  className={superset && k === 0 && i > 0 ? 'mt-1.5' : ''}
                  row={row}
                  timed={TIMED.has(ex)}
                  unit={unit}
                  phW={hint.w[i]}
                  phR={hint.r[i] || `${it.reps[0]}–${it.reps[1]}`}
                  onW={(v) => editRow(it.id, i, { w: clean(v, true) })}
                  onR={(v) => editRow(it.id, i, { r: clean(v, false) })}
                  onTick={() => tick(it, i, hint)}
                />
              )
            }),
          )}
        </div>
        {!slotTimed && <div className="flex gap-2 mt-3 [@media(max-height:719px)]:mt-2.5">
          <Btn variant="soft" size="sm" onClick={addSet}>
            <IconPlus className="w-4 h-4" />
            Set
          </Btn>
          {canRemove && (
            <Btn variant="soft" size="sm" onClick={removeSet}>
              <IconMinus className="w-4 h-4" />
              Set
            </Btn>
          )}
        </div>}
      </div>

      {/* ---------- rest + nav ---------- */}
      <div className="shrink-0 px-5 pt-2 pb-2">
        {rest ? (
          <RestBar remaining={remaining} total={rest.total} onAdd={() => setRest((r) => r && { ...r, end: r.end + 30000, total: r.total + 30 })} onSkip={() => setRest(null)} />
        ) : (
          <div className="grid grid-cols-[1fr_2.4fr] gap-3">
            <Btn variant="soft" size="lg" onClick={() => goto(idx - 1)} disabled={idx === 0}>
              <IconLeft className="w-5 h-5" />
              Prev
            </Btn>
            {isLast ? (
              <Btn variant="primary" size="lg" onClick={finish}>
                Finish workout
              </Btn>
            ) : (
              <Btn variant="dark" size="lg" onClick={() => goto(idx + 1)} className="min-w-0 pl-4 pr-3">
                <span className="flex-1 min-w-0 text-left leading-tight">
                  <span className="block text-xs font-extrabold uppercase tracking-wider text-white/70">Next</span>
                  <span className="block truncate">{nextName}</span>
                </span>
                <IconRight className="w-5 h-5 shrink-0" />
              </Btn>
            )}
          </div>
        )}
      </div>

      <SwapSheet item={swapFor} active={active} onClose={() => setSwapFor(null)} onPick={chooseSwap} />
      <DaySheet open={daySheet} current={active.dayId} plan={p} onClose={() => setDaySheet(false)} onPick={(id) => { setDaySheet(false); pickDay(id) }} />
    </div>
  )
}

/* ---------- pieces ---------- */

/** Same 4 columns for the header labels and every set row */
const ROW_GRID = 'grid grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_56px] gap-2 items-center'

function IconMinus({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className={className} aria-hidden>
      <path d="M5 12h14" />
    </svg>
  )
}

/** Compact kg/pin pill with a full 44px hit area (negative margin keeps the line height tight) */
function UnitToggle({ unit, onClick }: { unit: Unit; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={`Unit ${unit}, tap to switch`} className="group relative h-11 min-w-11 -my-2.5 inline-flex items-center justify-center shrink-0">
      <span className="h-7 px-2 rounded-lg border-2 border-ink bg-white text-ink text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1 transition-colors group-active:bg-soft">
        {unit}
        <span aria-hidden>⇄</span>
      </span>
    </button>
  )
}

function SetRow(props: {
  id: string
  label: string
  className?: string
  row: Row
  timed: boolean
  unit: Unit
  phW: string
  phR: string
  onW: (v: string) => void
  onR: (v: string) => void
  onTick: () => void
}) {
  const { id, label, className = '', row, timed, unit, phW, phR, onW, onR, onTick } = props
  const box = `w-full h-14 rounded-xl border-2 text-center text-2xl font-extrabold text-ink outline-none transition-colors focus:ring-4 focus:ring-ocean/30 ${
    row.done ? 'bg-ocean-soft border-ocean' : 'bg-white border-ink'
  }`
  return (
    <div className={`${ROW_GRID} scroll-my-3 ${className}`} data-pending={row.done ? undefined : ''}>
      <div className="text-lg font-extrabold text-center">{label}</div>
      {!timed && <div className="relative">
        <input
          id={`w-${id}`}
          className={`${box} pl-1 pr-8`}
          inputMode="decimal"
          enterKeyHint="next"
          value={row.w}
          placeholder={phW}
          onChange={(e) => onW(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && document.getElementById(`r-${id}`)?.focus()}
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-extrabold uppercase text-sub">{unit}</span>
      </div>}
      <input
        id={`r-${id}`}
        className={timed ? `${box} col-span-2` : box}
        inputMode="numeric"
        enterKeyHint="done"
        value={row.r}
        placeholder={phR}
        onChange={(e) => onR(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onTick()}
      />
      <button
        onClick={onTick}
        aria-label={row.done ? 'Undo set' : 'Complete set'}
        className={`h-14 rounded-xl grid place-items-center border-2 transition-colors ${row.done ? 'bg-ocean text-white border-ocean pop' : 'bg-white text-ink border-ink active:bg-soft'}`}
      >
        <IconCheck className="w-7 h-7" />
      </button>
    </div>
  )
}

function RestBar({ remaining, total, onAdd, onSkip }: { remaining: number; total: number; onAdd: () => void; onSkip: () => void }) {
  if (remaining <= 0)
    return (
      <button
        className="flash w-full h-14 rounded-2xl bg-ocean text-white text-xl font-extrabold inline-flex items-center justify-center active:bg-ocean-deep"
        onClick={onSkip}
      >
        GO — next set
      </button>
    )
  const pct = Math.max(0, Math.min(100, (1 - remaining / total) * 100))
  return (
    <div className="relative h-14 rounded-2xl bg-ink text-white flex items-center gap-3 pl-4 pr-1.5 overflow-hidden">
      <div className="absolute inset-y-0 left-0 bg-ocean/45 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      <span className="relative text-xs font-extrabold uppercase tracking-wider text-white/80">Rest</span>
      <span className="relative text-[28px] font-extrabold tabular-nums leading-none text-ocean-bright">{mmss(remaining)}</span>
      <div className="relative ml-auto flex gap-1.5">
        <button onClick={onAdd} className="inline-flex items-center justify-center h-11 px-3.5 rounded-xl text-[15px] font-bold bg-white/15 text-white transition-colors active:bg-white/25">
          +30
        </button>
        <button onClick={onSkip} className={btn('primary', 'sm')}>
          Skip
        </button>
      </div>
    </div>
  )
}

/* shared row style for the two sheets */
const OPTION = 'w-full min-h-[60px] text-left rounded-2xl border-2 px-4 py-3 flex items-center gap-3 transition-colors'

function SwapSheet({ item, active, onClose, onPick }: { item: SlotItem | null; active: Active; onClose: () => void; onPick: (it: SlotItem, ex: string) => void }) {
  const { db } = useDB()
  if (!item) return null
  const cur = exFor(db, item, active)
  return (
    <Sheet open title="Swap exercise" onClose={onClose}>
      <p className="text-[15px] font-semibold text-sub mb-4">Your pick sticks for next time. Pick the planned one to switch back.</p>
      <div className="flex flex-col gap-3">
        {item.options.map((ex, i) => {
          const last = lastFor(db.sessions, ex)
          const unit = unitFor(db, ex)
          const sel = ex === cur
          return (
            <button key={ex} onClick={() => onPick(item, ex)} className={`${OPTION} ${sel ? 'border-ocean bg-ocean-soft' : 'border-line bg-white active:bg-soft'}`}>
              <span className="flex-1 min-w-0">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-base font-extrabold leading-snug">{ex}</span>
                  {i === 0 && <span className="h-5 px-1.5 rounded-md bg-ink text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center">Plan</span>}
                </span>
                <span className="block text-[15px] font-semibold text-sub leading-snug mt-0.5">
                  {last ? (
                    <>
                      Last {fmtSets(last.item.sets, unit, TIMED.has(ex))} <span className="whitespace-nowrap">· {nice(last.date)}</span>
                    </>
                  ) : (
                    'No history yet'
                  )}
                </span>
              </span>
              {sel && (
                <span className="w-7 h-7 rounded-full bg-ocean text-white grid place-items-center shrink-0">
                  <IconCheck className="w-4 h-4" />
                </span>
              )}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

function DaySheet({
  open,
  current,
  plan: p,
  onClose,
  onPick,
}: {
  open: boolean
  current: string
  plan: ReturnType<typeof plan>
  onClose: () => void
  onPick: (id: string) => void
}) {
  return (
    <Sheet open={open} title="Pick a day" onClose={onClose}>
      <p className="text-[15px] font-semibold text-sub mb-4">
        Rotation keeps going even if you miss a day. {p.coreThisWeek}/4 done this week{p.bonusUnlocked ? ' — Bonus unlocked.' : '.'}
      </p>
      <div className="flex flex-col gap-3">
        {DAYS.map((d) => {
          const sel = d.id === current
          const did = p.doneIds.has(d.id)
          const locked = d.id === 'bonus' && !p.bonusUnlocked
          const isNext = d.id === p.next
          return (
            <button
              key={d.id}
              disabled={locked}
              onClick={() => onPick(d.id)}
              className={`${OPTION} ${sel ? 'border-ocean bg-ocean-soft' : locked ? 'border-soft bg-soft' : 'border-line bg-white active:bg-soft'}`}
            >
              <span
                className={`w-11 h-11 rounded-xl grid place-items-center text-lg font-extrabold shrink-0 ${
                  did ? 'bg-ocean text-white' : locked ? 'bg-white text-sub' : 'bg-ink text-white'
                }`}
              >
                {did ? <IconCheck className="w-6 h-6" /> : locked ? <IconLock className="w-5 h-5" /> : d.short}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-base font-extrabold leading-snug">{d.name}</span>
                <span className="block text-[15px] font-semibold text-sub leading-snug mt-0.5">
                  {d.label}
                  {did ? ' · done this week' : ''}
                  {isNext && !did ? ' · up next' : ''}
                  {locked ? ' · unlocks after 4 days this week' : ''}
                </span>
              </span>
              {sel && <span className="text-xs font-extrabold uppercase tracking-wider text-ocean-deep shrink-0">Open</span>}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
