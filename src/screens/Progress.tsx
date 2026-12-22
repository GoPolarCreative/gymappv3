import { useEffect, useRef, useState } from 'react'
import { TIMED, dayTitle } from '../data/program'
import { normalise, uid, useDB, type DB } from '../lib/db'
import { addDays, hmm, mmss, nice, niceDow, parseYmd, weekKey, ymd } from '../lib/dates'
import { bests, fmtW } from '../lib/training'
import { Btn, IconBtn, IconCamera, IconGear, IconRight, IconTrash, Label, Segmented, Sheet, Stat } from '../components/ui'
import { POSES, PHOTOS_CHANGED, compress, currentCycle, cycleDate, cycleLabel, deletePhoto, dueText, listPhotos, nextDue, savePhoto, type Photo, type Pose } from '../lib/photos'

const GOAL = 85
const START = 80

type Tab = 'body' | 'lifts' | 'runs' | 'photos'

export default function Progress({ toast, startTab = 'body', onTab }: { toast: (m: string) => void; startTab?: Tab; onTab?: (t: Tab) => void }) {
  const { db } = useDB()
  const [tab, setTabState] = useState<Tab>(startTab)
  useEffect(() => setTabState(startTab), [startTab])
  const setTab = (t: Tab) => {
    setTabState(t)
    onTab?.(t)
  }
  const [data, setData] = useState(false)
  const needBackup = db.sessions.length >= 3 && (!db.lastBackup || Date.now() - db.lastBackup > 14 * 864e5)

  return (
    <div className="h-full overflow-y-auto">
      <div className="pt-safe px-5 pb-8">
        <header className="pt-1 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <Label>Progress</Label>
            <h1 className="text-[28px] font-extrabold leading-tight">80 → {GOAL} kg, lean</h1>
          </div>
          <IconBtn onClick={() => setData(true)} aria-label="Backup and data">
            <IconGear className="w-6 h-6" />
          </IconBtn>
        </header>
        {needBackup && (
          <button onClick={() => setData(true)} className="w-full mt-4 min-h-[52px] rounded-2xl bg-ocean-soft border-2 border-ocean p-4 text-left text-[15px] font-bold leading-snug flex items-center gap-3">
            <span className="flex-1 min-w-0">Data lives on this phone — tap to save a backup.</span>
            <IconRight className="w-5 h-5 shrink-0 text-ocean-deep" />
          </button>
        )}
        <div className="mt-4">
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { id: 'body', label: 'Body' },
              { id: 'lifts', label: 'Lifts' },
              { id: 'runs', label: 'Runs' },
              { id: 'photos', label: 'Photos' },
            ]}
          />
        </div>
        <div className="mt-5">
          {tab === 'body' && <Body toast={toast} />}
          {tab === 'lifts' && <Lifts />}
          {tab === 'runs' && <Runs toast={toast} />}
          {tab === 'photos' && <Photos toast={toast} />}
        </div>
      </div>
      <DataSheet open={data} onClose={() => setData(false)} toast={toast} />
    </div>
  )
}

/* ---------------- Body ---------------- */

function avg7(w: Record<string, number>, end: string): number | null {
  const vals: number[] = []
  for (let i = 0; i < 7; i++) {
    const v = w[addDays(end, -i)]
    if (v) vals.push(v)
  }
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
}

