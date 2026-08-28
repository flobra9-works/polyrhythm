import { RhythmCell } from './NotationStaff'
import { SectionLabel } from './ui'
import { allCombos, defaultCombos } from '@/lib/rhythm'
import { cn } from '@/lib/utils'

interface Props {
  noteValue: number
  selected: string[]
  onChange: (combos: string[]) => void
}

/**
 * Lets the player choose which one-beat rhythm cells may appear. Practising a
 * specific figure is the point — an exercise built only from "note, rest, two
 * sixteenths" drills that figure far better than fully random material.
 */
export function ComboPicker({ noteValue, selected, onChange }: Props) {
  const combos = allCombos(noteValue)
  const chosen = new Set(selected)

  const toggle = (combo: string) => {
    if (chosen.has(combo)) {
      // Something has to remain, or there is nothing left to generate from.
      if (chosen.size === 1) return
      onChange(selected.filter((c) => c !== combo))
    } else {
      onChange(combos.filter((c) => chosen.has(c) || c === combo))
    }
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <SectionLabel>Kombinationen</SectionLabel>
        <div className="flex gap-3 text-[11px] font-medium text-muted-foreground">
          <button type="button" className="hover:text-foreground" onClick={() => onChange(combos)}>
            Alle
          </button>
          <button
            type="button"
            className="hover:text-foreground"
            onClick={() => onChange(defaultCombos(noteValue))}
          >
            Standard
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {combos.map((combo) => {
          const active = chosen.has(combo)
          return (
            <button
              key={combo}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(combo)}
              className={cn(
                'flex items-center justify-center rounded-lg border px-1 py-1.5 transition-all',
                active
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border/40 bg-card/40 text-muted-foreground opacity-45 hover:opacity-80',
              )}
            >
              <RhythmCell combo={combo} noteValue={noteValue} />
            </button>
          )
        })}
      </div>

      <p className="text-[11px] text-muted-foreground">
        Jede Zählzeit wird zufällig aus den ausgewählten Zellen gebaut.
      </p>
    </section>
  )
}
