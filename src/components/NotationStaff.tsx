import { useEffect, useRef } from 'react'
import { BEATS_PER_BAR, comboToSlots } from '@/lib/rhythm'

const TOP = 16
const LINE_GAP = 9
const STAFF_BOTTOM = TOP + 4 * LINE_GAP
const MIDDLE = TOP + 2 * LINE_GAP
const HEIGHT = STAFF_BOTTOM + 16
const LEFT = 50
const RIGHT = 12

const STEM_HEIGHT = 26
/** Horizontal offset of an up-stem from the centre of its note head. */
const STEM_DX = 5.2
const STEM_TOP = MIDDLE - STEM_HEIGHT
const BEAM_THICKNESS = 3
const BEAM_STEP = 6

/** Denser note values need a wider bar, exactly as in engraved music. */
function barWidthFor(slotsPerBar: number): number {
  return 120 + slotsPerBar * 11
}

/**
 * Below roughly this much room per note, heads and beams start to collide.
 * Once an exercise needs more, the staff scrolls instead of shrinking further.
 */
const MIN_PX_PER_SLOT = 11

/** How many flags (or beams) a note of this value carries. */
function flagCount(noteValue: number): number {
  return noteValue === 8 ? 1 : noteValue === 16 ? 2 : 0
}

/** Unbroken stretches of two or more notes — the candidates for a beam. */
function runs(slots: boolean[], offset = 0): number[][] {
  const out: number[][] = []
  let run: number[] = []

  const flush = () => {
    if (run.length >= 2) out.push(run)
    run = []
  }

  slots.forEach((on, i) => {
    if (on) run.push(i + offset)
    else flush()
  })
  flush()

  return out
}

/**
 * Beams never cross a beat, so notes are grouped per beat first — that is what
 * makes the metre readable. Inside a beat, every unbroken run of two or more
 * notes gets beamed; a note standing alone in its beat keeps its flag.
 */
export function beamGroups(slots: boolean[], noteValue: number): number[][] {
  if (noteValue < 8) return []

  const perBeat = slots.length / BEATS_PER_BAR
  if (!Number.isInteger(perBeat) || perBeat < 2) return []

  const out: number[][] = []
  for (let beat = 0; beat < BEATS_PER_BAR; beat++) {
    out.push(...runs(slots.slice(beat * perBeat, (beat + 1) * perBeat), beat * perBeat))
  }
  return out
}

function Note({ x, noteValue, flags, active }: { x: number; noteValue: number; flags: number; active: boolean }) {
  const color = active ? 'hsl(var(--primary))' : 'hsl(var(--foreground))'
  const filled = noteValue >= 4
  const hasStem = noteValue >= 2
  const stemX = x + STEM_DX

  return (
    <g>
      <ellipse
        cx={x}
        cy={MIDDLE}
        rx="5.4"
        ry="4"
        transform={`rotate(-20 ${x} ${MIDDLE})`}
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth="1.4"
      />
      {hasStem && (
        <line
          x1={stemX}
          y1={MIDDLE - 1}
          x2={stemX}
          y2={STEM_TOP}
          stroke={color}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      )}
      {Array.from({ length: flags }).map((_, i) => (
        <path key={i} d={`M ${stemX} ${STEM_TOP + i * BEAM_STEP} q 7 3 6 11 q -2 -6 -6 -7`} fill={color} />
      ))}
    </g>
  )
}

function Beam({ from, to, count }: { from: number; to: number; count: number }) {
  return (
    <g>
      {Array.from({ length: count }).map((_, i) => (
        <rect
          key={i}
          x={from}
          y={STEM_TOP + i * BEAM_STEP}
          width={Math.max(to - from, BEAM_THICKNESS)}
          height={BEAM_THICKNESS}
          fill="hsl(var(--foreground))"
          rx="0.5"
        />
      ))}
    </g>
  )
}

function Rest({ x, noteValue, active }: { x: number; noteValue: number; active: boolean }) {
  const color = active ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))'

  // Whole and half rests are small blocks hanging from / sitting on a staff line.
  if (noteValue <= 2) {
    const y = noteValue === 1 ? TOP + LINE_GAP : TOP + 2 * LINE_GAP - 4
    return <rect x={x - 5} y={y} width="10" height="4" fill={color} />
  }

  if (noteValue === 4) {
    return (
      <path
        d={`M ${x - 2} ${MIDDLE - 12} q 5 5 1 9 q -5 3 -1 7 q -5 -2 -3 -7 q -4 -4 3 -9 Z`}
        fill={color}
        stroke={color}
        strokeWidth="0.8"
      />
    )
  }

  // Eighth and sixteenth rests: a slanted stroke with one or two hooks.
  const hooks = flagCount(noteValue)
  return (
    <g fill={color} stroke={color} strokeWidth="1.1">
      <line x1={x + 3} y1={MIDDLE - 11} x2={x - 2} y2={MIDDLE + 8} strokeLinecap="round" />
      {Array.from({ length: hooks }).map((_, i) => (
        <circle key={i} cx={x + 2.5} cy={MIDDLE - 9 + i * 7} r="1.8" stroke="none" />
      ))}
    </g>
  )
}

