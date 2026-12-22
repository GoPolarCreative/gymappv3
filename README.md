# Gym

Personal training + food + progress app. Mobile-first PWA, data stored on the phone (localStorage).

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173 (also on your LAN for phone testing)
```

## Deploy (Vercel)

1. Push this folder to a new GitHub repo.
2. Import it in Vercel — it auto-detects Vite (build `npm run build`, output `dist`).
3. Open the Vercel URL in Safari on your phone → Share → **Add to Home Screen**.

Runs full-screen and works offline once added.

## Where to change things

| What | File |
|---|---|
| Exercises, sets, reps, rest, swap options | `src/data/program.ts` |
| Which machines default to "pin" vs kg | `PIN` set in `src/data/program.ts` |
| Smoothies, batch cooks, dinner guide, targets | `src/data/meals.ts` |
| Weight goal (85 kg) | `GOAL` in `src/screens/Progress.tsx` |

## How it behaves

- **Train**: opens on the next day in the rotation (Day 1 → 4, keeps rolling if you miss one). Bonus unlocks after 4 sessions in a week (Mon–Sun).
- **Openers** come first on Day 3: bike (logged as minutes) → calf raises → core → shoulders & arms. Core is kept off the back and leg days.
- Weight/reps prefill from last time (grey). Tap ✓ to log as-is or type over them.
- Hit the top of the rep range on every set → it suggests going up (+2.5 kg or +1 pin).
- Swaps stick for next time; pick the "Plan" option to switch back.
- Tap the KG/PIN pill to flip an exercise's unit.
- **Food**: smoothie rotates through 4, batch cook through 6 — a new combo each week. Shopping list = batch + 7 smoothies.
- **Progress**: weigh-ins with 7-day average + trend advice, weekly waist, runs, best sets.
- **Backup**: gear icon on Progress → save a JSON backup / restore.
