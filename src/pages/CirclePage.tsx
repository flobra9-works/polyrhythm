import { useCallback, useRef, useState } from 'react'
import { Plus, Trash2, Volume2, VolumeX } from 'lucide-react'
import { BpmDial } from '@/components/BpmDial'
import { PlayButton } from '@/components/PlayButton'
import { PresetDialog } from '@/components/PresetDialog'
import { RhythmCircle, RING_COLORS, type Playhead } from '@/components/RhythmCircle'
import { TapTempo } from '@/components/TapTempo'
import { SectionLabel, Select, Slider } from '@/components/ui'
import { playSound, SOUND_LABELS, SOUNDS, type SoundType } from '@/lib/audio'
import { haptic, useWakeLock } from '@/lib/device'
import { useMetronomeEngine } from '@/lib/scheduler'
import { clamp, lcm, MAX_BPM, MIN_BPM } from '@/lib/utils'
import { useMetronome } from '@/store/metronome'
import type { Instrument } from '@/types'

const BEAT_OPTIONS: { value: number; label: string }[] = [
  { value: 2, label: '2 Beats' },
  { value: 3, label: '3 Beats (3/4)' },
  { value: 4, label: '4 Beats (4/4)' },
  { value: 5, label: '5 Beats (5/4)' },
  { value: 6, label: '6 Beats (6/8)' },
  { value: 7, label: '7 Beats (7/8)' },
  { value: 8, label: '8 Beats' },
  { value: 9, label: '9 Beats (9/8)' },
  { value: 12, label: '12 Beats (12/8)' },
  { value: 16, label: '16 Beats' },
]

interface CirclePreset {
  bpm: number
  instruments: Instrument[]
}

export function CirclePage() {
  const { bpm, setBpm, instruments, setInstruments, keepAwake } = useMetronome()
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentBeats, setCurrentBeats] = useState<Record<string, number>>({})
  const [playhead, setPlayhead] = useState<Playhead>({
    angle: 0,
    stepMs: 500,
    tick: 0,
    progress: 0,
    hits: [],
    downbeat: false,
  })
  const [newType, setNewType] = useState<SoundType>('kick')
  const [newBeats, setNewBeats] = useState(4)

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
      hits,
      downbeat,
    })
  }, [stepDuration])

  useMetronomeEngine({ isPlaying, stepDuration, onSchedule, onStep })

  const toggle = () => {
    setIsPlaying((p) => {
      if (p) {
        setCurrentBeats({})
        setPlayhead({ angle: 0, stepMs: 500, tick: 0, progress: 0, hits: [], downbeat: false })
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
        name: SOUND_LABELS[newType],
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

  const loadPreset = (data: CirclePreset) => {
    if (typeof data?.bpm === 'number') setBpm(clamp(data.bpm, MIN_BPM, MAX_BPM))
    if (Array.isArray(data?.instruments)) setInstruments(data.instruments)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            <span className="text-primary">Poly</span>rhythm
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">Rhythm Circle Metronom</p>
        </div>
        <PresetDialog<CirclePreset> mode="circle" currentData={{ bpm, instruments }} onLoad={loadPreset} />
      </div>

      <div className="rounded-2xl border border-border/40 bg-card/40 p-3 backdrop-blur-sm">
        <p className="mb-1 text-center text-xs text-muted-foreground">
          Klicke auf eine Position im Ring, um Beats ein-/auszuschalten
        </p>
        <RhythmCircle
          instruments={instruments}
          currentBeats={currentBeats}
          isPlaying={isPlaying}
          playhead={playhead}
          onToggleBeat={toggleBeat}
        />
      </div>

      <div className="flex items-end justify-center gap-6">
        <div className="flex flex-col items-center gap-3">
          <PlayButton isPlaying={isPlaying} onToggle={toggle} />
          <TapTempo onTempo={setBpm} />
        </div>
        <BpmDial bpm={bpm} onChange={setBpm} />
      </div>

      <section className="space-y-2">
        <SectionLabel>Instrumente</SectionLabel>

        {instruments.length === 0 && (
          <p className="rounded-xl border border-dashed border-border/50 p-6 text-center text-sm text-muted-foreground">
            Noch kein Instrument. Füge unten eines hinzu.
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
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{inst.name}</div>
                  <div className="text-[11px] text-muted-foreground">{inst.beats} Beats</div>
                </div>

                <button
                  type="button"
                  aria-label={inst.muted ? 'Ton an' : 'Stumm'}
                  onClick={() => updateInstrument(inst.id, { muted: !inst.muted })}
                  className={`rounded-lg p-2 transition-colors ${
                    inst.muted ? 'text-muted-foreground/50' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {inst.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>

                <button
                  type="button"
                  aria-label={`${inst.name} entfernen`}
                  onClick={() => removeInstrument(inst.id)}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mt-2 flex items-center gap-3">
                <Slider
                  aria-label={`Lautstärke ${inst.name}`}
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
            <SectionLabel>Sound</SectionLabel>
            <Select aria-label="Sound" value={newType} onChange={setNewType} options={SOUNDS} />
          </div>
          <div className="flex flex-col gap-1">
            <SectionLabel>Beats</SectionLabel>
            <Select aria-label="Beats" value={newBeats} onChange={setNewBeats} options={BEAT_OPTIONS} />
          </div>
          <button
            type="button"
            onClick={addInstrument}
            className="ml-auto flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-all active:scale-95"
          >
            <Plus size={16} />
            Hinzufügen
          </button>
        </div>
      </section>
    </div>
  )
}
