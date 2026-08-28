import { useEffect, useRef } from 'react'

interface WakeLockSentinelLike {
  release: () => Promise<void>
  addEventListener: (type: 'release', cb: () => void) => void
}

/**
 * Keeps the screen awake while the metronome runs. Practising with a phone on
 * a music stand is the main use case, and a screen that dims after 30 seconds
 * makes the app useless there.
 */
export function useWakeLock(active: boolean): void {
  const sentinel = useRef<WakeLockSentinelLike | null>(null)

  useEffect(() => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> }
    }
    if (!nav.wakeLock) return

    let cancelled = false

    const acquire = async () => {
      try {
        const s = await nav.wakeLock!.request('screen')
        if (cancelled) {
          void s.release()
          return
        }
        sentinel.current = s
      } catch {
        // Denied (e.g. low battery) — not worth surfacing to the user.
      }
    }

    const release = () => {
      sentinel.current?.release().catch(() => {})
      sentinel.current = null
    }

    // The lock is dropped whenever the tab is hidden, so re-acquire on return.
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && active && !sentinel.current) void acquire()
    }

    if (active) void acquire()
    else release()

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      release()
    }
  }, [active])
}

let hapticsEnabled = true

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled
}

/** Short vibration for downbeats and taps. No-op where unsupported (iOS Safari). */
export function haptic(pattern: number | number[] = 12): void {
  if (!hapticsEnabled) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* ignore */
  }
}
