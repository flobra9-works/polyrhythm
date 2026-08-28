import { useState } from 'react'
import { Monitor, Moon, RotateCcw, Smartphone, Sun, Vibrate } from 'lucide-react'
import { Dialog, SectionLabel } from '@/components/ui'
import { useTheme } from '@/store/theme'
import { DEFAULT_INSTRUMENTS, DEFAULT_PRACTICE, DEFAULT_METRONOME, useMetronome } from '@/store/metronome'
import { removeKey } from '@/lib/storage'
import { cn } from '@/lib/utils'
import type { Theme } from '@/types'

const THEMES: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Hell', icon: Sun },
  { value: 'dark', label: 'Dunkel', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

function Toggle({
  checked,
  onChange,
  label,
  description,
  icon,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  description: string
  icon: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-3 rounded-xl border border-border/40 bg-card/40 p-4 text-left"
    >
      <span className="text-muted-foreground">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <span
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors',
          checked ? 'bg-primary' : 'bg-muted',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-background transition-transform',
            checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  )
}

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { haptics, setHaptics, keepAwake, setKeepAwake, setBpm, setInstruments, setMetronomeConfig, setPracticeConfig } =
    useMetronome()
  const [confirmReset, setConfirmReset] = useState(false)

  const resetAll = () => {
    setBpm(120)
    setInstruments(DEFAULT_INSTRUMENTS)
    setMetronomeConfig(DEFAULT_METRONOME)
    setPracticeConfig(DEFAULT_PRACTICE)
    removeKey('presets')
    removeKey('sessions')
    setConfirmReset(false)
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight">Einstellungen</h1>
      </div>

      <section>
        <SectionLabel className="mb-3">Erscheinungsbild</SectionLabel>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setTheme(value)}
              className={cn(
                'flex select-none flex-col items-center gap-2 rounded-xl border p-4 transition-all',
                theme === value
                  ? 'border-primary bg-primary/10 text-primary glow-turquoise'
                  : 'border-border/40 bg-card/40 text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon size={20} />
              <span className="text-xs font-medium">{label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <SectionLabel className="mb-3">Beim Üben</SectionLabel>
        <Toggle
          checked={keepAwake}
          onChange={setKeepAwake}
          label="Display anlassen"
          description="Bildschirm bleibt während der Wiedergabe an"
          icon={<Smartphone size={18} />}
        />
        <Toggle
          checked={haptics}
          onChange={setHaptics}
          label="Vibration"
          description="Kurzes Feedback auf Zählzeiten und Taps"
          icon={<Vibrate size={18} />}
        />
      </section>

      <section>
        <SectionLabel className="mb-3">Daten</SectionLabel>
        <div className="rounded-xl border border-border/40 bg-card/40 p-4">
          <p className="text-xs text-muted-foreground">
            Alle Einstellungen, Presets und Übungsdaten liegen ausschließlich auf diesem Gerät. Es gibt kein Konto
            und keine Übertragung an einen Server.
          </p>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-3 flex items-center gap-2 rounded-lg border border-border/40 px-3 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <RotateCcw size={14} />
            Alles zurücksetzen
          </button>
        </div>
      </section>

      <p className="pt-2 text-center text-[11px] text-muted-foreground">Polyrhythm Metronom · v1.0.0</p>

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Alles zurücksetzen?">
        <p className="text-sm text-muted-foreground">
          Presets, Übungsstatistik und alle Einstellungen werden gelöscht. Das lässt sich nicht rückgängig machen.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(false)}
            className="rounded-lg border border-border/40 px-4 py-2 text-sm font-medium"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground"
          >
            Zurücksetzen
          </button>
        </div>
      </Dialog>
    </div>
  )
}