/** One bar's worth of notes, rests and beams, positioned from `barStart`. */
function Bar({
  slots,
  noteValue,
  barStart,
  barWidth,
  activeSlot,
}: {
  slots: boolean[]
  noteValue: number
  barStart: number
  barWidth: number
  activeSlot: number
}) {
  const spacing = (barWidth - 26) / slots.length
  const slotX = (i: number) => barStart + spacing * i + spacing / 2
  const groups = beamGroups(slots, noteValue)
  const beamed = new Set(groups.flat())
  const flags = flagCount(noteValue)

  return (
    <g>
      {slots.map((isNote, i) =>
        isNote ? (
          <Note
            key={i}
            x={slotX(i)}
            noteValue={noteValue}
            flags={beamed.has(i) ? 0 : flags}
            active={i === activeSlot}
          />
        ) : (
          <Rest key={i} x={slotX(i)} noteValue={noteValue} active={i === activeSlot} />
        ),
      )}

      {groups.map((group) => (
        <Beam
          key={group[0]}
          from={slotX(group[0]) + STEM_DX - 0.7}
          to={slotX(group[group.length - 1]) + STEM_DX + 0.7}
          count={flags}
        />
      ))}
    </g>
  )
}

function StaffLine({
  bars,
  noteValue,
  barWidth,
  isFirst,
  isLast,
  activeBar,
  activeSlot,
}: {
  bars: boolean[][]
  noteValue: number
  barWidth: number
  isFirst: boolean
  isLast: boolean
  activeBar: number
  activeSlot: number
}) {
  const width = LEFT + RIGHT + bars.length * barWidth

  return (
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} className="w-full">
      {[0, 1, 2, 3, 4].map((i) => (
        <line
          key={i}
          x1={LEFT - 8}
          y1={TOP + i * LINE_GAP}
          x2={width - RIGHT}
          y2={TOP + i * LINE_GAP}
          stroke="hsl(var(--muted-foreground))"
          strokeWidth="0.6"
          opacity="0.55"
        />
      ))}

      {isFirst ? (
        <>
          <rect x={LEFT - 12} y={TOP + LINE_GAP} width="3" height={LINE_GAP * 2} fill="hsl(var(--foreground))" rx="1" />
          <rect x={LEFT - 6} y={TOP + LINE_GAP} width="3" height={LINE_GAP * 2} fill="hsl(var(--foreground))" rx="1" />
          <text
            x={LEFT + 6}
            y={MIDDLE - 4}
            fontSize="13"
            fontWeight="700"
            textAnchor="middle"
            fill="hsl(var(--foreground))"
          >
            {BEATS_PER_BAR}
          </text>
          <text
            x={LEFT + 6}
            y={MIDDLE + 9}
            fontSize="13"
            fontWeight="700"
            textAnchor="middle"
            fill="hsl(var(--foreground))"
          >
            4
          </text>
        </>
      ) : (
        // Later systems just start with a thin line; the time signature is
        // stated once, at the top, exactly as in printed music.
        <line
          x1={LEFT - 8}
          y1={TOP}
          x2={LEFT - 8}
          y2={STAFF_BOTTOM}
          stroke="hsl(var(--muted-foreground))"
          strokeWidth="1"
          opacity="0.6"
        />
      )}

      {activeBar >= 0 && (
        <rect
          x={LEFT + 20 + activeBar * barWidth}
          y={TOP - 6}
          width={barWidth - 6}
          height={STAFF_BOTTOM - TOP + 12}
          fill="hsl(var(--primary))"
          opacity="0.06"
          rx="4"
          className="pointer-events-none"
        />
      )}

      {bars.map((slots, i) => (
        <g key={i}>
          <Bar
            slots={slots}
            noteValue={noteValue}
            barStart={LEFT + 20 + i * barWidth}
            barWidth={barWidth}
            activeSlot={i === activeBar ? activeSlot : -1}
          />
          {i < bars.length - 1 && (
            <line
              x1={LEFT + 20 + (i + 1) * barWidth - 6}
              y1={TOP}
              x2={LEFT + 20 + (i + 1) * barWidth - 6}
              y2={STAFF_BOTTOM}
              stroke="hsl(var(--muted-foreground))"
              strokeWidth="1"
              opacity="0.5"
            />
          )}
        </g>
      ))}

      {isLast ? (
        <>
          <rect x={width - RIGHT - 5} y={TOP} width="1.2" height={STAFF_BOTTOM - TOP} fill="hsl(var(--foreground))" />
          <rect x={width - RIGHT - 3} y={TOP} width="3" height={STAFF_BOTTOM - TOP} fill="hsl(var(--foreground))" rx="1" />
        </>
      ) : (
        <line
          x1={width - RIGHT - 3}
          y1={TOP}
          x2={width - RIGHT - 3}
          y2={STAFF_BOTTOM}
          stroke="hsl(var(--muted-foreground))"
          strokeWidth="1"
          opacity="0.5"
        />
      )}
    </svg>
  )
}

