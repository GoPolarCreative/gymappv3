import { useState } from 'react'
import { ADJUST_RULES, BATCHES, DINNER, PREP_TIPS, SMOOTHIES, TARGET, type Aisle, type Ingredient, type Recipe } from '../data/meals'
import { useDB, type DB } from '../lib/db'
import { addDays, nice, parseYmd, weekKey, weeksBetween, ymd } from '../lib/dates'
import { btn, IconCheck, IconRight, Label, Segmented, Sheet } from '../components/ui'

const ANCHOR = '2026-11-02'
const mod = (n: number, m: number) => ((n % m) + m) % m

export function weekMeals(db: DB, wk: string) {
  const i = weeksBetween(ANCHOR, wk)
  const pick = db.weekPick[wk] ?? {}
  const smoothie = SMOOTHIES.find((s) => s.id === pick.smoothie) ?? SMOOTHIES[mod(i, SMOOTHIES.length)]
  const batch = BATCHES.find((b) => b.id === pick.batch) ?? BATCHES[mod(i, BATCHES.length)]
  return { smoothie, batch }
}

const num = (n: number) => String(+n.toFixed(2))
const PLURAL: Record<string, string> = { pouch: 'pouches', scoop: 'scoops', can: 'cans', jar: 'jars', sachet: 'sachets', tub: 'tubs', bottle: 'bottles' }
export function fmtQty(qty: number, unit: string) {
  if (unit === 'g' && qty >= 1000) return `${num(qty / 1000)} kg`
  if (unit === 'ml' && qty >= 1000) return `${num(qty / 1000)} L`
  if (unit === '') return num(qty)
  if (PLURAL[unit] && qty > 1) return `${num(qty)} ${PLURAL[unit]}`
  return `${num(qty)} ${unit}`
}

const AISLES: Aisle[] = ['Meat', 'Produce', 'Fridge', 'Freezer', 'Pantry']

function shoppingList(smoothie: Recipe, batch: Recipe) {
  const map = new Map<string, Ingredient & { key: string }>()
  const add = (ing: Ingredient, mult: number) => {
    const key = `${ing.item}|${ing.unit}`
    const cur = map.get(key)
    if (cur) cur.qty += ing.qty * mult
    else map.set(key, { ...ing, qty: ing.qty * mult, key })
  }
  batch.ingredients.forEach((i) => add(i, 1))
  smoothie.ingredients.forEach((i) => add(i, 7))
  return AISLES.map((a) => ({ aisle: a, items: [...map.values()].filter((i) => i.aisle === a) })).filter((g) => g.items.length)
}

type SheetState = { kind: 'recipe'; recipe: Recipe; batch: boolean } | { kind: 'dinner' } | { kind: 'shop' } | { kind: 'change' } | null

/** Same checkbox everywhere on this screen (meal cards + shopping list) */
function Tick({ on }: { on: boolean }) {
  return (
    <span className={`w-8 h-8 rounded-lg border-2 grid place-items-center shrink-0 transition-colors ${on ? 'bg-ocean border-ocean text-white' : 'bg-white border-ink'}`}>
      {on && <IconCheck className="w-5 h-5" />}
    </span>
  )
}

