import type { SoundType } from './lib/audio'

export interface Instrument {
  id: string
  type: SoundType
  name: string
  /** How many equal steps this instrument divides the bar into. */
  beats: number
  volume: number
  muted: boolean
  /** One flag per beat; `false` means the step is silent but still visible. */
  pattern: boolean[]
}

export interface MetronomeConfig {
  numerator: number
  denominator: number
  /** Steps per beat: 1 = quarters, 2 = eighths, 3 = triplets, 4 = sixteenths. */
  subdivision: number
  volume: number
  muted: boolean
  /** Sound on beat one. */
  accentSound: SoundType
  /** Sound on the remaining beats. */
  beatSound: SoundType
  /** Sound on the subdivisions between beats. */
  subSound: SoundType
}

export interface PracticeConfig {
  /** Index into `NOTE_VALUES`. */
  complexity: number
  barsPerLine: number
  lines: number
  /** Replace each line with fresh material once the playhead has left it. */
  endless: boolean
  sound: SoundType
  /** Count quarter notes alongside the exercise. */
  click: boolean
  /** Sound on the first quarter of a bar. */
  clickAccentSound: SoundType
  /** Sound on the remaining quarters. */
  clickSound: SoundType
  clickVolume: number
  /** Selected one-beat rhythm cells, keyed by note value ("8" | "16"). */
  combos: Record<string, string[]>
}

export type PresetMode = 'circle' | 'metronome' | 'practice'

export interface Preset {
  id: string
  name: string
  mode: PresetMode
  createdAt: string
  data: unknown
}

export interface PracticeSession {
  id: string
  /** `YYYY-MM-DD` in local time. */
  date: string
  minutes: number
  /** Completed run-throughs of the generated exercise. */
  loops: number
}

export type Theme = 'light' | 'dark' | 'system'

/** How the first tab draws the pattern. */
export type CircleView = 'circle' | 'grid'
