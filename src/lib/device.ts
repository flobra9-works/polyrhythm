import { useCallback, useEffect, useRef, useState } from 'react'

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

interface OrientationLock extends ScreenOrientation {
  lock?: (orientation: 'landscape' | 'portrait') => Promise<void>
}

/**
 * Real fullscreen plus, where the platform allows it, a landscape lock — a
 * staff of music wants every pixel of width it can get.
 *
 * Both are best-effort: iOS Safari has no Fullscreen API on the page element
 * and no orientation lock at all, so the caller must keep working without them.
 */
export function useFullscreen() {
  const [active, setActive] = useState(false)

  useEffect(() => {
    const sync = () => setActive(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  const enter = useCallback(async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
    } catch {
      /* not supported — the caller still shows its own focus layout */
    }
    try {
      await (screen.orientation as OrientationLock)?.lock?.('landscape')
    } catch {
      /* refused on desktop and iOS */
    }
  }, [])

  const exit = useCallback(async () => {
    try {
      screen.orientation?.unlock?.()
    } catch {
      /* ignore */
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
    } catch {
      /* ignore */
    }
  }, [])

  return { active, enter, exit }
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
