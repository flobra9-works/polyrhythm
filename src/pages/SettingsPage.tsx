import { useState } from 'react'
import { Languages, Monitor, Moon, RotateCcw, Smartphone, Sun, Vibrate } from 'lucide-react'
import { Dialog, SectionLabel } from '@/components/ui'
import { useTheme } from '@/store/theme'
import { DEFAULT_INSTRUMENTS, DEFAULT_PRACTICE, DEFAULT_METRONOME, useMetronome } from '@/store/metronome'
import { removeKey } from '@/lib/storage'
import { LANGUAGES, useT, type TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { Theme } from '@/types'

const THEMES: { value: Theme; key: TranslationKey; icon: typeof Sun }[] = [
  { value: 'light', key: 'settings.light', icon: Sun },
  { value: 'dark', key: 'settings.dark', icon: Moon },
  { value: 'system', key: 'settings.system', icon: Monitor },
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
  const { t, lang, setLang } = useT()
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
      <section>
        <SectionLabel className="mb-3">{t('settings.language')}</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          {LANGUAGES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setLang(value)}
              className={cn(
                'flex select-none items-center justify-center gap-2 rounded-xl border p-4 transition-all',
                lang === value
                  ? 'border-primary bg-primary/10 text-primary glow-turquoise'
                  : 'border-border/40 bg-card/40 text-muted-foreground hover:text-foreground',
              )}
            >
              <Languages size={18} />
              <span className="text-sm font-medium">{label}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <SectionLabel className="mb-3">{t('settings.appearance')}</SectionLabel>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(({ value, key, icon: Icon }) => (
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
              <span className="text-xs font-medium">{t(key)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <SectionLabel className="mb-3">{t('settings.whilePractising')}</SectionLabel>
        <Toggle
          checked={keepAwake}
          onChange={setKeepAwake}
          label={t('settings.keepAwake')}
          description={t('settings.keepAwakeDesc')}
          icon={<Smartphone size={18} />}
        />
        <Toggle
          checked={haptics}
          onChange={setHaptics}
          label={t('settings.haptics')}
          description={t('settings.hapticsDesc')}
          icon={<Vibrate size={18} />}
        />
      </section>

      <section>
        <SectionLabel className="mb-3">{t('settings.data')}</SectionLabel>
        <div className="rounded-xl border border-border/40 bg-card/40 p-4">
          <p className="text-xs text-muted-foreground">{t('settings.dataDesc')}</p>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-3 flex items-center gap-2 rounded-lg border border-border/40 px-3 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <RotateCcw size={14} />
            {t('settings.reset')}
          </button>
        </div>
      </section>

      <p className="pt-2 text-center text-[11px] text-muted-foreground">{t('settings.footer')}</p>

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title={t('settings.resetTitle')}>
        <p className="text-sm text-muted-foreground">{t('settings.resetDesc')}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(false)}
            className="rounded-lg border border-border/40 px-4 py-2 text-sm font-medium"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground"
          >
            {t('settings.resetConfirm')}
          </button>
        </div>
      </Dialog>
    </div>
  )
}
