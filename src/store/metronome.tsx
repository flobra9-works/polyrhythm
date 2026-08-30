import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { usePersistentState } from '@/lib/storage'
import { setHapticsEnabled } from '@/lib/device'
import { defaultCombos } from '@/lib/rhythm'
import type { CircleView, Instrument, MetronomeConfig, PracticeConfig } from '@/types'

export const DEFAULT_INSTRUMENTS: Instrument[] = [
  { id: '1', type: 'kick', name: 'Bass Drum', beats: 4, volume: 0.8, muted: false, pattern: [true, false, true, false] },
  { id: '2', type: 'hihat', name: 'Hi-Hat', beats: 8, volume: 0.5, muted: false, pattern: Array(8).fill(true) },
]

export const DEFAULT_METRONOME: MetronomeConfig = {
  numerator: 4,
  denominator: 4,
  subdivision: 1,
  volume: 0.8,
  muted: false,
  accentSound: 'cowbell',
  beatSound: 'rim',
  subSound: 'hihat',
}

export const DEFAULT_PRACTICE: PracticeConfig = {
  complexity: 2,
  barsPerLine: 2,
  lines: 1,
  endless: false,
  sound: 'snare',
  click: false,
  clickAccentSound: 'cowbell',
  clickSound: 'click',
  clickVolume: 0.5,
  combos: { '8': defaultCombos(8), '16': defaultCombos(16) },
}

interface MetronomeStore {
  bpm: number
  setBpm: React.Dispatch<React.SetStateAction<number>>
  instruments: Instrument[]
  setInstruments: React.Dispatch<React.SetStateAction<Instrument[]>>
  circleView: CircleView
  setCircleView: React.Dispatch<React.SetStateAction<CircleView>>
  metronomeConfig: MetronomeConfig
  setMetronomeConfig: React.Dispatch<React.SetStateAction<MetronomeConfig>>
  practiceConfig: PracticeConfig
  setPracticeConfig: React.Dispatch<React.SetStateAction<PracticeConfig>>
  haptics: boolean
  setHaptics: React.Dispatch<React.SetStateAction<boolean>>
  keepAwake: boolean
  setKeepAwake: React.Dispatch<React.SetStateAction<boolean>>
}

const Ctx = createContext<MetronomeStore | null>(null)

export function MetronomeProvider({ children }: { children: ReactNode }) {
  const [bpm, setBpm] = usePersistentState('bpm', 120)
  const [instruments, setInstruments] = usePersistentState<Instrument[]>('instruments', DEFAULT_INSTRUMENTS)
  const [circleView, setCircleView] = usePersistentState<CircleView>('circleView', 'circle')
  const [storedMetronome, setMetronomeConfig] = usePersistentState<MetronomeConfig>('metronome', DEFAULT_METRONOME)
  const [storedPractice, setPracticeConfig] = usePersistentState<PracticeConfig>('practice', DEFAULT_PRACTICE)
  const [haptics, setHaptics] = usePersistentState('haptics', true)
  const [keepAwake, setKeepAwake] = usePersistentState('keepAwake', true)

  useEffect(() => {
    setHapticsEnabled(haptics)
  }, [haptics])

  // Settings saved by an older version lack the newer fields; fill them in
  // rather than making every consumer guard against undefined.
  const metronomeConfig = { ...DEFAULT_METRONOME, ...storedMetronome }
  const practiceConfig = {
    ...DEFAULT_PRACTICE,
    ...storedPractice,
    combos: { ...DEFAULT_PRACTICE.combos, ...storedPractice.combos },
  }

  return (
    <Ctx.Provider
      value={{
        bpm,
        setBpm,
        instruments,
        setInstruments,
        circleView,
        setCircleView,
        metronomeConfig,
        setMetronomeConfig,
        practiceConfig,
        setPracticeConfig,
        haptics,
        setHaptics,
        keepAwake,
        setKeepAwake,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export function useMetronome(): MetronomeStore {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useMetronome must be used within MetronomeProvider')
  return ctx
}
