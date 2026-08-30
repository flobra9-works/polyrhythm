import { useCallback, useEffect, useRef, useState } from 'react'
import { Infinity as InfinityIcon, Maximize2, Minimize2, RefreshCw, Timer } from 'lucide-react'
import { BpmQuick } from '@/components/BpmQuick'
import { ComboPicker } from '@/components/ComboPicker'
import { FloatingPlay } from '@/components/FloatingPlay'
import { HeaderActions } from '@/components/HeaderActions'
import { NotationStaff } from '@/components/NotationStaff'
import { PlayButton } from '@/components/PlayButton'
import { PresetDialog } from '@/components/PresetDialog'
import { TapTempo } from '@/components/TapTempo'
import { Chip, SectionLabel, Select, Slider, Stepper } from '@/components/ui'
import { playSound } from '@/lib/audio'
import { haptic, useFullscreen, useWakeLock } from '@/lib/device'
import { useSoundOptions, useT, type TranslationKey } from '@/lib/i18n'
import { generateBar, supportsCombos } from '@/lib/rhythm'
import { useMetronomeEngine } from '@/lib/scheduler'
import { clamp, cn, MAX_BPM, MIN_BPM, todayISO } from '@/lib/utils'
import { useCollection } from '@/lib/storage'
import { useMetronome } from '@/store/metronome'
import type { PracticeConfig, PracticeSession } from '@/types'

export const NOTE_VALUES: { key: TranslationKey; noteValue: number; slotsPerBar: number }[] = [
  { key: 'practice.whole', noteValue: 1, slotsPerBar: 1 },
  { key: 'practice.half', noteValue: 2, slotsPerBar: 2 },
  { key: 'practice.quarter', noteValue: 4, slotsPerBar: 4 },
  { key: 'practice.eighth', noteValue: 8, slotsPerBar: 8 },
  { key: 'practice.sixteenth', noteValue: 16, slotsPerBar: 16 },
]

/** Every bar is 4/4, so a bar is always four quarter notes long. */
const QUARTERS_PER_BAR = 4

