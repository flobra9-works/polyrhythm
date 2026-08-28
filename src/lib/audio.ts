export type SoundType =
  | 'click'
  | 'kick'
  | 'snare'
  | 'hihat'
  | 'rim'
  | 'clap'
  | 'tomHigh'
  | 'tomLow'
  | 'ride'
  | 'crash'
  | 'cowbell'
  | 'triangle'
  | 'piano'
  | 'xylophone'

export const SOUNDS: { value: SoundType; label: string }[] = [
  { value: 'click', label: 'Metronom' },
  { value: 'kick', label: 'Bass Drum' },
  { value: 'snare', label: 'Snare' },
  { value: 'hihat', label: 'Hi-Hat' },
  { value: 'rim', label: 'Rimshot' },
  { value: 'clap', label: 'Clap' },
  { value: 'tomHigh', label: 'Tom hoch' },
  { value: 'tomLow', label: 'Tom tief' },
  { value: 'ride', label: 'Ride' },
  { value: 'crash', label: 'Crash' },
  { value: 'cowbell', label: 'Cowbell' },
  { value: 'triangle', label: 'Triangel' },
  { value: 'piano', label: 'Klavier' },
  { value: 'xylophone', label: 'Xylophon' },
]

export const SOUND_LABELS = Object.fromEntries(SOUNDS.map((s) => [s.value, s.label])) as Record<SoundType, string>

let ctx: AudioContext | null = null
let master: GainNode | null = null

/** Cached noise buffers, keyed by sample length (negative = no decay). */
const noiseCache = new Map<number, AudioBuffer>()

export function getAudioContext(): AudioContext {
  if (!ctx) {
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new Ctor({ latencyHint: 'interactive' })
    master = ctx.createGain()
    master.gain.value = 1
    master.connect(ctx.destination)
  }
  return ctx
}

/**
 * Must be called from a user gesture. Mobile browsers start the context
 * suspended, and iOS additionally needs a silent buffer to truly unlock it.
 */
export async function unlockAudio(): Promise<void> {
  const ac = getAudioContext()
  if (ac.state === 'suspended') await ac.resume()
  const buf = ac.createBuffer(1, 1, ac.sampleRate)
  const src = ac.createBufferSource()
  src.buffer = buf
  src.connect(ac.destination)
  src.start(0)
}

export function setMasterVolume(v: number): void {
  if (master) master.gain.value = Math.max(0, Math.min(1, v))
}

function noiseBuffer(ac: AudioContext, seconds: number, decay: boolean): AudioBuffer {
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds))
  const key = decay ? length : -length
  const cached = noiseCache.get(key)
  if (cached) return cached

  const buffer = ac.createBuffer(1, length, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const n = Math.random() * 2 - 1
    data[i] = decay ? n * (1 - i / length) : n
  }
  noiseCache.set(key, buffer)
  return buffer
}

/** A gain node with a percussive envelope, already wired to `dest`. */
function envelope(
  ac: AudioContext,
  dest: AudioNode,
  t: number,
  peak: number,
  decay: number,
  attack = 0,
): GainNode {
  const g = ac.createGain()
  if (attack > 0) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack)
  } else {
    g.gain.setValueAtTime(Math.max(peak, 0.0002), t)
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
  g.connect(dest)
  return g
}

function osc(
  ac: AudioContext,
  dest: AudioNode,
  t: number,
  type: OscillatorType,
  freq: number,
  decay: number,
  endFreq?: number,
  glide = decay,
): void {
  const o = ac.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (endFreq !== undefined) o.frequency.exponentialRampToValueAtTime(endFreq, t + glide)
  o.connect(dest)
  o.start(t)
  o.stop(t + decay)
}

function noise(ac: AudioContext, dest: AudioNode, t: number, seconds: number, decay = true): void {
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac, seconds, decay)
  src.connect(dest)
  src.start(t)
  src.stop(t + seconds)
}

function filter(ac: AudioContext, dest: AudioNode, type: BiquadFilterType, freq: number, q = 1): BiquadFilterNode {
  const f = ac.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  f.connect(dest)
  return f
}

/**
 * The classic six inharmonic square waves behind every analogue cymbal and
 * cowbell — the ratios are what stop it sounding like a plain chord.
 */
const METAL_RATIOS = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523]

function metallic(
  ac: AudioContext,
  dest: AudioNode,
  t: number,
  peak: number,
  base: number,
  decay: number,
  filterType: BiquadFilterType,
  filterFreq: number,
  q = 1,
): void {
  const env = envelope(ac, dest, t, peak, decay)
  const shaped = filter(ac, env, filterType, filterFreq, q)
  for (const ratio of METAL_RATIOS) osc(ac, shaped, t, 'square', base * ratio, decay)
}

