# Design rules (mobile-first, bright, high-contrast)

Phone widths to support: 375 (iPhone SE/mini), 390 (iPhone 13–16), 430 (Pro Max). Max app width 520px.

## Colour
| Token | Hex | Use |
|---|---|---|
| `ink` | #0a0a0a | Main text, dark buttons, borders on inputs |
| `sub` | #3f3f46 | Secondary text only (never lighter grey for text) |
| `line` | #d4d4d8 | Hairline borders on cards |
| `soft` | #f4f4f5 | Soft button / card backgrounds |
| `ocean` | #0077b6 | Accent fill. **Always white text/icons on it.** Primary buttons, active states, ticks |
| `ocean-deep` | #023e8a | Text/borders on `ocean-soft`; pressed state |
| `ocean-soft` | #e3f2fd | Tinted background for done/selected rows & cards (with `border-ocean`) |
| `ocean-bright` | #48cae4 | Accent text/progress **on black backgrounds only** |

No lime/green anywhere. Never put ink text on an `ocean` fill.

Mapping from the old lime styles:
- `bg-lime` (selected card/option) → `bg-ocean-soft border-ocean` (text stays ink)
- `bg-lime` (primary action / chip) → `bg-ocean text-white`
- `bg-lime/35` (done row/input) → `bg-ocean-soft border-ocean`
- `bg-ink text-lime` (done tick/checkbox) → `bg-ocean text-white border-ocean`
- `text-lime` on black → `text-ocean-bright`
- `focus:ring-lime` → `focus:ring-ocean/30` (ring-4)

## Spacing
- Screen side padding: `px-5` (20px). Top: `pt-safe` + content.
- Gap between sections/cards: `gap-3` (12px) inside a group, `mt-5` (20px) between groups.
- Card padding: `p-4`. Card radius `rounded-2xl`. Card border `border-2`.
- List rows: min height 52px, `py-3`.

## Type scale (only these)
- Page title: `text-[28px] font-extrabold leading-tight`
- Card / exercise title: `text-xl` (20px) `font-extrabold leading-tight`
- Body: `text-base` (16px) `font-semibold`; secondary body `text-[15px] text-sub`
- Section label: `<Label>` = `text-xs font-extrabold uppercase tracking-wider text-sub` (12px — the smallest text allowed)
- Big numbers in inputs: `text-2xl font-extrabold`

## Buttons (use `Btn` / `btn()` / `IconBtn` from `components/ui.tsx`)
- `lg` h-14 rounded-2xl — primary actions (Save, Finish, Next, Prev)
- `md` h-12 rounded-xl — secondary actions
- `sm` h-11 rounded-xl — compact inline (Swap, + Set, unit toggle)
- Icon-only: `IconBtn` 44×44
- **Every tappable thing ≥ 44×44px.** If a visual pill must be smaller, give it a 44px hit area.
- Same role = same size across all screens.

## Inputs
- Height 56px (`h-14`), `rounded-xl border-2 border-ink`, centered `text-2xl font-extrabold`.
- Font size ≥ 16px always (prevents iOS zoom).
- `inputMode` decimal/numeric so the number pad opens.
