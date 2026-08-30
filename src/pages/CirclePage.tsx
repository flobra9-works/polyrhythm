import { useCallback, useRef, useState } from 'react'
import { ChevronDown, CircleDot, Grid3x3, Plus, Trash2, Volume2, VolumeX } from 'lucide-react'
import { BpmDial } from '@/components/BpmDial'
import { DrumGrid } from '@/components/DrumGrid'
import { FloatingPlay } from '@/components/FloatingPlay'
import { HeaderActions } from '@/components/HeaderActions'
import { PresetDialog } from '@/components/PresetDialog'
import { RhythmCircle, RING_COLORS, type Playhead } from '@/components/RhythmCircle'
import { TapTempo } from '@/components/TapTempo'
import { SectionLabel, Select, Slider } from '@/components/ui'
import { playSound, type SoundType } from '@/lib/audio'
import { haptic, useWakeLock } from '@/lib/device'
import { useSoundOptions, useT, type TranslationKey } from '@/lib/i18n'
import { useMetronomeEngine } from '@/lib/scheduler'
import { clamp, cn, lcm, MAX_BPM, MIN_BPM } from '@/lib/utils'
import { useMetronome } from '@/store/metronome'
import type { CircleView, Instrument } from '@/types'

/** Beat counts, with the common time signature they correspond to. */
const BEAT_OPTIONS: [beats: number, signature?: string][] = [
  [2],
  [3, '3/4'],
  [4, '4/4'],
  [5, '5/4'],
  [6, '6/8'],
  [7, '7/8'],
  [8],
  [9, '9/8'],
  [12, '12/8'],
  [16],
]

const VIEWS: { value: CircleView; key: TranslationKey; icon: typeof CircleDot }[] = [
  { value: 'circle', key: 'circle.viewCircle', icon: CircleDot },
  { value: 'grid', key: 'circle.viewGrid', icon: Grid3x3 },
]

interface CirclePreset {
  bpm: number
  instruments: Instrument[]
}

