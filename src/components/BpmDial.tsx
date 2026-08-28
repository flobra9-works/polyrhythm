import { useCallback, useRef, useState } from 'react'
import { arcPath, clamp, cn, MAX_BPM, MIN_BPM, polar } from '@/lib/utils'
import { haptic } from '@/lib/device'
import { useT } from '@/lib/i18n'
import { SectionLabel } from './ui'

/** The dial sweeps 270°, from -135° (bottom left) to +135° (bottom right). */
const START_DEG = -135
const SWEEP_DEG = 270
const TICKS = 27

/** How much tempo one degree of rotation is worth. */
const BPM_PER_DEGREE = 0.55
/** Closer to the centre than this, the angle is too noisy to steer by. */
const DEAD_ZONE_PX = 14

interface Props {
  bpm: number
  onChange: (bpm: number) => void
  /** `compact` shows the number inside the knob and drops the nudge buttons. */
  variant?: 'full' | 'compact'
}

export function BpmDial({ bpm, onChange, variant = 'full' }: Props) {
  const { t } = useT()
  const [dragging, setDragging] = useState(false)
  const knob = useRef<HTMLDivElement>(null)
  const drag = useRef({ active: false, lastAngle: 0, accumulated: 0, startBpm: 120 })

  const compact = variant === 'compact'
  const angle = START_DEG + ((bpm - MIN_BPM) / (MAX_BPM - MIN_BPM)) * SWEEP_DEG

  /** Pointer angle around the knob centre, in degrees. */
  const angleAt = (e: PointerEvent | React.PointerEvent): number | null => {
    const box = knob.current?.getBoundingClientRect()
    if (!box) return null
    const dx = e.clientX - (box.left + box.width / 2)
    const dy = e.clientY - (box.top + box.height / 2)
    if (Math.hypot(dx, dy) < DEAD_ZONE_PX) return null
    return (Math.atan2(dy, dx) * 180) / Math.PI
  }

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      if (!drag.current.active) return
      const now = angleAt(e)
      if (now === null) return

      // Turning past the 180° seam must not read as a jump the other way round.
      let delta = now - drag.current.lastAngle
      if (delta > 180) delta -= 360
      if (delta < -180) delta += 360

      drag.current.lastAngle = now
      drag.current.accumulated += delta
      onChange(Math.round(clamp(drag.current.startBpm + drag.current.accumulated * BPM_PER_DEGREE, MIN_BPM, MAX_BPM)))
    },
    [onChange],
  )

  const onPointerUp = useCallback(() => {
    drag.current.active = false
    setDragging(false)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerUp)
  }, [onPointerMove])

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault()
    const start = angleAt(e)
    // A press right on the centre carries no direction — wait for a real grab.
    if (start === null) return

    drag.current = { active: true, lastAngle: start, accumulated: 0, startBpm: bpm }
    setDragging(true)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
  }

  const nudge = (delta: number) => {
    haptic(8)
    onChange(clamp(bpm + delta, MIN_BPM, MAX_BPM))
  }

  const needle = polar(60, 60, compact ? 26 : 30, angle)

  const dial = (
    <div
      ref={knob}
      role="slider"
      tabIndex={0}
      aria-label={t('common.tempo')}
      aria-valuemin={MIN_BPM}
      aria-valuemax={MAX_BPM}
      aria-valuenow={bpm}
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') nudge(1)
        if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') nudge(-1)
      }}
      className={cn(
        'relative touch-none select-none rounded-full transition-all duration-200',
        compact ? 'h-[4.75rem] w-[4.75rem]' : 'h-28 w-28',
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
          opacity={compact ? 0.45 : 1}
        />
        {compact ? (
          <text
            x="60"
            y="60"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="30"
            fontWeight="700"
            fill="hsl(var(--primary))"
            fontFamily="var(--font-display)"
            style={{ pointerEvents: 'none' }}
          >
            {bpm}
          </text>
        ) : (
          <circle cx="60" cy="60" r="3" fill="hsl(var(--primary))" />
        )}
      </svg>
    </div>
  )

  if (compact) return dial

  return (
    <div className="flex flex-col items-center gap-3">
      <SectionLabel>BPM</SectionLabel>
      {dial}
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
