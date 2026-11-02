import { useEffect, type ReactNode } from 'react'
import type React from 'react'

/* ---------- Icons (stroke, 24px) ---------- */
type IconProps = { className?: string }
const svg = (d: ReactNode) =>
  function Icon({ className = 'w-6 h-6' }: IconProps) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
        {d}
      </svg>
    )
  }

export const IconDumbbell = svg(
  <>
    <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
  </>,
)
export const IconFood = svg(
  <>
    <path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5M17 21V3c-2.2 0-4 2.5-4 7v4h4" />
  </>,
)
export const IconChart = svg(
  <>
    <path d="M3 20h18M6 16l4-5 3 3 5-7" />
  </>,
)
export const IconCheck = svg(<path d="M4.5 12.5l5 5L19.5 7" />)
export const IconSwap = svg(
  <>
    <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
  </>,
)
export const IconX = svg(<path d="M6 6l12 12M18 6L6 18" />)
export const IconLeft = svg(<path d="M15 5l-7 7 7 7" />)
export const IconCamera = svg(
  <>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </>,
)
export const IconDown = svg(<path d="M5 9l7 7 7-7" />)
export const IconRight = svg(<path d="M9 5l7 7-7 7" />)
export const IconPlus = svg(<path d="M12 5v14M5 12h14" />)
export const IconUp = svg(<path d="M12 19V5M5 12l7-7 7 7" />)
export const IconLock = svg(
  <>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
)
export const IconGear = svg(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </>,
)
export const IconTrash = svg(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />)

/* ---------- Design system: buttons, labels, cards ----------
   Sizes (every tap target ≥ 44px):
     lg  h-14 (56)  rounded-2xl  text-[17px]  — primary actions (Save, Finish, Next)
     md  h-12 (48)  rounded-xl   text-base    — secondary actions
     sm  h-11 (44)  rounded-xl   text-[15px]  — inline/compact actions (Swap, +Set, unit)
   Variants: primary (ocean/white) · dark (ink/white) · outline (2px ink) · soft (grey)
*/
export type BtnSize = 'lg' | 'md' | 'sm'
export type BtnVariant = 'primary' | 'dark' | 'outline' | 'soft'

const BTN_SIZE: Record<BtnSize, string> = {
  lg: 'h-14 px-5 rounded-2xl text-[17px] gap-2',
  md: 'h-12 px-4 rounded-xl text-base gap-2',
  sm: 'h-11 px-3.5 rounded-xl text-[15px] gap-1.5',
}
const BTN_VARIANT: Record<BtnVariant, string> = {
  primary: 'bg-ocean text-white active:bg-ocean-deep',
  dark: 'bg-ink text-white active:bg-sub',
  outline: 'bg-white text-ink border-2 border-ink active:bg-soft',
  soft: 'bg-soft text-ink active:bg-line',
}

export const btn = (variant: BtnVariant = 'primary', size: BtnSize = 'md', extra = '') =>
  `inline-flex items-center justify-center font-bold select-none transition-colors disabled:opacity-40 ${BTN_SIZE[size]} ${BTN_VARIANT[variant]} ${extra}`

export function Btn({
  variant = 'primary',
  size = 'md',
  className = '',
  ...rest
}: { variant?: BtnVariant; size?: BtnSize } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...rest} className={btn(variant, size, className)} />
}

/** 44×44 icon-only button */
export function IconBtn({ className = '', variant = 'soft', ...rest }: { variant?: BtnVariant } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...rest} className={`w-11 h-11 shrink-0 rounded-xl grid place-items-center transition-colors ${BTN_VARIANT[variant]} ${className}`} />
}

/** Small caps section label — the only "small text" style in the app */
export function Label({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`text-xs font-extrabold uppercase tracking-wider text-sub ${className}`}>{children}</div>
}

/* ---------- Bottom sheet ---------- */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button aria-label="Close" className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="slideup relative bg-white rounded-t-3xl max-h-[90dvh] flex flex-col pb-safe max-w-[520px] w-full mx-auto">
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line" />
        <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-4 border-b-2 border-soft">
          <h2 className="text-xl font-extrabold leading-tight min-w-0 break-words">{title}</h2>
          <IconBtn onClick={onClose} aria-label="Close" className="rounded-full">
            <IconX className="w-5 h-5" />
          </IconBtn>
        </div>
        <div className="overflow-y-auto px-5 pt-4 pb-6">{children}</div>
      </div>
    </div>
  )
}

/* ---------- Segmented control ---------- */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid bg-soft rounded-2xl p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`h-11 rounded-xl text-[15px] font-bold transition-colors truncate px-2 ${value === o.id ? 'bg-ink text-white' : 'text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-soft rounded-2xl p-4 h-full flex flex-col min-w-0">
      <Label className="leading-tight">{label}</Label>
      <div className="mt-auto pt-1">
        <div className="text-2xl font-extrabold leading-tight">{value}</div>
        {sub && <div className="text-[15px] font-semibold text-sub leading-snug">{sub}</div>}
      </div>
    </div>
  )
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null
  return (
    <div className="fixed left-5 right-5 top-[max(env(safe-area-inset-top),12px)] z-[60] pop max-w-[480px] mx-auto">
      <div className="bg-ink text-white rounded-2xl px-4 py-3 text-base font-bold text-center shadow-xl">{msg}</div>
    </div>
  )
}