export interface StaffProps {
  /** One array per bar, laid out left to right and wrapped into lines. */
  bars: boolean[][]
  barsPerLine: number
  /** Note value denominator: 1, 2, 4, 8 or 16. */
  noteValue: number
  currentBar: number
  currentSlot: number
  isPlaying: boolean
}

export function NotationStaff({ bars, barsPerLine, noteValue, currentBar, currentSlot, isPlaying }: StaffProps) {
  const scroller = useRef<HTMLDivElement>(null)

  const slotsPerBar = bars[0]?.length ?? 4
  const barWidth = barWidthFor(slotsPerBar)
  const minWidth = LEFT + RIGHT + barsPerLine * slotsPerBar * MIN_PX_PER_SLOT

  const lines: boolean[][][] = []
  for (let i = 0; i < bars.length; i += barsPerLine) lines.push(bars.slice(i, i + barsPerLine))

  const activeLine = isPlaying && currentBar >= 0 ? Math.floor(currentBar / barsPerLine) : -1
  const activeBarInLine = activeLine >= 0 ? currentBar % barsPerLine : -1

  // Keep the bar being played in view when a line is wider than the card.
  useEffect(() => {
    const el = scroller.current
    if (!el || activeBarInLine < 0 || barsPerLine < 2) return
    const overflow = el.scrollWidth - el.clientWidth
    if (overflow <= 0) return
    el.scrollTo({ left: (activeBarInLine / (barsPerLine - 1)) * overflow, behavior: 'smooth' })
  }, [activeBarInLine, barsPerLine])

  return (
    <div
      ref={scroller}
      className="overflow-x-auto rounded-2xl border border-border/40 bg-card/50 p-5 backdrop-blur-sm"
    >
      <div className="flex flex-col gap-2" style={{ minWidth: `${minWidth}px` }}>
        {lines.map((lineBars, i) => (
          <StaffLine
            key={i}
            bars={lineBars}
            noteValue={noteValue}
            barWidth={barWidth}
            isFirst={i === 0}
            isLast={i === lines.length - 1}
            activeBar={i === activeLine ? activeBarInLine : -1}
            activeSlot={i === activeLine ? currentSlot : -1}
          />
        ))}
      </div>
    </div>
  )
}

/** A single beat of rhythm, drawn small — used by the combination picker. */
export function RhythmCell({
  combo,
  noteValue,
  className = 'h-10 w-auto',
}: {
  combo: string
  noteValue: number
  className?: string
}) {
  const slots = comboToSlots(combo)
  const spacing = 15
  const width = slots.length * spacing + 10
  const groups = runs(slots)
  const beamed = new Set(groups.flat())
  const flags = flagCount(noteValue)
  const slotX = (i: number) => 5 + spacing * i + spacing / 2

  return (
    <svg viewBox={`0 ${STEM_TOP - 4} ${width} ${MIDDLE + 14 - STEM_TOP + 4}`} className={className}>
      <line
        x1="2"
        y1={MIDDLE + 9}
        x2={width - 2}
        y2={MIDDLE + 9}
        stroke="hsl(var(--muted-foreground))"
        strokeWidth="0.6"
        opacity="0.4"
      />
      {slots.map((isNote, i) =>
        isNote ? (
          <Note key={i} x={slotX(i)} noteValue={noteValue} flags={beamed.has(i) ? 0 : flags} active={false} />
        ) : (
          <Rest key={i} x={slotX(i)} noteValue={noteValue} active={false} />
        ),
      )}
      {groups.map((group) => (
        <Beam
          key={group[0]}
          from={slotX(group[0]) + STEM_DX - 0.7}
          to={slotX(group[group.length - 1]) + STEM_DX + 0.7}
          count={flags}
        />
      ))}
    </svg>
  )
}