export function PracticePage() {
  const { t } = useT()
  const sounds = useSoundOptions()
  const { bpm, setBpm, practiceConfig, setPracticeConfig, keepAwake } = useMetronome()
  const { complexity, barsPerLine, lines, endless, sound, combos, click, clickAccentSound, clickSound, clickVolume } =
    practiceConfig

  const [isPlaying, setIsPlaying] = useState(false)
  const [bars, setBars] = useState<boolean[][]>([])
  const [currentBar, setCurrentBar] = useState(-1)
  const [currentSlot, setCurrentSlot] = useState(-1)
  const [focus, setFocus] = useState(false)
  const { active: isFullscreen, enter, exit } = useFullscreen()
  const { add: addSession } = useCollection<PracticeSession>('sessions')

  useWakeLock(isPlaying && keepAwake)

  const { noteValue, slotsPerBar } = NOTE_VALUES[complexity]
  const activeCombos = combos[String(noteValue)] ?? []
  const totalBars = barsPerLine * lines

  const patch = (p: Partial<PracticeConfig>) => setPracticeConfig((c) => ({ ...c, ...p }))

  const bpmRef = useRef(bpm)
  bpmRef.current = bpm
  const barsRef = useRef(bars)
  barsRef.current = bars
  const slotsRef = useRef(slotsPerBar)
  slotsRef.current = slotsPerBar
  const soundRef = useRef(sound)
  soundRef.current = sound
  const clickRef = useRef(practiceConfig)
  clickRef.current = practiceConfig
  const layoutRef = useRef({ barsPerLine, lines, endless, noteValue, combos: activeCombos })
  layoutRef.current = { barsPerLine, lines, endless, noteValue, combos: activeCombos }

  const lastLine = useRef(-1)
  const startedAt = useRef<number | null>(null)
  const loops = useRef(0)

  const regenerate = useCallback(() => {
    setBars(Array.from({ length: totalBars }, () => generateBar(noteValue, activeCombos)))
    setCurrentBar(-1)
    setCurrentSlot(-1)
    lastLine.current = -1
    // Joined rather than compared by reference: the array is rebuilt on
    // every render, so its identity would retrigger this forever.
  }, [totalBars, noteValue, activeCombos.join()])

  useEffect(() => {
    regenerate()
  }, [regenerate])

  // Leaving fullscreen by gesture or Escape must also leave the focus layout.
  useEffect(() => {
    if (focus && !isFullscreen) setFocus(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullscreen])

  const stepDuration = useCallback(() => 60 / bpmRef.current / (slotsRef.current / QUARTERS_PER_BAR), [])

  const onSchedule = useCallback((step: number, time: number) => {
    const list = barsRef.current
    if (!list.length) return
    const slots = slotsRef.current
    const bar = Math.floor(step / slots) % list.length
    const slot = step % slots
    if (list[bar]?.[slot]) playSound(soundRef.current, 0.7, time)

    const c = clickRef.current
    if (!c.click) return

    /**
     * The click counts quarter notes, which is not the same grid the exercise
     * runs on. With whole or half notes one step spans several quarters, so
     * those extra clicks are placed inside the step; with eighths or smaller
     * several steps share one quarter, so most steps carry no click at all.
     */
    const quartersPerStep = QUARTERS_PER_BAR / slots
    const quarterSeconds = 60 / bpmRef.current
    const tick = (quarter: number, at: number) =>
      playSound(quarter % QUARTERS_PER_BAR === 0 ? c.clickAccentSound : c.clickSound, c.clickVolume, at)

    if (quartersPerStep >= 1) {
      for (let i = 0; i < quartersPerStep; i++) {
        tick(step * quartersPerStep + i, time + i * quarterSeconds)
      }
    } else {
      const stepsPerQuarter = 1 / quartersPerStep
      if (step % stepsPerQuarter === 0) tick(step / stepsPerQuarter, time)
    }
  }, [])

  const onStep = useCallback((step: number) => {
    const list = barsRef.current
    if (!list.length) return

    const slots = slotsRef.current
    const barIndex = Math.floor(step / slots) % list.length
    const slot = step % slots
    setCurrentBar(barIndex)
    setCurrentSlot(slot)
    if (list[barIndex]?.[slot]) haptic(barIndex === 0 && slot === 0 ? 16 : 8)

    const cycle = slots * list.length
    if (step > 0 && cycle > 0 && step % cycle === 0) loops.current++

    // Endless reading: once the playhead has left a line, that line is replaced
    // with fresh material, so there is always something new coming up. Only the
    // line behind the playhead is touched — never the one being read or the
    // notes the scheduler has already queued.
    const { barsPerLine: bpl, lines: lineCount, endless: on, noteValue: nv, combos: pool } = layoutRef.current
    const line = Math.floor(barIndex / bpl)
    if (line !== lastLine.current) {
      const previous = lastLine.current
      lastLine.current = line
      if (on && lineCount > 1 && previous >= 0) {
        setBars((current) =>
          current.map((bar, i) => (Math.floor(i / bpl) === previous ? generateBar(nv, pool) : bar)),
        )
      }
    }
  }, [])

  useMetronomeEngine({ isPlaying, stepDuration, onSchedule, onStep })

  const saveSession = () => {
    if (startedAt.current === null) return
    const elapsed = Date.now() - startedAt.current
    startedAt.current = null

    // Anything under half a minute is not a practice session worth logging.
    if (elapsed >= 30_000) {
      addSession({ date: todayISO(), minutes: Math.max(1, Math.round(elapsed / 60_000)), loops: loops.current })
    }
    loops.current = 0
  }

  const toggle = () => {
    setIsPlaying((p) => {
      if (p) {
        saveSession()
        setCurrentBar(-1)
        setCurrentSlot(-1)
        lastLine.current = -1
      } else {
        startedAt.current = Date.now()
        loops.current = 0
        lastLine.current = -1
      }
      return !p
    })
  }

  // A session in progress when the page unmounts should still count.
  useEffect(() => () => saveSession(), [])

  const toggleEndless = () => {
    // Reading ahead only works if there is a line ahead to read.
    if (!endless && lines < 2) patch({ endless: true, lines: 2 })
    else patch({ endless: !endless })
  }

  const openFocus = () => {
    setFocus(true)
    void enter()
  }

  const closeFocus = () => {
    setFocus(false)
    void exit()
  }

  const currentLine = currentBar >= 0 ? Math.floor(currentBar / barsPerLine) : 0

  const staff = (
    <NotationStaff
      bars={bars}
      barsPerLine={barsPerLine}
      noteValue={noteValue}
      currentBar={currentBar}
      currentSlot={currentSlot}
      isPlaying={isPlaying}
    />
  )

  const position = (
    <>
      {lines > 1 && `${t('practice.line')} ${currentLine + 1}/${lines} · `}
      {t('practice.bar')} {(Math.max(currentBar, 0) % barsPerLine) + 1}/{barsPerLine} · {bpm} BPM
    </>
  )

  // Focus mode: nothing but the music and the few controls you touch mid-piece.
  if (focus) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col gap-3 bg-background p-3 safe-top safe-bottom">
        <div className="flex shrink-0 items-center justify-between">
          <span className="text-xs uppercase tracking-[0.15em] tabular-nums text-muted-foreground">{position}</span>
          <button
            type="button"
            aria-label={t('common.exitFullscreen')}
            onClick={closeFocus}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border/40 bg-secondary/50 text-muted-foreground transition-colors hover:text-foreground"
          >
            <Minimize2 size={18} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-center overflow-y-auto">
          {/* Capped so the notes stay a sane size on a wide screen. */}
          <div className="mx-auto w-full max-w-5xl">{staff}</div>
        </div>

        <div className="flex shrink-0 items-center justify-center gap-4">
          <button
            type="button"
            aria-label={t('practice.newExercise')}
            onClick={regenerate}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border/40 bg-secondary/50 text-muted-foreground transition-all hover:text-foreground active:scale-95"
          >
            <RefreshCw size={18} />
          </button>
          <BpmQuick bpm={bpm} onChange={setBpm} />
          <PlayButton isPlaying={isPlaying} onToggle={toggle} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <HeaderActions>
        <button
          type="button"
          aria-label={t('common.fullscreen')}
          onClick={openFocus}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/40 bg-secondary/50 text-muted-foreground transition-colors hover:text-foreground"
        >
          <Maximize2 size={15} />
        </button>
        <PresetDialog<PracticeConfig>
          mode="practice"
          currentData={practiceConfig}
          onLoad={(d) => d && setPracticeConfig((c) => ({ ...c, ...d }))}
        />
      </HeaderActions>

      {staff}

      <div className="text-center text-xs uppercase tracking-[0.15em] tabular-nums text-muted-foreground">
        {position}
      </div>

      <section className="space-y-2">
        <SectionLabel className="text-center">{t('practice.noteValue')}</SectionLabel>
        <div className="flex flex-wrap justify-center gap-2">
          {NOTE_VALUES.map((n, i) => (
            <Chip key={n.key} active={complexity === i} onClick={() => patch({ complexity: i })}>
              {t(n.key)}
            </Chip>
          ))}
        </div>
      </section>

      {supportsCombos(noteValue) && (
        <ComboPicker
          noteValue={noteValue}
          selected={activeCombos}
          onChange={(next) => patch({ combos: { ...combos, [String(noteValue)]: next } })}
        />
      )}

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

      <div className="flex items-end justify-center gap-5">
        <Stepper label={t('practice.barsPerLine')} value={barsPerLine} onChange={(v) => patch({ barsPerLine: v })} min={1} max={4} />
        <Stepper
          label={t('practice.lines')}
          value={lines}
          onChange={(v) => patch({ lines: v, endless: v < 2 ? false : endless })}
          min={1}
          max={4}
        />
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={endless}
        onClick={toggleEndless}
        className={cn(
          'flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-all',
          endless ? 'border-primary bg-primary/10' : 'border-border/40 bg-card/40',
        )}
      >
        <InfinityIcon size={18} className={endless ? 'text-primary' : 'text-muted-foreground'} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{t('practice.endless')}</span>
          <span className="block text-xs text-muted-foreground">{t('practice.endlessDesc')}</span>
        </span>
        <span
          className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', endless ? 'bg-primary' : 'bg-muted')}
        >
          <span
            className={cn(
              'absolute top-0.5 h-5 w-5 rounded-full bg-background transition-transform',
              endless ? 'translate-x-[1.375rem]' : 'translate-x-0.5',
            )}
          />
        </span>
      </button>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border/40 bg-card/40 p-3">
        <SectionLabel>{t('common.sound')}</SectionLabel>
        <Select
          aria-label={t('common.sound')}
          value={sound}
          onChange={(v) => {
            patch({ sound: v })
            playSound(v, 0.7)
          }}
          options={sounds}
          className="flex-1"
        />
      </div>

      <section
        className={cn(
          'rounded-xl border transition-all',
          click ? 'border-primary/50 bg-primary/5' : 'border-border/40 bg-card/40',
        )}
      >
        <button
          type="button"
          role="switch"
          aria-checked={click}
          onClick={() => patch({ click: !click })}
          className="flex w-full items-center gap-3 p-4 text-left"
        >
          <Timer size={18} className={click ? 'text-primary' : 'text-muted-foreground'} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">{t('practice.click')}</span>
            <span className="block text-xs text-muted-foreground">{t('practice.clickDesc')}</span>
          </span>
          <span
            className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', click ? 'bg-primary' : 'bg-muted')}
          >
            <span
              className={cn(
                'absolute top-0.5 h-5 w-5 rounded-full bg-background transition-transform',
                click ? 'translate-x-[1.375rem]' : 'translate-x-0.5',
              )}
            />
          </span>
        </button>

        {click && (
          <div className="space-y-3 border-t border-border/40 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">{t('metronome.downbeat')}</span>
              <Select
                aria-label={t('metronome.downbeat')}
                value={clickAccentSound}
                onChange={(v) => {
                  patch({ clickAccentSound: v })
                  playSound(v, clickVolume)
                }}
                options={sounds}
                className="w-40"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">{t('practice.quarters')}</span>
              <Select
                aria-label={t('practice.quarters')}
                value={clickSound}
                onChange={(v) => {
                  patch({ clickSound: v })
                  playSound(v, clickVolume)
                }}
                options={sounds}
                className="w-40"
              />
            </div>
            <div className="flex items-center gap-3">
              <span className="shrink-0 text-xs text-muted-foreground">{t('common.volume')}</span>
              <Slider
                aria-label={t('common.volume')}
                value={clickVolume}
                onChange={(v) => patch({ clickVolume: v })}
              />
              <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                {Math.round(clickVolume * 100)}%
              </span>
            </div>
          </div>
        )}
      </section>

      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={regenerate}
          className="flex h-11 items-center gap-2 rounded-xl border border-border/40 bg-secondary/50 px-4 text-sm font-medium text-muted-foreground transition-all hover:text-foreground active:scale-95"
        >
          <RefreshCw size={16} />
          {t('practice.newExercise')}
        </button>
      </div>

      {/* Right padding keeps the last line clear of the floating play button. */}
      <p className="pr-20 text-center text-[11px] text-muted-foreground">
        {t('practice.hint')}
      </p>

      <FloatingPlay isPlaying={isPlaying} onToggle={toggle} />
    </div>
  )
}
