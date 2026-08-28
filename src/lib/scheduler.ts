import { useEffect, useRef } from 'react'
import { getAudioContext } from './audio'

/** How often the lookahead timer runs, in milliseconds. */
const LOOKAHEAD_MS = 25
/** How far ahead of the audio clock we schedule, in seconds. */
const SCHEDULE_AHEAD = 0.12

export interface EngineOptions {
  isPlaying: boolean
  /**
   * Seconds between two steps. Read fresh on every scheduled step, so tempo
   * changes take effect on the next step without restarting the engine.
   */
  stepDuration: () => number
  /** Schedule audio for `step` at the absolute AudioContext time `time`. */
  onSchedule: (step: number, time: number) => void
  /** Called when `step` actually becomes audible — drives the visuals. */
  onStep: (step: number) => void
}

/**
 * Lookahead scheduler after Chris Wilson's "A Tale of Two Clocks".
 *
 * A plain `setInterval` metronome inherits every hiccup of the JS event loop
 * and drifts audibly within a minute. Here the timer only decides *what* to
 * queue; the Web Audio clock decides *when* it sounds, which is sample
 * accurate. Visual updates are replayed from a queue on rAF so the circle and
 * the sound stay locked together.
 */
export function useMetronomeEngine({ isPlaying, stepDuration, onSchedule, onStep }: EngineOptions): void {
  const stepDurationRef = useRef(stepDuration)
  const onScheduleRef = useRef(onSchedule)
  const onStepRef = useRef(onStep)

  stepDurationRef.current = stepDuration
  onScheduleRef.current = onSchedule
  onStepRef.current = onStep

  useEffect(() => {
    if (!isPlaying) return

    const ac = getAudioContext()
    void ac.resume()

    let step = 0
    let nextStepTime = ac.currentTime + 0.06
    let queue: { step: number; time: number }[] = []
    let raf = 0

    const schedule = () => {
      while (nextStepTime < ac.currentTime + SCHEDULE_AHEAD) {
        onScheduleRef.current(step, nextStepTime)
        queue.push({ step, time: nextStepTime })

        const dur = stepDurationRef.current()
        nextStepTime += Number.isFinite(dur) && dur > 0 ? dur : 0.5
        step++
      }
    }

    const timer = window.setInterval(schedule, LOOKAHEAD_MS)
    schedule()

    const draw = () => {
      const now = ac.currentTime
      let due = -1
      while (queue.length && queue[0].time <= now) due = queue.shift()!.step
      if (due >= 0) onStepRef.current(due)
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      window.clearInterval(timer)
      cancelAnimationFrame(raf)
      queue = []
    }
  }, [isPlaying])
}
