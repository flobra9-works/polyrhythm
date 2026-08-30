import type { Instrument } from '@/types'

/**
 * Eight hues spread around the colour wheel, one per ring, defined as theme
 * tokens so each has a light and a dark variant. Neighbouring rings must never
 * look alike — that is the whole point of the visualisation.
 */
export const RING_COLORS = [
  'hsl(var(--ring-1))',
  'hsl(var(--ring-2))',
  'hsl(var(--ring-3))',
  'hsl(var(--ring-4))',
  'hsl(var(--ring-5))',
  'hsl(var(--ring-6))',
  'hsl(var(--ring-7))',
  'hsl(var(--ring-8))',
]

const SIZE = 400
const C = SIZE / 2
const OUTER_R = 170
const FIRST_RING_R = 160
const RING_GAP = 22
const MIN_RING_R = 30

const HUB_R = 27

export function ringRadius(index: number): number {
  return FIRST_RING_R - index * RING_GAP
}

/** Beat 0 sits at the top and the ring runs clockwise. */
function beatPoint(r: number, i: number, beats: number) {
  const a = (i / beats) * Math.PI * 2 - Math.PI / 2
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }
}

export interface Playhead {
  /** Degrees, counted up without wrapping so the hand never spins backwards. */
  angle: number
  /** Duration of one step, used to glide the hand from beat to beat. */
  stepMs: number
  /** Monotonic step counter — restarts the one-shot ripple animations. */
  tick: number
  /**
   * Position within the bar, 0–1, at the *end* of the current step. The hub
   * ring fills to include the step that just sounded, and the sweep hand
   * animates towards it over one step.
   */
  progress: number
  /**
   * Position within the bar at the *start* of the current step. The drum grid
   * marks steps rather than animating between them, so it needs where the
   * playhead is now, not where it is heading.
   */
  barPosition: number
  /** Colours of the instruments sounding on this step. */
  hits: string[]
  /** True on beat one of the bar. */
  downbeat: boolean
}

interface Props {
  instruments: Instrument[]
  /** Instrument id → currently sounding beat index. */
  currentBeats: Record<string, number>
  isPlaying: boolean
  playhead: Playhead
  onToggleBeat?: (instrumentId: string, beat: number) => void
}

