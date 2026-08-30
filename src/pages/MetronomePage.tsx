import { useCallback, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { BpmQuick } from '@/components/BpmQuick'
import { FloatingDial } from '@/components/FloatingDial'
import { FloatingPlay } from '@/components/FloatingPlay'
import { HeaderActions } from '@/components/HeaderActions'
import { PresetDialog } from '@/components/PresetDialog'
import { TapTempo } from '@/components/TapTempo'
import { Chip, SectionLabel, Select, Slider, Stepper } from '@/components/ui'
import { playSound } from '@/lib/audio'
import { haptic, useWakeLock } from '@/lib/device'
import { useSoundOptions, useT } from '@/lib/i18n'
import { useMetronomeEngine } from '@/lib/scheduler'
import { clamp, cn, MAX_BPM, MIN_BPM } from '@/lib/utils'
import { useMetronome } from '@/store/metronome'
import type { MetronomeConfig } from '@/types'

const TIME_SIGNATURES: [number, number][] = [
  [2, 4],
  [3, 4],
  [4, 4],
  [5, 4],
  [6, 8],
  [7, 8],
  [9, 8],
  [12, 8],
]

/** Maximum pendulum swing in degrees. */
const SWING_DEG = 35

export function MetronomePage() {
  const { t } = useT()
  const sounds = useSoundOptions()
  const { bpm, setBpm, metronomeConfig, setMetronomeConfig, keepAwake } = useMetronome()
  const { numerator, denominator, subdivision, volume, muted, accentSound, beatSound, subSound } = metronomeConfig
  const [isPlaying, setIsPlaying] = useState(false)
  const [beat, setBeat] = useState(-1)
  const [sub, setSub] = useState(-1)
  /** Which side the pendulum is travelling towards: -1 left, +1 right. */
  const [swing, setSwing] = useState(-1)

  useWakeLock(isPlaying && keepAwake)

  const cfg = useRef(metronomeConfig)
  cfg.current = metronomeConfig
  const bpmRef = useRef(bpm)
  bpmRef.current = bpm

  const patch = (p: Partial<MetronomeConfig>) => setMetronomeConfig((c) => ({ ...c, ...p }))

  /** A 6/8 bar counts eighth notes, so one beat is 4/denominator of a quarter. */
  const beatFactor = () => 4 / cfg.current.denominator

  const stepDuration = useCallback(() => ((60 / bpmRef.current) * beatFactor()) / cfg.current.subdivision, [])

  const onSchedule = useCallback((s: number, time: number) => {
    const c = cfg.current
    if (c.muted) return
    const b = Math.floor(s / c.subdivision) % c.numerator
    const inner = s % c.subdivision
    if (inner === 0) playSound(b === 0 ? c.accentSound : c.beatSound, c.volume, time)
    else playSound(c.subSound, c.volume * 0.4, time)
  }, [])

  const onStep = useCallback((s: number) => {
    const { numerator: n, subdivision: sd } = cfg.current
    const b = Math.floor(s / sd) % n
    const inner = s % sd
    setBeat(b)
    setSub(inner)
    if (inner === 0) {
      haptic(b === 0 ? 18 : 8)
      // A real metronome ticks at the ends of the swing, not as it passes the
      // middle: one beat left, next beat right. The beat that just sounded is
      // the arrival, so we immediately aim at the opposite side.
      const arrivedAt = Math.floor(s / sd)
      setSwing(arrivedAt % 2 === 0 ? 1 : -1)
    }
  }, [])

  useMetronomeEngine({ isPlaying, stepDuration, onSchedule, onStep })

  const toggle = () =>
    setIsPlaying((p) => {
      if (p) {
        setBeat(-1)
        setSub(-1)
      }
      // Start parked on the left so the very first beat lands there.
      setSwing(-1)
      return !p
    })

  const angle = isPlaying ? swing * SWING_DEG : 0
  // One full sweep per beat, so it arrives exactly as the next beat sounds.
  const swingMs = (60 / bpm) * beatFactor() * 1000

  const subdivisions = [
    { value: 1, label: '1/4' },
    { value: 2, label: '1/8' },
    { value: 4, label: '1/16' },
    { value: 3, label: t('metronome.triplet') },
  ]

  const signatures = TIME_SIGNATURES.map(([n, d]) => ({ value: `${n}/${d}`, label: `${n}/${d}` }))
  const currentSignature = `${numerator}/${denominator}`
  // A custom bar has to appear in the list, or the dropdown would show a lie.
  const options = signatures.some((s) => s.value === currentSignature)
    ? signatures
    : [{ value: currentSignature, label: `${currentSignature} · ${t('metronome.custom')}` }, ...signatures]

  const soundRow = (label: string, value: MetronomeConfig['accentSound'], key: keyof MetronomeConfig) => (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Select
        aria-label={label}
        value={value}
        onChange={(v) => {
          patch({ [key]: v } as Partial<MetronomeConfig>)
          playSound(v, volume)
        }}
        options={sounds}
        className="w-40"
      />
    </div>
  )

  return (
    <div className="space-y-7">
      <HeaderActions>
        <PresetDialog<MetronomeConfig>
          mode="metronome"
          currentData={metronomeConfig}
          onLoad={(d) => d && setMetronomeConfig((c) => ({ ...c, ...d }))}
        />
      </HeaderActions>

      <div className="relative flex h-52 items-center justify-center">
        <svg viewBox="0 0 240 220" className="w-full max-w-[300px]">
          <text
            x="28"
            y="95"
            textAnchor="middle"
            fontSize="42"
            fontWeight="700"
            fill="hsl(var(--foreground))"
            fontFamily="var(--font-display)"
          >
            {numerator}
          </text>
          <line x1="10" y1="108" x2="46" y2="108" stroke="hsl(var(--foreground))" strokeWidth="2" />
          <text
            x="28"
            y="150"
            textAnchor="middle"
            fontSize="42"
            fontWeight="700"
            fill="hsl(var(--foreground))"
            fontFamily="var(--font-display)"
          >
            {denominator}
          </text>

          <rect x="110" y="190" width="20" height="20" rx="3" fill="hsl(var(--muted))" />
          <rect x="80" y="205" width="80" height="6" rx="3" fill="hsl(var(--muted-foreground))" opacity="0.4" />

          <g
            style={{
              transform: `rotate(${angle}deg)`,
              transformOrigin: '120px 195px',
              transition: isPlaying ? `transform ${swingMs}ms ease-in-out` : 'transform 0.3s ease',
            }}
          >
            <line
              x1="120"
              y1="195"
              x2="120"
              y2="30"
              stroke="hsl(var(--muted-foreground))"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="120" cy="70" r="9" fill="hsl(var(--primary))" />
          </g>
          <circle cx="120" cy="195" r="4" fill="hsl(var(--muted-foreground))" />
        </svg>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {Array.from({ length: numerator }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'flex h-10 w-10 flex-col items-center justify-center rounded-lg border text-[10px] transition-all',
              beat === i && isPlaying
                ? 'border-primary bg-primary/15 text-primary'
                : 'border-border/40 bg-secondary/40 text-muted-foreground',
            )}
          >
            <span>{i + 1}</span>
            <span
              className={cn(
                'mt-0.5 h-1.5 w-1.5 rounded-full transition-all',
                beat === i && isPlaying && sub === 0 ? 'bg-primary' : 'bg-muted-foreground/40',
              )}
            />
          </div>
        ))}
      </div>

      {/* Tempo sits directly under the metronome — it is what you reach for most. */}
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-5">
          <Stepper
            value={bpm}
            onChange={(v) => setBpm(clamp(v, MIN_BPM, MAX_BPM))}
            min={MIN_BPM}
            max={MAX_BPM}
            suffix="BPM"
            size="lg"
          />
          <TapTempo onTempo={setBpm} />
        </div>
        <BpmQuick bpm={bpm} onChange={setBpm} />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border/40 bg-card/40 p-3">
        <SectionLabel>{t('metronome.timeSignature')}</SectionLabel>
        <Select
          aria-label={t('metronome.timeSignature')}
          value={currentSignature}
          onChange={(v) => {
            const [n, d] = v.split('/').map(Number)
            patch({ numerator: n, denominator: d })
          }}
          options={options}
          className="w-36"
        />
      </div>

      <div className="flex items-center justify-center gap-4">
        <SectionLabel>{t('metronome.custom')}</SectionLabel>
        <Stepper value={numerator} onChange={(v) => patch({ numerator: v })} min={1} max={16} />
        <span className="text-muted-foreground">/</span>
        <Stepper value={denominator} onChange={(v) => patch({ denominator: v })} min={2} max={16} step={2} />
      </div>

      <section className="space-y-2">
        <SectionLabel className="text-center">{t('metronome.subdivision')}</SectionLabel>
        <div className="flex flex-wrap justify-center gap-2">
          {subdivisions.map((s) => (
            <Chip key={s.label} active={subdivision === s.value} onClick={() => patch({ subdivision: s.value })}>
              {s.label}
            </Chip>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-border/40 bg-card/40 p-4">
        <SectionLabel>{t('common.sounds')}</SectionLabel>
        {soundRow(t('metronome.downbeat'), accentSound, 'accentSound')}
        {soundRow(t('metronome.beat'), beatSound, 'beatSound')}
        {soundRow(t('metronome.sub'), subSound, 'subSound')}
      </section>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={muted ? t('common.unmute') : t('common.mute')}
          onClick={() => patch({ muted: !muted })}
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <Slider aria-label={t('common.volume')} value={volume} onChange={(v) => patch({ volume: v })} />
      </div>

      <FloatingDial bpm={bpm} onChange={setBpm} />
      <FloatingPlay isPlaying={isPlaying} onToggle={toggle} />
    </div>
  )
}
