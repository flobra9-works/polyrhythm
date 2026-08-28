import { useCallback, useRef, useState } from 'react'
import { arcPath, clamp, cn, MAX_BPM, MIN_BPM, polar } from '@/lib/utils'
import { haptic } from '@/lib/device'
import { SectionLabel } from './ui'

/** The dial sweeps 270°, from -135° (bottom left) to +135° (bottom right). */
const START_DEG = -135
const SWEEP_DEG = 270
const TICKS = 27

interface Props {
  bpm: number
  onChange: (bpm: number) => void
}

export function BpmDial({ bpm, onChange }: Props) {
  const [dragging, setDragging] = useState(false)
  const drag = useRef({ active: false, startY: 0, startBpm: 120 })

  const angle = START_DEG + ((bpm - MIN_BPM) / (MAX_BPM - MIN_BPM)) * SWEEP_DEG

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      if (!drag.current.active) return
      const delta = drag.current.startY - e.clientY
      onChange(Math.round(clamp(drag.current.startBpm + delta * 0.5, MIN_BPM, MAX_BPM)))
    },
    [onChange],
  )

  const onPointerUp = useCallback(() => {
    drag.current.active = false
    setDragging(false)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
  }, [onPointerMove])

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault()
    drag.current = { active: true, startY: e.clientY, startBpm: bpm }
    setDragging(true)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }

  const nudge = (delta: number) => {
    haptic(8)
    onChange(clamp(bpm + delta, MIN_BPM, MAX_BPM))
  }

  const needle = polar(60, 60, 30, angle)

  return (
    <div className="flex flex-col items-center gap-3">
      <SectionLabel>BPM</SectionLabel>

      <div
        role="slider"
        tabIndex={0}
        aria-label="Tempo"
        aria-valuemin={MIN_BPM}
        aria-valuemax={MAX_BPM}
        aria-valuenow={bpm}
        onPointerDown={onPointerDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') nudge(1)
          if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') nudge(-1)
        }}
        className={cn(
          'relative h-28 w-28 touch-none select-none rounded-full transition-all duration-200',
          dragging ? 'cursor-grabbing glow-turquoise' : 'cursor-grab hover:glow-turquoise',
        )}
      >
        <svg viewBox="0 0 120 120" className="h-full w-full">
          <circle cx="60" cy="60" r="54" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
          <path
            d={arcPath(60, 60, 54, START_DEG, angle)}
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {Array.from({ length: TICKS }).map((_, i) => {
            const deg = START_DEG + (i / (TICKS - 1)) * SWEEP_DEG
            const inner = polar(60, 60, 46, deg)
            const outer = polar(60, 60, 50, deg)
            const major = i % 5 === 0
            return (
              <line
                key={i}
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="hsl(var(--muted-foreground))"
                strokeWidth={major ? 1.5 : 0.5}
                opacity={major ? 0.6 : 0.3}
              />
            )
          })}

          <circle cx="60" cy="60" r="40" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="1" />
          <line
            x1="60"
            y1="60"
            x2={needle.x}
            y2={needle.y}
            stroke="hsl(var(--primary))"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="60" cy="60" r="3" fill="hsl(var(--primary))" />
        </svg>
      </div>

      <div className="font-display text-4xl font-bold tabular-nums tracking-tight text-primary">{bpm}</div>

      <div className="flex gap-1.5">
        {[-10, -1, 1, 10].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => nudge(d)}
            className="rounded-lg border border-border/40 bg-secondary/60 px-2.5 py-1 text-xs font-medium transition-all hover:bg-accent hover:text-accent-foreground active:scale-95"
          >
            {d > 0 ? `+${d}` : d}
          </button>
        ))}
      </div>
    </div>
  )
}