/** A struck bar or string: a fundamental plus a few fixed partials. */
function struck(
  ac: AudioContext,
  dest: AudioNode,
  t: number,
  peak: number,
  base: number,
  decay: number,
  partials: [ratio: number, gain: number, decayScale: number][],
  type: OscillatorType = 'sine',
): void {
  for (const [ratio, gain, decayScale] of partials) {
    const d = decay * decayScale
    const env = envelope(ac, dest, t, peak * gain, d, 0.004)
    osc(ac, env, t, type, base * ratio, d)
  }
}

/**
 * Schedule one hit at an absolute AudioContext time.
 * Pass `time = 0` to play immediately (used for previews and tap feedback).
 */
export function playSound(type: SoundType, volume = 0.8, time = 0): void {
  const ac = getAudioContext()
  const t = time > 0 ? time : ac.currentTime
  const out: AudioNode = master ?? ac.destination
  const v = Math.max(0.0001, volume)

  switch (type) {
    case 'click': {
      // Dry, high and very short — it cuts through an instrument without ringing.
      const env = envelope(ac, out, t, v * 0.5, 0.035)
      osc(ac, env, t, 'sine', 1400, 0.035, 900)
      const tick = envelope(ac, out, t, v * 0.25, 0.012)
      noise(ac, filter(ac, tick, 'highpass', 6000), t, 0.012)
      break
    }

    case 'kick': {
      const env = envelope(ac, out, t, v, 0.3)
      osc(ac, env, t, 'sine', 150, 0.3, 30, 0.15)
      break
    }

    case 'snare': {
      const rattle = envelope(ac, out, t, v * 0.7, 0.15)
      noise(ac, rattle, t, 0.1)
      const body = envelope(ac, out, t, v, 0.12)
      osc(ac, body, t, 'triangle', 200, 0.12, 80, 0.07)
      break
    }

    case 'hihat': {
      const env = envelope(ac, out, t, v, 0.06)
      noise(ac, filter(ac, env, 'highpass', 7000), t, 0.05)
      break
    }

    case 'rim': {
      const env = envelope(ac, out, t, v * 0.5, 0.04)
      osc(ac, env, t, 'square', 800, 0.04)
      break
    }

    case 'clap': {
      // Three noise bursts a hair apart: that stagger is what reads as "hands".
      for (let i = 0; i < 3; i++) {
        const at = t + i * 0.01
        const env = envelope(ac, out, at, v * 0.6, 0.08)
        noise(ac, filter(ac, env, 'bandpass', 1200, 2), at, 0.02, false)
      }
      break
    }

    case 'tomHigh': {
      const env = envelope(ac, out, t, v * 0.9, 0.32)
      osc(ac, env, t, 'sine', 260, 0.32, 120, 0.25)
      const skin = envelope(ac, out, t, v * 0.12, 0.05)
      noise(ac, filter(ac, skin, 'bandpass', 900, 1.5), t, 0.03)
      break
    }

    case 'tomLow': {
      const env = envelope(ac, out, t, v * 0.9, 0.5)
      osc(ac, env, t, 'sine', 130, 0.5, 58, 0.38)
      const skin = envelope(ac, out, t, v * 0.12, 0.06)
      noise(ac, filter(ac, skin, 'bandpass', 500, 1.5), t, 0.04)
      break
    }

    case 'ride': {
      metallic(ac, out, t, v * 0.3, 520, 0.9, 'bandpass', 5200, 1.2)
      // The stick ping on top of the wash is what makes a ride a ride.
      const ping = envelope(ac, out, t, v * 0.3, 0.14)
      osc(ac, ping, t, 'sine', 3100, 0.14, 2400)
      break
    }

    case 'crash': {
      const wash = envelope(ac, out, t, v * 0.45, 1.6)
      noise(ac, filter(ac, wash, 'highpass', 3500), t, 1.5)
      metallic(ac, out, t, v * 0.18, 420, 1.3, 'highpass', 5500)
      break
    }

    case 'cowbell': {
      const env = envelope(ac, out, t, v * 0.4, 0.15)
      osc(ac, env, t, 'square', 587, 0.15)
      osc(ac, env, t, 'square', 845, 0.15)
      break
    }

    case 'triangle': {
      // Very high, very long, slightly out of tune with itself so it shimmers.
      struck(ac, out, t, v * 0.22, 4200, 1.4, [
        [1, 1, 1],
        [1.452, 0.7, 0.85],
        [2.07, 0.45, 0.7],
      ])
      break
    }

    case 'piano': {
      struck(
        ac,
        out,
        t,
        v * 0.55,
        523.25,
        1.1,
        [
          [1, 1, 1],
          [2, 0.4, 0.75],
          [3, 0.18, 0.55],
          [4.02, 0.08, 0.4],
        ],
        'triangle',
      )
      break
    }

    case 'xylophone': {
      // A wooden bar rings mostly at the fundamental and its third partial.
      struck(ac, out, t, v * 0.5, 1046.5, 0.4, [
        [1, 1, 1],
        [3.01, 0.3, 0.55],
      ])
      const mallet = envelope(ac, out, t, v * 0.2, 0.012)
      noise(ac, filter(ac, mallet, 'bandpass', 3000, 1.2), t, 0.008)
      break
    }
  }
}
