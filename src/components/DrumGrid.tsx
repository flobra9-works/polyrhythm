import { RING_COLORS } from './RhythmCircle'
import type { Playhead } from './RhythmCircle'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n'
import type { Instrument } from '@/types'

interface Props {
  instruments: Instrument[]
  /** Instrument id → currently sounding beat index. */
  currentBeats: Record<string, number>
  isPlaying: boolean
  playhead: Playhead
  onToggleBeat?: (instrumentId: string, beat: number) => void
}

/**
 * The step-sequencer reading of the same pattern.
 *
 * Every row spans exactly one bar and is cut into that instrument's own number
 * of steps, so a row of three sits against a row of four at the same width —
 * which is precisely what makes the polyrhythm legible here. A shared playhead
 * line across the rows keeps the common time visible.
 */
export function DrumGrid({ instruments, currentBeats, isPlaying, playhead, onToggleBeat }: Props) {
  const { t } = useT()

  if (instruments.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border/50 p-8 text-center text-sm text-muted-foreground">
        {t('circle.empty')}
      </p>
    )
  }

  return (
    <div className="space-y-2.5">
      {instruments.map((inst, index) => {
        const color = RING_COLORS[index % RING_COLORS.length]
        const pattern = inst.pattern ?? Array<boolean>(inst.beats).fill(true)
        const current = currentBeats[inst.id] ?? -1
        // Groups of four are how drum machines make sixteen steps readable.
        const groupsOfFour = inst.beats % 4 === 0 && inst.beats > 4

        return (
          <div
            key={inst.id}
            className={cn(
              'rounded-xl border border-border/40 bg-card/40 p-2.5 transition-opacity',
              inst.muted && 'opacity-40',
            )}
          >
            <div className="mb-2 flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: color }}
              />
              <span className="truncate text-xs font-semibold">{inst.name}</span>
              <span className="text-[11px] text-muted-foreground">
                {inst.beats} {t('common.beats')}
              </span>
            </div>

            <div className="relative flex gap-1">
              {Array.from({ length: inst.beats }).map((_, i) => {
                const isOn = pattern[i] !== false
                const isCurrent = isPlaying && i === current
                const isDownbeat = i === 0

                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={isOn}
                    aria-label={`${inst.name} ${i + 1}`}
                    onClick={onToggleBeat ? () => onToggleBeat(inst.id, i) : undefined}
                    className={cn(
                      'h-9 min-w-0 flex-1 rounded-md border transition-all active:scale-95',
                      isCurrent && 'scale-y-110',
                      groupsOfFour && i > 0 && i % 4 === 0 && 'ml-2',
                    )}
                    style={{
                      background: isOn ? color : 'transparent',
                      opacity: isOn ? (isCurrent ? 1 : 0.85) : 1,
                      borderColor: color,
                      borderWidth: isDownbeat ? 2 : 1,
                      borderStyle: isOn ? 'solid' : 'dashed',
                      boxShadow: isCurrent ? `0 0 0 2px hsl(var(--background)), 0 0 0 4px ${color}` : undefined,
                    }}
                  />
                )
              })}

              {/* One shared position line: the rows are different grids but the same bar. */}
              {isPlaying && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 w-px bg-foreground/30"
                  style={{ left: `${playhead.progress * 100}%` }}
                />
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
