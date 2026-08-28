import { clamp, MAX_BPM, MIN_BPM } from '@/lib/utils'
import { haptic } from '@/lib/device'

/**
 * Jump the tempo in useful sizes. ±1 is on the stepper; these are for actually
 * changing gear, which is what practising at graded speeds needs.
 */
export function BpmQuick({
  bpm,
  onChange,
  steps = [-10, -5, 5, 10],
}: {
  bpm: number
  onChange: (bpm: number) => void
  steps?: number[]
}) {
  return (
    <div className="flex justify-center gap-1.5">
      {steps.map((d) => (
        <button
          key={d}
          type="button"
          onClick={() => {
            haptic(8)
            onChange(clamp(bpm + d, MIN_BPM, MAX_BPM))
          }}
          className="rounded-lg border border-border/40 bg-secondary/60 px-2.5 py-1 text-xs font-medium tabular-nums transition-all hover:bg-accent hover:text-accent-foreground active:scale-95"
        >
          {d > 0 ? `+${d}` : d}
        </button>
      ))}
    </div>
  )
}
