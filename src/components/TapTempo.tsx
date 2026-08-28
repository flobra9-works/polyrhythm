import { useCallback, useEffect, useRef, useState } from 'react'
import { Hand } from 'lucide-react'
import { clamp, MAX_BPM, MIN_BPM } from '@/lib/utils'
import { haptic } from '@/lib/device'
import { useT } from '@/lib/i18n'

/** Taps further apart than this start a new measurement. */
const RESET_AFTER_MS = 2500
/** Averaging window — enough to settle, short enough to follow a change. */
const MAX_TAPS = 6

interface Props {
  onTempo: (bpm: number) => void
}

export function TapTempo({ onTempo }: Props) {
  const { t } = useT()
  const taps = useRef<number[]>([])
  const [count, setCount] = useState(0)
  const [pulse, setPulse] = useState(false)

  useEffect(() => {
    if (!pulse) return
    const timer = window.setTimeout(() => setPulse(false), 120)
    return () => window.clearTimeout(timer)
  }, [pulse])

  const tap = useCallback(() => {
    const now = performance.now()
    const prev = taps.current

    if (prev.length && now - prev[prev.length - 1] > RESET_AFTER_MS) prev.length = 0
    prev.push(now)
    if (prev.length > MAX_TAPS) prev.shift()

    haptic(10)
    setPulse(true)
    setCount(prev.length)

    if (prev.length >= 2) {
      const span = prev[prev.length - 1] - prev[0]
      const avg = span / (prev.length - 1)
      if (avg > 0) onTempo(Math.round(clamp(60000 / avg, MIN_BPM, MAX_BPM)))
    }
  }, [onTempo])

  return (
    <button
      type="button"
      onPointerDown={tap}
      className={`flex h-11 select-none items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-all active:scale-95 ${
        pulse
          ? 'border-primary bg-primary/15 text-primary'
          : 'border-border/40 bg-secondary/50 text-muted-foreground hover:text-foreground'
      }`}
    >
      <Hand size={16} />
      <span>{t('common.tap')}</span>
      {count >= 2 && <span className="text-xs tabular-nums opacity-60">{count}</span>}
    </button>
  )
}