export function RhythmCircle({ instruments, currentBeats, isPlaying, playhead, onToggleBeat }: Props) {
  const { angle, stepMs, tick, hits, downbeat, progress } = playhead
  const hubCircumference = 2 * Math.PI * HUB_R

  return (
    <div className="flex items-center justify-center">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[420px]">
        <defs>
          {/* The sweep fades out towards the rim so it guides the eye
              without competing with the beats. */}
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="hubGlow">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
            <stop offset="70%" stopColor="hsl(var(--primary))" stopOpacity="0.08" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={C} cy={C} r={OUTER_R} fill="none" stroke="hsl(var(--border))" strokeWidth="0.5" opacity="0.4" />

        {instruments.map((inst, index) => {
          if (inst.muted) return null
          const r = ringRadius(index)
          if (r < MIN_RING_R) return null

          const color = RING_COLORS[index % RING_COLORS.length]
          const pattern = inst.pattern ?? Array<boolean>(inst.beats).fill(true)
          const current = currentBeats[inst.id] ?? -1

          const activePoints = Array.from({ length: inst.beats })
            .map((_, i) => beatPoint(r, i, inst.beats))
            .filter((_, i) => pattern[i] !== false)

          const polygon =
            activePoints.length >= 2
              ? activePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z'
              : ''

          return (
            <g key={inst.id}>
              <circle cx={C} cy={C} r={r} fill="none" stroke={color} strokeWidth="1" opacity="0.2" />

              {polygon && (
                <path
                  d={polygon}
                  fill={color}
                  fillOpacity="0.06"
                  stroke={color}
                  strokeWidth="1.6"
                  strokeOpacity="0.55"
                  strokeLinejoin="round"
                />
              )}

              {Array.from({ length: inst.beats }).map((_, i) => {
                const { x, y } = beatPoint(r, i, inst.beats)
                const isCurrent = isPlaying && i === current
                const isDownbeat = i === 0
                const isOn = pattern[i] !== false
                const dotR = isCurrent ? 10 : isDownbeat && isOn ? 7 : 5

                return (
                  <g key={i}>
                    {isCurrent && isOn && (
                      <circle cx={x} cy={y} r={14} fill={color} opacity="0.15">
                        <animate attributeName="r" values="10;18" dur="0.3s" repeatCount="1" />
                        <animate attributeName="opacity" values="0.3;0" dur="0.3s" repeatCount="1" />
                      </circle>
                    )}

                    {/* Oversized transparent hit area — the dots are far too small to tap. */}
                    <circle
                      cx={x}
                      cy={y}
                      r={Math.max(13, dotR + 5)}
                      fill="transparent"
                      style={{ cursor: onToggleBeat ? 'pointer' : 'default' }}
                      onClick={onToggleBeat ? () => onToggleBeat(inst.id, i) : undefined}
                    />

                    <circle
                      cx={x}
                      cy={y}
                      r={dotR}
                      fill={isOn ? color : 'transparent'}
                      fillOpacity={isOn ? (isCurrent ? 1 : 0.9) : 0}
                      stroke={color}
                      strokeWidth={isDownbeat ? 2.5 : 1.5}
                      strokeOpacity={isOn ? 1 : 0.35}
                      strokeDasharray={isOn ? 'none' : '2 2'}
                      style={{ transition: 'all 0.1s ease-out', pointerEvents: 'none' }}
                    />

                    {isDownbeat && !isCurrent && isOn && (
                      <circle
                        cx={x}
                        cy={y}
                        r={2}
                        fill="hsl(var(--background))"
                        opacity="0.8"
                        style={{ pointerEvents: 'none' }}
                      />
                    )}
                  </g>
                )
              })}

            </g>
          )
        })}

        {/* --- Centre --- */}

        {isPlaying && (
          <g
            style={{
              transform: `rotate(${angle}deg)`,
              transformOrigin: `${C}px ${C}px`,
              // Arrives at the next beat exactly when that beat sounds.
              transition: `transform ${stepMs}ms linear`,
            }}
          >
            <g transform={`rotate(-90 ${C} ${C})`}>
              <rect x={C} y={C - 2} width={OUTER_R} height="4" fill="url(#sweep)" rx="2" />
              <circle cx={C + OUTER_R} cy={C} r="3.5" fill="hsl(var(--primary))" opacity="0.55" />
              <line
                x1={C}
                y1={C}
                x2={C + HUB_R - 7}
                y2={C}
                stroke="hsl(var(--primary))"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          </g>
        )}

        {/* Ripples in the colour of whatever just sounded. */}
        {isPlaying &&
          hits.map((color, i) => (
            <circle key={`${tick}-${i}`} cx={C} cy={C} r={HUB_R} fill="none" stroke={color} strokeWidth="2">
              <animate attributeName="r" values={`${HUB_R};${HUB_R + 34}`} dur="0.45s" repeatCount="1" fill="freeze" />
              <animate attributeName="opacity" values="0.85;0" dur="0.45s" repeatCount="1" fill="freeze" />
              <animate attributeName="stroke-width" values="2.5;0.5" dur="0.45s" repeatCount="1" fill="freeze" />
            </circle>
          ))}

        {isPlaying && (
          <circle key={`glow-${downbeat ? tick : 'idle'}`} cx={C} cy={C} r="60" fill="url(#hubGlow)" opacity="0.5">
            {downbeat && <animate attributeName="opacity" values="1;0.35" dur="0.5s" repeatCount="1" fill="freeze" />}
          </circle>
        )}

        <circle cx={C} cy={C} r={HUB_R} fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="1" />

        {/* Track and fill: one turn of the ring is one bar. */}
        <circle
          cx={C}
          cy={C}
          r={HUB_R}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="2.5"
          opacity="0.14"
        />
        {isPlaying && (
          <circle
            cx={C}
            cy={C}
            r={HUB_R}
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={`${progress * hubCircumference} ${hubCircumference}`}
            transform={`rotate(-90 ${C} ${C})`}
          />
        )}

        {isPlaying ? (
          <>
            <circle key={`core-${tick}`} cx={C} cy={C} r="6" fill="hsl(var(--primary))">
              <animate
                attributeName="r"
                values={downbeat ? '12;6' : '8.5;6'}
                dur="0.25s"
                repeatCount="1"
                fill="freeze"
              />
            </circle>
            <circle cx={C} cy={C} r={HUB_R - 7} fill="none" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.25">
              <animate attributeName="opacity" values="0.3;0.1;0.3" dur="2s" repeatCount="indefinite" />
            </circle>
          </>
        ) : (
          <circle cx={C} cy={C} r="5" fill="hsl(var(--muted-foreground))" opacity="0.5" />
        )}
      </svg>
    </div>
  )
}