export function CirclePage() {
  const { t } = useT()
  const sounds = useSoundOptions()
  const { bpm, setBpm, instruments, setInstruments, circleView, setCircleView, keepAwake } = useMetronome()
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentBeats, setCurrentBeats] = useState<Record<string, number>>({})
  const [playhead, setPlayhead] = useState<Playhead>({
    angle: 0,
    stepMs: 500,
    tick: 0,
    progress: 0,
    barPosition: 0,
    hits: [],
    downbeat: false,
  })
  const [newType, setNewType] = useState<SoundType>('kick')
  const [newBeats, setNewBeats] = useState(4)
  const [editing, setEditing] = useState<string | null>(null)

  useWakeLock(isPlaying && keepAwake)

  // The engine reads these through refs so tempo and pattern edits take effect
  // on the next step instead of restarting the clock.
  const bpmRef = useRef(bpm)
  bpmRef.current = bpm
  const instrumentsRef = useRef(instruments)
  instrumentsRef.current = instruments

  /**
   * All instruments share one grid: the bar is split into `lcm(beats…)` steps,
   * so an instrument with N beats fires every `lcm / N` steps.
   */
  const gridSteps = () => instrumentsRef.current.reduce((acc, i) => lcm(acc, i.beats), 1)

  const stepDuration = useCallback(() => {
    const steps = gridSteps()
    return (60 / bpmRef.current) * 4 / steps
  }, [])

  const onSchedule = useCallback((step: number, time: number) => {
    const steps = gridSteps()
    for (const inst of instrumentsRef.current) {
      const every = steps / inst.beats
      if (step % every !== 0) continue
      const beat = Math.floor(step / every) % inst.beats
      if (inst.muted) continue
      if (inst.pattern?.[beat] === false) continue
      playSound(inst.type, inst.volume, time)
    }
  }, [])

  const onStep = useCallback((step: number) => {
    const steps = gridSteps()
    const next: Record<string, number> = {}
    const hits: string[] = []

    instrumentsRef.current.forEach((inst, index) => {
      const every = steps / inst.beats
      const beat = Math.floor(step / every) % inst.beats
      next[inst.id] = beat
      if (step % every === 0 && !inst.muted && inst.pattern?.[beat] !== false) {
        hits.push(RING_COLORS[index % RING_COLORS.length])
      }
    })

    const downbeat = step % steps === 0
    if (downbeat) haptic(14)
    setCurrentBeats(next)
    setPlayhead({
      // Counted up rather than wrapped, so the hand never rotates backwards.
      angle: ((step + 1) / steps) * 360,
      stepMs: stepDuration() * 1000,
      tick: step,
      progress: ((step % steps) + 1) / steps,
      barPosition: (step % steps) / steps,
      hits,
      downbeat,
    })
  }, [stepDuration])

  useMetronomeEngine({ isPlaying, stepDuration, onSchedule, onStep })

  const toggle = () => {
    setIsPlaying((p) => {
      if (p) {
        setCurrentBeats({})
        setPlayhead({ angle: 0, stepMs: 500, tick: 0, progress: 0, barPosition: 0, hits: [], downbeat: false })
      }
      return !p
    })
  }

  const addInstrument = () => {
    setInstruments((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        type: newType,
        name: sounds.find((s) => s.value === newType)!.label,
        beats: newBeats,
        volume: 0.7,
        muted: false,
        pattern: Array<boolean>(newBeats).fill(true),
      },
    ])
    playSound(newType, 0.7)
  }

  const updateInstrument = (id: string, patch: Partial<Instrument>) =>
    setInstruments((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)))

  const removeInstrument = (id: string) => setInstruments((list) => list.filter((i) => i.id !== id))

  /**
   * Changing an instrument mid-play is the point: the engine reads the list
   * through a ref on every step, so a new sound or beat count is picked up on
   * the next step without stopping.
   */
  const changeSound = (id: string, type: SoundType) => {
    const label = sounds.find((s) => s.value === type)!.label
    setInstruments((list) =>
      list.map((i) => {
        if (i.id !== id) return i
        // Keep a name the user typed; replace one that is just the old sound's.
        const wasDefault = sounds.some((s) => s.label === i.name)
        return { ...i, type, name: wasDefault ? label : i.name }
      }),
    )
    playSound(type, 0.7)
  }

  const changeBeats = (id: string, beats: number) =>
    setInstruments((list) =>
      list.map((i) => {
        if (i.id !== id) return i
        const old = i.pattern ?? Array<boolean>(i.beats).fill(true)
        // Keep the steps that still exist; anything new starts switched on.
        const pattern = Array.from({ length: beats }, (_, k) => old[k] ?? true)
        return { ...i, beats, pattern }
      }),
    )

  const toggleBeat = (id: string, beat: number) => {
    haptic(8)
    setInstruments((list) =>
      list.map((i) => {
        if (i.id !== id) return i
        const pattern = [...(i.pattern ?? Array<boolean>(i.beats).fill(true))]
        pattern[beat] = !pattern[beat]
        return { ...i, pattern }
      }),
    )
  }

  const beatOptions = BEAT_OPTIONS.map(([beats, signature]) => ({
    value: beats,
    label: `${beats} ${t('common.beats')}${signature ? ` (${signature})` : ''}`,
  }))

  const loadPreset = (data: CirclePreset) => {
    if (typeof data?.bpm === 'number') setBpm(clamp(data.bpm, MIN_BPM, MAX_BPM))
    if (Array.isArray(data?.instruments)) setInstruments(data.instruments)
  }

  return (
    <div className="space-y-6">
      <HeaderActions>
        <PresetDialog<CirclePreset> mode="circle" currentData={{ bpm, instruments }} onLoad={loadPreset} />
      </HeaderActions>

      <div className="flex justify-center">
        <div className="flex gap-1 rounded-xl border border-border/40 bg-card/40 p-1">
          {VIEWS.map(({ value, key, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={circleView === value}
              onClick={() => setCircleView(value)}
              className={cn(
                'flex select-none items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                circleView === value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon size={14} />
              {t(key)}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border/40 bg-card/40 p-3 backdrop-blur-sm">
        <p className="mb-2 text-center text-xs text-muted-foreground">
          {t(circleView === 'circle' ? 'circle.hint' : 'circle.gridHint')}
        </p>
        {circleView === 'circle' ? (
          <RhythmCircle
            instruments={instruments}
            currentBeats={currentBeats}
            isPlaying={isPlaying}
            playhead={playhead}
            onToggleBeat={toggleBeat}
          />
        ) : (
          <DrumGrid
            instruments={instruments}
            currentBeats={currentBeats}
            isPlaying={isPlaying}
            playhead={playhead}
            onToggleBeat={toggleBeat}
          />
        )}
      </div>

      <div className="flex flex-col items-center gap-3">
        <BpmDial bpm={bpm} onChange={setBpm} />
        <TapTempo onTempo={setBpm} />
      </div>

      <section className="space-y-2">
        <SectionLabel>{t('circle.instruments')}</SectionLabel>

        {instruments.length === 0 && (
          <p className="rounded-xl border border-dashed border-border/50 p-6 text-center text-sm text-muted-foreground">
            {t('circle.empty')}
          </p>
        )}

        <ul className="space-y-2">
          {instruments.map((inst, index) => (
            <li key={inst.id} className="rounded-xl border border-border/40 bg-card/40 p-3">
              <div className="flex items-center gap-3">
                {/* Doubles as the legend for the ring of the same colour. */}
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-inset ring-black/10"
                  style={{ background: RING_COLORS[index % RING_COLORS.length] }}
                />
                <button
                  type="button"
                  aria-expanded={editing === inst.id}
                  onClick={() => setEditing((id) => (id === inst.id ? null : inst.id))}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{inst.name}</span>
                    <span className="block text-[11px] text-muted-foreground">
                      {inst.beats} {t('common.beats')}
                    </span>
                  </span>
                  <ChevronDown
                    size={14}
                    className={cn(
                      'shrink-0 text-muted-foreground transition-transform',
                      editing === inst.id && 'rotate-180',
                    )}
                  />
                </button>

                <button
                  type="button"
                  aria-label={inst.muted ? t('common.unmute') : t('common.mute')}
                  onClick={() => updateInstrument(inst.id, { muted: !inst.muted })}
                  className={`rounded-lg p-2 transition-colors ${
                    inst.muted ? 'text-muted-foreground/50' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {inst.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>

                <button
                  type="button"
                  aria-label={t('common.remove', { name: inst.name })}
                  onClick={() => removeInstrument(inst.id)}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {editing === inst.id && (
                <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-border/40 pt-3">
                  <div className="flex flex-1 flex-col gap-1">
                    <SectionLabel>{t('common.sound')}</SectionLabel>
                    <Select
                      aria-label={t('common.sound')}
                      value={inst.type}
                      onChange={(v) => changeSound(inst.id, v)}
                      options={sounds}
                      className="w-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <SectionLabel>{t('common.beats')}</SectionLabel>
                    <Select
                      aria-label={t('common.beats')}
                      value={inst.beats}
                      onChange={(v) => changeBeats(inst.id, v)}
                      options={beatOptions}
                      className="w-full"
                    />
                  </div>
                </div>
              )}

              <div className="mt-2 flex items-center gap-3">
                <Slider
                  aria-label={`${t('common.volume')} ${inst.name}`}
                  value={inst.volume}
                  onChange={(v) => updateInstrument(inst.id, { volume: v })}
                />
                <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                  {Math.round(inst.volume * 100)}%
                </span>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border/40 bg-card/40 p-3">
          <div className="flex flex-col gap-1">
            <SectionLabel>{t('common.sound')}</SectionLabel>
            <Select aria-label={t('common.sound')} value={newType} onChange={setNewType} options={sounds} />
          </div>
          <div className="flex flex-col gap-1">
            <SectionLabel>{t('common.beats')}</SectionLabel>
            <Select
              aria-label={t('common.beats')}
              value={newBeats}
              onChange={setNewBeats}
              options={beatOptions}
            />
          </div>
          <button
            type="button"
            onClick={addInstrument}
            className="ml-auto flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-all active:scale-95"
          >
            <Plus size={16} />
            {t('common.add')}
          </button>
        </div>
      </section>

      <FloatingPlay isPlaying={isPlaying} onToggle={toggle} />
    </div>
  )
}
