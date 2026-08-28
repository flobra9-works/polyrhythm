import type { Instrument } from '@/types'

export const RING_COLORS = [
  '#2dd4bf',
  '#94a3b8',
  '#5eead4',
  '#64748b',
  '#14b8a6',
  '#cbd5e1',
  '#67e8f9',
  '#475569',
]

const SIZE = 400
const C = SIZE / 2
const OUTER_R = 170
const FIRST_RING_R = 160
const RING_GAP = 22
const MIN_RING_R = 30

export function ringRadius(index: number): number {
  return FIRST_RING_R - index * RING_GAP
}

/** Beat 0 sits at the top and the ring runs clockwise. */
function beatPoint(r: number, i: number, beats: number) {
  const a = (i / beats) * Math.PI * 2 - Math.PI / 2
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }
}

interface Props {
  instruments: Instrument[]
  /** Instrument id → currently sounding beat index. */
  currentBeats: Record<string, number>
  isPlaying: boolean
  onToggleBeat?: (instrumentId: string, beat: number) => void
}

export function RhythmCircle({ instruments, currentBeats, isPlaying, onToggleBeat }: Props) {
  return (
    <div className="flex items-center justify-center">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[420px]">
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
              <circle cx={C} cy={C} r={r} fill="none" stroke={color} strokeWidth="1" opacity="0.12" />

              {polygon && (
                <path
                  d={polygon}
                  fill="none"
                  stroke={color}
                  strokeWidth="1"
                  strokeOpacity="0.25"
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
                      fillOpacity={isOn ? (isCurrent ? 1 : 0.85) : 0}
                      stroke={color}
                      strokeWidth={isDownbeat ? 2.5 : 1.5}
                      strokeOpacity={isOn ? 1 : 0.3}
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

              <text
                x={C}
                y={C - r + 4}
                dy="-12"
                textAnchor="middle"
                fontSize="8"
                fontWeight="600"
                fill={color}
                opacity="0.7"
                style={{ pointerEvents: 'none' }}
              >
                {inst.name}
              </text>
            </g>
          )
        })}

        <circle cx={C} cy={C} r="24" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="1" />
        {isPlaying && (
          <circle cx={C} cy={C} r="20" fill="none" stroke="hsl(var(--primary))" strokeWidth="1.5" opacity="0.3">
            <animate attributeName="r" values="20;28;20" dur="1s" repeatCount="indefinite" />
          </circle>
        )}
      </svg>
    </div>
  )
}