const f1 = (n: number) => n.toFixed(1)
/** One input style for weigh-in, waist and runs (DESIGN.md: h-14, 2px ink border, ≥16px text) */
const INPUT = 'w-full min-w-0 h-14 rounded-xl border-2 border-ink bg-white text-center text-2xl font-extrabold outline-none focus:ring-4 focus:ring-ocean/30 focus:border-ocean'
const UNIT = 'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold uppercase tracking-wider text-sub'
const signed = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}`

function Body({ toast }: { toast: (m: string) => void }) {
  const { db, update } = useDB()
  const today = ymd()
  const [kg, setKg] = useState(db.weights[today] ? String(db.weights[today]) : '')
  const [cm, setCm] = useState('')
  const avg = avg7(db.weights, today)
  const prev = avg7(db.weights, addDays(today, -7))
  const dates = Object.keys(db.weights).sort()
  const first = dates[0]

  let status: { text: string; tone: 'ok' | 'act' | 'wait' }
  if (!first || parseYmd(first) > parseYmd(addDays(today, -14))) status = { text: 'Weigh in most mornings. Trend shows after 2 weeks.', tone: 'wait' }
  else {
    const a = avg7(db.weights, today)
    const b = avg7(db.weights, addDays(today, -14))
    const rate = a && b ? (a - b) / 2 : 0
    if (rate < 0.05) status = { text: `Flat (${signed(rate)} kg/wk). Add 200 kcal — 30 g oats + 1 tbsp nut butter in the smoothie.`, tone: 'act' }
    else if (rate > 0.35) status = { text: `Fast (${signed(rate)} kg/wk). Drop 200 kcal to keep it lean.`, tone: 'act' }
    else status = { text: `On track (${signed(rate)} kg/wk). Keep doing exactly this.`, tone: 'ok' }
  }

  const saveKg = () => {
    const v = parseFloat(kg.replace(',', '.'))
    if (!v || v < 40 || v > 200) return toast('Enter your weight in kg')
    update((d) => ({ ...d, weights: { ...d.weights, [today]: v } }))
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    toast(`Logged ${v} kg`)
  }
  const saveCm = () => {
    const v = parseFloat(cm.replace(',', '.'))
    if (!v || v < 50 || v > 150) return toast('Enter waist in cm')
    update((d) => ({ ...d, waist: { ...d.waist, [today]: v } }))
    setCm('')
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    toast(`Waist ${v} cm logged`)
  }
  const waistDates = Object.keys(db.waist).sort()
  const waistLast = waistDates.length ? db.waist[waistDates[waistDates.length - 1]] : null
  const waistFirst = waistDates.length ? db.waist[waistDates[0]] : null

  return (
    <div className="flex flex-col">
      <section className="rounded-2xl border-2 border-ink p-4">
        <Label className="mb-3">Morning weigh-in · {nice(today)}</Label>
        <div className="flex gap-3">
          <div className="relative flex-1 min-w-0">
            <input
              inputMode="decimal"
              aria-label="Weight in kg"
              value={kg}
              onChange={(e) => setKg(e.target.value.replace(/[^0-9.,]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && saveKg()}
              placeholder={avg ? f1(avg) : String(START)}
              className={INPUT}
            />
            <span className={UNIT}>kg</span>
          </div>
          <Btn size="lg" variant="dark" onClick={saveKg} className="w-[108px] shrink-0">
            {db.weights[today] ? 'Update' : 'Save'}
          </Btn>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3 mt-3">
        <Stat label="7-day avg" value={avg ? f1(avg) : '—'} sub="kg" />
        <Stat label="vs last wk" value={avg && prev ? signed(avg - prev) : '—'} sub="kg" />
        <Stat label={`To ${GOAL}`} value={avg ? f1(Math.max(0, GOAL - avg)) : f1(GOAL - START)} sub="kg to go" />
      </div>

      <div className={`mt-3 rounded-2xl p-4 font-bold text-[15px] leading-snug ${status.tone === 'act' ? 'bg-ocean-soft border-2 border-ocean' : 'bg-soft'}`}>{status.text}</div>

      <div className="mt-5">
        <WeightChart weights={db.weights} />
      </div>

      <section className="mt-5 rounded-2xl border-2 border-line p-4">
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <Label>Waist at navel · weekly</Label>
          {waistLast && (
            <div className="text-[15px] font-bold shrink-0">
              {waistLast} cm{waistFirst && waistDates.length > 1 ? <span className="text-sub"> ({signed(waistLast - waistFirst)})</span> : null}
            </div>
          )}
        </div>
        <div className="flex gap-3">
          <div className="relative flex-1 min-w-0">
            <input
              inputMode="decimal"
              aria-label="Waist in cm"
              value={cm}
              onChange={(e) => setCm(e.target.value.replace(/[^0-9.,]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && saveCm()}
              placeholder={waistLast ? String(waistLast) : '—'}
              className={INPUT}
            />
            <span className={UNIT}>cm</span>
          </div>
          <Btn size="lg" variant="dark" onClick={saveCm} className="w-[108px] shrink-0">
            Save
          </Btn>
        </div>
      </section>

      {dates.length > 0 && (
        <section className="mt-5">
          <Label className="mb-1">Recent weigh-ins</Label>
          <div className="flex flex-col divide-y-2 divide-soft">
            {dates
              .slice(-7)
              .reverse()
              .map((d) => (
                <div key={d} className="min-h-[52px] flex items-center justify-between gap-3 py-1.5">
                  <span className="text-base font-semibold">{niceDow(d)}</span>
                  <span className="flex items-center gap-3">
                    <b className="text-lg">{db.weights[d]} kg</b>
                    <IconBtn
                      aria-label={`Delete ${niceDow(d)} weigh-in`}
                      onClick={() =>
                        update((x) => {
                          const w = { ...x.weights }
                          delete w[d]
                          return { ...x, weights: w }
                        })
                      }
                    >
                      <IconTrash className="w-5 h-5" />
                    </IconBtn>
                  </span>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  )
}

function WeightChart({ weights }: { weights: Record<string, number> }) {
  const today = ymd()
  const days = 56
  const pts: { i: number; v: number }[] = []
  const avg: { i: number; v: number }[] = []
  for (let i = 0; i < days; i++) {
    const d = addDays(today, i - days + 1)
    if (weights[d]) pts.push({ i, v: weights[d] })
    const a = avg7(weights, d)
    if (a && Object.keys(weights).some((k) => k <= d)) avg.push({ i, v: a })
  }
  if (pts.length < 2)
    return <div className="rounded-2xl bg-soft h-40 grid place-items-center text-[15px] font-bold text-sub px-6 text-center">Chart appears after a couple of weigh-ins</div>
  const vals = [...pts.map((p) => p.v), ...avg.map((p) => p.v)]
  const lo = Math.floor(Math.min(...vals) - 0.5)
  const hi = Math.ceil(Math.max(...vals) + 0.5)
  const W = 340
  const H = 160
  const x = (i: number) => 8 + (i / (days - 1)) * (W - 40)
  const y = (v: number) => 10 + (1 - (v - lo) / (hi - lo || 1)) * (H - 30)
  const line = avg.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')
  const ticks = [lo, (lo + hi) / 2, hi]
  return (
    <div className="rounded-2xl border-2 border-line p-4">
      <div className="flex items-center justify-between gap-3">
        <Label>Weight · last 8 weeks</Label>
      </div>
      <div className="flex items-center gap-4 mt-2 text-[13px] font-bold text-sub">
        <span className="flex items-center gap-2">
          <span className="w-5 h-1 rounded bg-ink" /> 7-day avg
        </span>
        <span className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-ocean-bright border-[1.5px] border-ocean-deep" /> daily
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-2" role="img" aria-label="Weight chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={8} x2={W - 32} y1={y(t)} y2={y(t)} stroke="#e4e4e7" strokeWidth={1} />
            <text x={W - 28} y={y(t) + 4} fontSize="12" fontWeight="700" fill="#3f3f46">
              {t % 1 ? t.toFixed(1) : t}
            </text>
          </g>
        ))}
        {pts.map((p) => (
          <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={3.5} fill="#48cae4" stroke="#023e8a" strokeWidth={1.25} />
        ))}
        <path d={line} fill="none" stroke="#0a0a0a" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  )
}

/* ---------------- Lifts ---------------- */

function Lifts() {
  const { db, update } = useDB()
  const b = [...bests(db.sessions).entries()].sort((a, c) => (a[1].last < c[1].last ? 1 : -1))
  const recent = [...db.sessions].reverse().slice(0, 8)
  if (!db.sessions.length)
    return <div className="rounded-2xl bg-soft p-4 py-6 text-center text-[15px] font-bold text-sub">Finish your first workout and your bests show up here.</div>
  return (
    <div className="flex flex-col">
      <section>
        <Label className="mb-1">Best sets</Label>
        <div className="flex flex-col divide-y-2 divide-soft">
          {b.map(([ex, v]) => (
            <div key={ex} className="min-h-[52px] py-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-base font-extrabold leading-tight">{ex}</div>
                <div className="text-sm font-semibold text-sub mt-0.5">
                  {v.count}× logged · last {nice(v.last)}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-extrabold leading-tight">
                  {TIMED.has(ex) ? (
                    `${v.r} min`
                  ) : (
                    <>
                      {fmtW(v.w)}
                      {v.w ? <span className="text-sm"> {v.unit}</span> : null} × {v.r}
                    </>
                  )}
                </div>
                <div className="text-sm font-semibold text-sub mt-0.5">{nice(v.date)}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-5">
        <Label className="mb-2">Recent workouts</Label>
        <div className="flex flex-col gap-3">
          {recent.map((s) => {
            const d = dayTitle(s.dayId)
            const sets = s.items.reduce((n, it) => n + it.sets.length, 0)
            return (
              <div key={s.id} className="rounded-2xl bg-soft p-4 py-3 min-h-[68px] flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-base font-extrabold leading-tight">
                    {d.label} · {d.name}
                  </div>
                  <div className="text-sm font-semibold text-sub mt-0.5">
                    {niceDow(s.date)} · {sets} sets · {hmm(s.end - s.start)}
                  </div>
                </div>
                <IconBtn
                  variant="outline"
                  aria-label="Delete workout"
                  onClick={() => confirm(`Delete ${d.label} from ${niceDow(s.date)}?`) && update((x) => ({ ...x, sessions: x.sessions.filter((y) => y.id !== s.id) }))}
                  className="border-line"
                >
                  <IconTrash className="w-5 h-5" />
                </IconBtn>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

/* ---------------- Runs ---------------- */

function Runs({ toast }: { toast: (m: string) => void }) {
  const { db, update } = useDB()
  const [km, setKm] = useState('')
  const [min, setMin] = useState('')
  const wk = weekKey()
  const weekRuns = db.runs.filter((r) => weekKey(r.date) === wk)
  const weekKm = weekRuns.reduce((n, r) => n + r.km, 0)
  const pace = (r: { km: number; min: number }) => (r.km ? `${mmss((r.min * 60) / r.km)} /km` : '—')
  const k = parseFloat(km.replace(',', '.'))
  const m = parseFloat(min.replace(',', '.'))
  const save = () => {
    if (!k || !m) return toast('Add km and minutes')
    update((d) => ({ ...d, runs: [...d.runs, { id: uid(), date: ymd(), km: k, min: m }] }))
    setKm('')
    setMin('')
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    toast(`Run saved · ${pace({ km: k, min: m })}`)
  }
  return (
    <div className="flex flex-col">
      <section className="rounded-2xl border-2 border-ink p-4">
        <Label className="mb-3">Log a run · {nice(ymd())}</Label>
        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <input inputMode="decimal" aria-label="Distance in km" value={km} onChange={(e) => setKm(e.target.value.replace(/[^0-9.,]/g, ''))} placeholder="5" className={INPUT} />
            <span className={UNIT}>km</span>
          </div>
          <div className="relative">
            <input inputMode="decimal" aria-label="Time in minutes" value={min} onChange={(e) => setMin(e.target.value.replace(/[^0-9.,]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && save()} placeholder="30" className={INPUT} />
            <span className={UNIT}>min</span>
          </div>
        </div>
        <Btn size="lg" variant="dark" onClick={save} className="w-full mt-3">
          {k > 0 && m > 0 ? `Save run · ${pace({ km: k, min: m })}` : 'Save run'}
        </Btn>
      </section>
      <div className="grid grid-cols-2 gap-3 mt-3">
        <Stat label="This week" value={`${+weekKm.toFixed(1)} km`} sub={`${weekRuns.length} run${weekRuns.length === 1 ? '' : 's'}`} />
        <Stat label="All time" value={`${+db.runs.reduce((n, r) => n + r.km, 0).toFixed(1)} km`} sub={`${db.runs.length} runs`} />
      </div>
      <div className="mt-3 rounded-2xl bg-soft p-4 text-[15px] font-bold leading-snug">Run day? Add ~300 kcal — glass of milk + bigger dinner.</div>
      {db.runs.length > 0 && (
        <section className="mt-5">
          <Label className="mb-1">Recent runs</Label>
          <div className="flex flex-col divide-y-2 divide-soft">
            {[...db.runs]
              .reverse()
              .slice(0, 12)
              .map((r) => (
                <div key={r.id} className="min-h-[52px] py-2 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-base font-extrabold leading-tight">
                      {r.km} km · {+r.min.toFixed(1)} min
                    </div>
                    <div className="text-sm font-semibold text-sub mt-0.5">
                      {niceDow(r.date)} · {pace(r)}
                    </div>
                  </div>
                  <IconBtn aria-label="Delete run" onClick={() => update((d) => ({ ...d, runs: d.runs.filter((x) => x.id !== r.id) }))}>
                    <IconTrash className="w-5 h-5" />
                  </IconBtn>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  )
}

/* ---------------- Photos ---------------- */

function Photos({ toast }: { toast: (m: string) => void }) {
  const today = ymd()
  const cycle = currentCycle(today)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [view, setView] = useState<Photo | null>(null)
  const [pose, setPose] = useState<Pose>('front')
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const pending = useRef<Pose>('front')

  const reload = async () => {
    try {
      const all = await listPhotos()
      all.sort((a, b) => (a.cycle === b.cycle ? 0 : a.cycle < b.cycle ? -1 : 1))
      setPhotos(all)
    } catch {
      toast('Photo storage isn’t available in this browser')
    }
  }
  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const m: Record<string, string> = {}
    photos.forEach((p) => (m[p.id] = URL.createObjectURL(p.blob)))
    setUrls(m)
    return () => Object.values(m).forEach((u) => URL.revokeObjectURL(u))
  }, [photos])

  const current = photos.filter((p) => p.cycle === cycle)
  const slot = (ps: Pose, list = current) => list.find((p) => p.pose === ps)
  const doneCount = POSES.filter((p) => slot(p.id)).length
  const cycles = [...new Set(photos.map((p) => p.cycle))].sort()
  const past = cycles.filter((c) => c !== cycle).reverse()
  const first = cycles[0]
  const last = cycles[cycles.length - 1]

  const pick = (ps: Pose) => {
    pending.current = ps
    file.current?.click()
  }
  const onFile = async (f: File) => {
    setBusy(true)
    try {
      const blob = await compress(f)
      const existing = slot(pending.current)
      await savePhoto({ id: existing?.id ?? uid(), cycle, pose: pending.current, date: today, blob })
      await reload()
      window.dispatchEvent(new Event(PHOTOS_CHANGED))
      toast(`${POSES.find((p) => p.id === pending.current)!.label} photo saved`)
    } catch {
      toast('Couldn’t read that photo — try another')
    } finally {
      setBusy(false)
    }
  }
  const remove = async (p: Photo) => {
    if (!confirm('Delete this photo from the app?')) return
    await deletePhoto(p.id)
    setView(null)
    await reload()
    window.dispatchEvent(new Event(PHOTOS_CHANGED))
  }

  return (
    <div className="flex flex-col gap-5">
      {doneCount < 3 ? (
        <div className="rounded-2xl bg-ocean-soft border-2 border-ocean p-4">
          <Label className="text-ocean-deep">{doneCount}/3 done</Label>
          <div className="text-xl font-extrabold leading-tight mt-1">
            {dueText(Math.round((parseYmd(today).getTime() - parseYmd(cycleDate(cycle)).getTime()) / 864e5))}
          </div>
          <p className="text-[15px] font-semibold text-sub mt-1">Front, side and back. Same mirror, same light, morning before food.</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-soft p-4">
          <Label>This month done</Label>
          <div className="text-xl font-extrabold leading-tight mt-1">Next photos: {niceDow(nextDue(today))}</div>
        </div>
      )}

      <section>
        <Label className="mb-2">{cycleLabel(cycle)}</Label>
        <div className="grid grid-cols-3 gap-3">
          {POSES.map((ps) => {
            const p = slot(ps.id)
            return p ? (
              <button key={ps.id} onClick={() => setView(p)} className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-soft">
                {urls[p.id] && <img src={urls[p.id]} alt={`${ps.label} ${p.date}`} className="absolute inset-0 w-full h-full object-cover" />}
                <span className="absolute left-2 bottom-2 rounded-lg bg-ink/80 text-white text-xs font-extrabold uppercase tracking-wider px-2 py-1">{ps.label}</span>
              </button>
            ) : (
              <button
                key={ps.id}
                disabled={busy}
                onClick={() => pick(ps.id)}
                className="aspect-[3/4] rounded-2xl border-2 border-dashed border-ocean bg-white text-ocean-deep flex flex-col items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <IconCamera className="w-8 h-8" />
                <span className="text-[15px] font-extrabold">{ps.label}</span>
              </button>
            )
          })}
        </div>
      </section>

      {first && last && first !== last && (
        <section className="rounded-2xl border-2 border-line p-4">
          <Label className="mb-3">Then vs now</Label>
          <Segmented<Pose> value={pose} onChange={setPose} options={POSES} />
          <div className="grid grid-cols-2 gap-3 mt-3">
            {[first, last].map((c) => {
              const p = slot(pose, photos.filter((x) => x.cycle === c))
              return (
                <div key={c}>
                  <div className="aspect-[3/4] rounded-xl overflow-hidden bg-soft relative">
                    {p && urls[p.id] ? (
                      <img src={urls[p.id]} alt={`${pose} ${c}`} className="absolute inset-0 w-full h-full object-cover" />
                    ) : (
                      <span className="absolute inset-0 grid place-items-center text-[15px] font-bold text-sub">No photo</span>
                    )}
                  </div>
                  <div className="text-[15px] font-extrabold mt-1.5 text-center">{cycleLabel(c)}</div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <Label className="mb-2">Earlier months</Label>
          <div className="flex flex-col gap-3">
            {past.map((c) => (
              <div key={c}>
                <div className="text-base font-extrabold mb-1.5">{cycleLabel(c)}</div>
                <div className="grid grid-cols-3 gap-3">
                  {POSES.map((ps) => {
                    const p = slot(ps.id, photos.filter((x) => x.cycle === c))
                    return p ? (
                      <button key={ps.id} onClick={() => setView(p)} className="relative aspect-[3/4] rounded-xl overflow-hidden bg-soft">
                        {urls[p.id] && <img src={urls[p.id]} alt={`${ps.label} ${c}`} className="absolute inset-0 w-full h-full object-cover" />}
                      </button>
                    ) : (
                      <div key={ps.id} className="aspect-[3/4] rounded-xl bg-soft grid place-items-center text-sm font-bold text-sub">—</div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="text-[15px] font-semibold text-sub">
        Photos stay on this phone only — they’re not uploaded anywhere and not in the backup file, so keep the originals in your camera roll too.
      </p>

      <input
        ref={file}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
          e.target.value = ''
        }}
      />

      {view && (
        <Sheet open title={`${POSES.find((p) => p.id === view.pose)!.label} · ${niceDow(view.date)}`} onClose={() => setView(null)}>
          {urls[view.id] && <img src={urls[view.id]} alt="" className="w-full max-h-[60dvh] object-contain rounded-2xl bg-soft" />}
          <div className="grid grid-cols-2 gap-3 mt-4">
            {view.cycle === cycle ? (
              <Btn
                variant="primary"
                size="lg"
                onClick={() => {
                  setView(null)
                  pick(view.pose)
                }}
              >
                Retake
              </Btn>
            ) : (
              <span />
            )}
            <Btn variant="outline" size="lg" onClick={() => remove(view)}>
              Delete
            </Btn>
          </div>
        </Sheet>
      )}
    </div>
  )
}

/* ---------------- Backup ---------------- */

function DataSheet({ open, onClose, toast }: { open: boolean; onClose: () => void; toast: (m: string) => void }) {
  const { db, update } = useDB()
  const file = useRef<HTMLInputElement>(null)

  const exportData = async () => {
    const name = `gym-backup-${ymd()}.json`
    const blob = new Blob([JSON.stringify({ ...db, active: null }, null, 1)], { type: 'application/json' })
    const f = new File([blob], name, { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: name })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 2000)
      }
      update((d) => ({ ...d, lastBackup: Date.now() }))
      toast('Backup saved')
    } catch {
      /* share cancelled */
    }
  }

  const importData = async (fl: File) => {
    try {
      const parsed = normalise(JSON.parse(await fl.text())) as DB
      if (!Array.isArray(parsed.sessions)) throw new Error('bad')
      if (!confirm(`Replace everything on this phone with the backup (${parsed.sessions.length} workouts, ${Object.keys(parsed.weights).length} weigh-ins)?`)) return
      update((d) => ({ ...parsed, active: d.active, lastBackup: Date.now() }))
      toast('Backup restored')
      onClose()
    } catch {
      toast('That file isn’t a gym backup')
    }
  }

  return (
    <Sheet open={open} title="Backup & data" onClose={onClose}>
      <p className="text-[15px] font-semibold leading-snug">
        Everything is stored on this phone only. Save a backup every couple of weeks — before a new phone or clearing Safari data.
      </p>
      <div className="grid grid-cols-3 gap-3 mt-4">
        <Stat label="Workouts" value={String(db.sessions.length)} />
        <Stat label="Weights" value={String(Object.keys(db.weights).length)} />
        <Stat label="Runs" value={String(db.runs.length)} />
      </div>
      <p className="text-[15px] font-semibold text-sub mt-4">Last backup: {db.lastBackup ? niceDow(ymd(new Date(db.lastBackup))) : 'never'}</p>
      <div className="flex flex-col gap-3 mt-5">
        <Btn size="lg" variant="primary" onClick={exportData} className="w-full">
          Save backup file
        </Btn>
        <Btn size="lg" variant="outline" onClick={() => file.current?.click()} className="w-full">
          Restore from backup
        </Btn>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) importData(f)
          e.target.value = ''
        }}
      />
    </Sheet>
  )
}
