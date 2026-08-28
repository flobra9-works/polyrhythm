import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { RhythmCell } from './NotationStaff'
import { allCombos, defaultCombos } from '@/lib/rhythm'
import { useT } from '@/lib/i18n'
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
 *
 * Collapsed by default: sixteen cells are a lot of screen for something you set
 * once and then leave alone.
 */
export function ComboPicker({ noteValue, selected, onChange }: Props) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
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
    <section className="rounded-xl border border-border/40 bg-card/40">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
      >
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {t('practice.combos')}
        </span>
        <span className="flex-1 text-xs tabular-nums text-muted-foreground">
          {selected.length}/{combos.length}
        </span>
        <ChevronDown
          size={16}
          className={cn('text-muted-foreground transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="space-y-2 border-t border-border/40 px-3 py-3">
          <div className="flex justify-end gap-3 text-[11px] font-medium text-muted-foreground">
            <button type="button" className="hover:text-foreground" onClick={() => onChange(combos)}>
              {t('common.all')}
            </button>
            <button
              type="button"
              className="hover:text-foreground"
              onClick={() => onChange(defaultCombos(noteValue))}
            >
              {t('common.default')}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {combos.map((combo) => {
              const active = chosen.has(combo)
              return (
                <button
                  key={combo}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(combo)}
                  className={cn(
                    'flex items-center justify-center rounded-md border py-1 transition-all',
                    active
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border/40 bg-card/40 text-muted-foreground opacity-45 hover:opacity-80',
                  )}
                >
                  <RhythmCell combo={combo} noteValue={noteValue} className="h-7 w-auto" />
                </button>
              )
            })}
          </div>

          <p className="text-[11px] text-muted-foreground">
            {t('practice.combosHint')}
          </p>
        </div>
      )}
    </section>
  )
}