export default function Food() {
  const { db, update } = useDB()
  const today = ymd()
  const wk = weekKey(today)
  const nextWk = addDays(wk, 7)
  const { smoothie, batch } = weekMeals(db, wk)
  const dow = parseYmd(today).getDay()
  const prepWk = dow === 0 || dow >= 5 ? nextWk : wk
  const prep = weekMeals(db, prepWk)
  const [sheet, setSheet] = useState<SheetState>(null)
  const ticked = db.meals[today] ?? []

  const toggle = (id: string) =>
    update((d) => {
      const cur = d.meals[today] ?? []
      return { ...d, meals: { ...d.meals, [today]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } }
    })

  const meals = [
    { id: 'b', label: 'Breakfast smoothie', name: smoothie.name, kcal: smoothie.kcal, p: smoothie.protein, open: () => setSheet({ kind: 'recipe', recipe: smoothie, batch: false }) },
    { id: 'm2', label: 'Meal 2 · batch or leftovers', name: batch.name, kcal: batch.kcal, p: batch.protein, open: () => setSheet({ kind: 'recipe', recipe: batch, batch: true }) },
    { id: 'd', label: 'Dinner', name: 'Home-cooked plate', kcal: DINNER.kcal, p: DINNER.protein, open: () => setSheet({ kind: 'dinner' }) },
  ]
  const eaten = meals.filter((m) => ticked.includes(m.id))
  const kcal = eaten.reduce((n, m) => n + m.kcal, 0)
  const prot = eaten.reduce((n, m) => n + m.p, 0)

  return (
    <div className="h-full overflow-y-auto">
      <div className="pt-safe px-5 pb-8">
        <header className="pt-1">
          <Label>Week of {nice(wk)}</Label>
          <h1 className="text-[28px] font-extrabold leading-tight">Today’s food</h1>
        </header>

        {/* targets */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Bar label="Calories" value={kcal} target={TARGET.kcal} unit="" />
          <Bar label="Protein" value={prot} target={TARGET.protein} unit="g" />
        </div>

        {/* meals */}
        <div className="flex flex-col gap-3 mt-5">
          {meals.map((m) => {
            const on = ticked.includes(m.id)
            return (
              <div key={m.id} className={`rounded-2xl border-2 flex items-stretch overflow-hidden transition-colors ${on ? 'border-ocean bg-ocean-soft' : 'border-line bg-white'}`}>
                <button
                  onClick={() => toggle(m.id)}
                  aria-label={on ? 'Mark not eaten' : 'Mark eaten'}
                  aria-pressed={on}
                  className={`w-16 shrink-0 grid place-items-center border-r-2 ${on ? 'border-ocean' : 'border-line'}`}
                >
                  <Tick on={on} />
                </button>
                <button onClick={m.open} className="flex-1 min-w-0 text-left p-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <Label>{m.label}</Label>
                    <div className="text-xl font-extrabold leading-tight mt-1">{m.name}</div>
                    <div className="text-[15px] font-semibold text-sub mt-1">
                      ~{m.kcal.toLocaleString()} kcal · {m.p} g protein
                    </div>
                  </div>
                  <IconRight className="w-5 h-5 shrink-0" />
                </button>
              </div>
            )
          })}
        </div>

        {/* prep + shop */}
        <div className="grid grid-cols-2 gap-3 mt-5">
          <button onClick={() => setSheet({ kind: 'recipe', recipe: prep.batch, batch: true })} className="rounded-2xl bg-ink text-white text-left p-4 flex flex-col">
            <span className="text-xs font-extrabold uppercase tracking-wider text-ocean-bright">Weekend cook</span>
            <span className="text-lg font-extrabold leading-tight mt-1">{prep.batch.name}</span>
            <span className="text-[15px] font-semibold text-white/80 mt-auto pt-2">for w/c {nice(prepWk)}</span>
          </button>
          <button onClick={() => setSheet({ kind: 'shop' })} className="rounded-2xl bg-ocean text-white text-left p-4 flex flex-col active:bg-ocean-deep">
            <span className="text-xs font-extrabold uppercase tracking-wider text-white/85">Shopping list</span>
            <span className="text-lg font-extrabold leading-tight mt-1">Batch + 7 smoothies</span>
            <span className="text-[15px] font-semibold text-white/85 mt-auto pt-2">tick as you shop</span>
          </button>
        </div>

        <button onClick={() => setSheet({ kind: 'change' })} className={btn('soft', 'md', 'w-full mt-3')}>
          Change this week’s meals
        </button>

        {/* rules */}
        <div className="mt-5 rounded-2xl border-2 border-line p-4">
          <Label className="mb-2">Prep rules</Label>
          <Bullets items={PREP_TIPS} />
          <Label className="mt-5 mb-2">Adjust</Label>
          <Bullets items={ADJUST_RULES} />
        </div>
      </div>

      {sheet?.kind === 'recipe' && <RecipeSheet recipe={sheet.recipe} batch={sheet.batch} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'dinner' && (
        <Sheet open title="Dinner — home-cooked plate" onClose={() => setSheet(null)}>
          <p className="text-[15px] font-semibold text-sub">
            Whatever’s cooked at home. Aim for ~{DINNER.kcal} kcal and {DINNER.protein} g+ protein:
          </p>
          <ul className="flex flex-col gap-3 mt-4">
            {DINNER.lines.map((l) => (
              <li key={l} className="min-h-[52px] flex items-center rounded-xl bg-soft px-4 py-3 text-base font-bold">
                {l}
              </li>
            ))}
          </ul>
          <p className="text-[15px] font-semibold mt-4">Cook extra — leftovers become tomorrow’s Meal 2.</p>
        </Sheet>
      )}
      {sheet?.kind === 'shop' && <ShopSheet defaultWk={prepWk} thisWk={wk} nextWk={nextWk} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'change' && <ChangeSheet wk={wk} onClose={() => setSheet(null)} />}
    </div>
  )
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5 text-[15px] font-semibold leading-snug">
      {items.map((t) => (
        <li key={t} className="flex gap-3">
          <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-ink shrink-0" />
          <span className="min-w-0">{t}</span>
        </li>
      ))}
    </ul>
  )
}

function Bar({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  const pct = Math.min(100, (value / target) * 100)
  return (
    <div className="rounded-2xl bg-soft p-4">
      <Label>{label}</Label>
      <div className="flex flex-wrap items-baseline gap-x-1 mt-1">
        <span className="text-2xl font-extrabold leading-tight">
          {value.toLocaleString()}
          {unit}
        </span>
        <span className="text-[15px] font-semibold text-sub">
          / {target.toLocaleString()}
          {unit}
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-white mt-3 overflow-hidden">
        <div className="h-full bg-ocean rounded-full transition-[width]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function RecipeSheet({ recipe, batch, onClose }: { recipe: Recipe; batch: boolean; onClose: () => void }) {
  return (
    <Sheet open title={recipe.name} onClose={onClose}>
      <div className="flex flex-wrap gap-2">
        <Tag>{recipe.tag}</Tag>
        <Tag>{recipe.time}</Tag>
        <Tag>{batch ? 'Makes 5' : '1 serve'}</Tag>
      </div>
      <div className="mt-4 rounded-2xl bg-ocean text-white p-4">
        <div className="text-xs font-extrabold uppercase tracking-wider text-white/85">{batch ? 'Per portion' : 'Per smoothie'}</div>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 mt-1">
          <span>
            <span className="text-2xl font-extrabold">~{recipe.kcal.toLocaleString()}</span> <span className="text-base font-bold">kcal</span>
          </span>
          <span>
            <span className="text-2xl font-extrabold">{recipe.protein} g</span> <span className="text-base font-bold">protein</span>
          </span>
        </div>
      </div>
      <p className="text-[15px] font-semibold text-sub mt-3">Dishes: {recipe.dishes}</p>

      <Label className="mt-5 mb-1">Ingredients</Label>
      <ul className="flex flex-col divide-y-2 divide-soft">
        {recipe.ingredients.map((i) => (
          <li key={i.item} className="py-3 flex gap-3 text-base">
            <span className="w-20 shrink-0 font-extrabold">{fmtQty(i.qty, i.unit)}</span>
            <span className="min-w-0 font-semibold">
              {i.item}
              {i.note && <span className="text-sub"> — {i.note}</span>}
            </span>
          </li>
        ))}
      </ul>

      <Label className="mt-5 mb-3">Method</Label>
      <ol className="flex flex-col gap-4">
        {recipe.steps.map((s, n) => (
          <li key={n} className="flex gap-3">
            <span className="w-8 h-8 rounded-lg bg-ink text-white text-[15px] font-extrabold grid place-items-center shrink-0">{n + 1}</span>
            <span className="min-w-0 text-base font-semibold pt-1 leading-snug">{s}</span>
          </li>
        ))}
      </ol>
      {!batch && (
        <div className="mt-5 rounded-2xl bg-soft p-4 text-[15px] font-semibold leading-snug">
          <b>Sunday dry bags:</b> portion the oats, whey, creatine (plus any cocoa / nuts) into 7 zip bags so mornings are milk + bag + fruit + blend.
        </div>
      )}
    </Sheet>
  )
}

const Tag = ({ children }: { children: string }) => <span className="px-3 h-8 inline-flex items-center rounded-lg bg-soft font-bold text-sm">{children}</span>

function ShopSheet({ defaultWk, thisWk, nextWk, onClose }: { defaultWk: string; thisWk: string; nextWk: string; onClose: () => void }) {
  const { db, update } = useDB()
  const [wk, setWk] = useState(defaultWk)
  const { smoothie, batch } = weekMeals(db, wk)
  const groups = shoppingList(smoothie, batch)
  const checked = db.shop[wk] ?? []
  const toggle = (key: string) =>
    update((d) => {
      const cur = d.shop[wk] ?? []
      return { ...d, shop: { ...d.shop, [wk]: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key] } }
    })
  return (
    <Sheet open title="Shopping list" onClose={onClose}>
      <Segmented
        value={wk}
        onChange={setWk}
        options={[
          { id: thisWk, label: `w/c ${nice(thisWk)}` },
          { id: nextWk, label: `w/c ${nice(nextWk)}` },
        ]}
      />
      <p className="text-[15px] font-semibold leading-snug mt-4">
        <b>{batch.name}</b> + 7 × <b>{smoothie.name}</b> smoothie. Check the pantry before you buy.
      </p>
      {groups.map((g) => (
        <div key={g.aisle} className="mt-5">
          <Label className="mb-2">{g.aisle}</Label>
          <div className="flex flex-col gap-2">
            {g.items.map((i) => {
              const on = checked.includes(i.key)
              return (
                <button
                  key={i.key}
                  onClick={() => toggle(i.key)}
                  aria-pressed={on}
                  className={`min-h-[52px] w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left border-2 transition-colors ${on ? 'bg-ocean-soft border-ocean' : 'bg-white border-line'}`}
                >
                  <Tick on={on} />
                  <span className={`min-w-0 text-base leading-snug ${on ? 'line-through text-sub' : ''}`}>
                    <b>{fmtQty(i.qty, i.unit)}</b>{' '}
                    <span className="font-semibold">{i.unit === '' && i.qty > 1 && !i.item.endsWith('s') ? `${i.item}s` : i.item}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </Sheet>
  )
}

function ChangeSheet({ wk, onClose }: { wk: string; onClose: () => void }) {
  const { db, update } = useDB()
  const cur = weekMeals(db, wk)
  const set = (patch: { smoothie?: string; batch?: string }) =>
    update((d) => ({ ...d, weekPick: { ...d.weekPick, [wk]: { ...(d.weekPick[wk] ?? {}), ...patch } } }))
  const reset = () =>
    update((d) => {
      const w = { ...d.weekPick }
      delete w[wk]
      return { ...d, weekPick: w }
    })
  const Opt = ({ r, on, onClick }: { r: Recipe; on: boolean; onClick: () => void }) => (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`w-full text-left rounded-2xl border-2 p-4 flex items-center gap-3 transition-colors ${on ? 'border-ocean bg-ocean-soft' : 'border-line bg-white'}`}
    >
      <div className="flex-1 min-w-0">
        <div className="text-lg font-extrabold leading-tight">{r.name}</div>
        <div className="text-[15px] font-semibold text-sub mt-0.5">
          {r.tag} · ~{r.kcal.toLocaleString()} kcal · {r.protein} g
        </div>
      </div>
      <span className={`w-8 h-8 rounded-full grid place-items-center shrink-0 border-2 ${on ? 'bg-ocean border-ocean text-white' : 'border-line bg-white'}`}>
        {on && <IconCheck className="w-5 h-5" />}
      </span>
    </button>
  )
  return (
    <Sheet open title={`Week of ${nice(wk)}`} onClose={onClose}>
      <p className="text-[15px] font-semibold text-sub leading-snug">Meals rotate automatically each week. Override this week here.</p>
      <Label className="mt-5 mb-2">Smoothie</Label>
      <div className="flex flex-col gap-3">
        {SMOOTHIES.map((s) => (
          <Opt key={s.id} r={s} on={s.id === cur.smoothie.id} onClick={() => set({ smoothie: s.id })} />
        ))}
      </div>
      <Label className="mt-5 mb-2">Batch cook</Label>
      <div className="flex flex-col gap-3">
        {BATCHES.map((b) => (
          <Opt key={b.id} r={b} on={b.id === cur.batch.id} onClick={() => set({ batch: b.id })} />
        ))}
      </div>
      <button onClick={reset} className={btn('soft', 'md', 'w-full mt-5')}>
        Back to the rotation
      </button>
    </Sheet>
  )
}
