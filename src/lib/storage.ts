import { useCallback, useEffect, useState } from 'react'

const PREFIX = 'poly.'

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Private mode or a full quota — the app stays usable, just forgetful.
  }
}

/**
 * Renames from the first version of the app, so nobody loses their settings
 * when a tab gets renamed. Safe to run on every start.
 */
export function runMigrations(): void {
  const renames: [from: string, to: string][] = [
    ['standard', 'metronome'],
    ['reading', 'practice'],
  ]

  for (const [from, to] of renames) {
    const old = localStorage.getItem(PREFIX + from)
    if (old !== null && localStorage.getItem(PREFIX + to) === null) {
      localStorage.setItem(PREFIX + to, old)
    }
    localStorage.removeItem(PREFIX + from)
  }

  // The piano was dropped in favour of an open hi-hat. Anything still pointing
  // at it would fall through the synthesiser's switch and play silence.
  for (const key of ['instruments', 'metronome', 'practice', 'presets']) {
    const stored = localStorage.getItem(PREFIX + key)
    if (stored?.includes('"piano"')) {
      localStorage.setItem(PREFIX + key, stored.replaceAll('"piano"', '"openhat"'))
    }
  }

  const presets = loadJSON<{ mode?: string }[]>('presets', [])
  if (presets.some((p) => p.mode === 'standard' || p.mode === 'reading')) {
    saveJSON(
      'presets',
      presets.map((p) => ({
        ...p,
        mode: p.mode === 'standard' ? 'metronome' : p.mode === 'reading' ? 'practice' : p.mode,
      })),
    )
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}

/** `useState` that mirrors its value into localStorage. */
export function usePersistentState<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => loadJSON(key, initial))

  useEffect(() => {
    saveJSON(key, value)
  }, [key, value])

  return [value, setValue]
}

/** A persisted append-only collection with stable ids. */
export function useCollection<T extends { id: string }>(key: string) {
  const [items, setItems] = useState<T[]>(() => loadJSON<T[]>(key, []))

  const persist = useCallback(
    (next: T[]) => {
      setItems(next)
      saveJSON(key, next)
    },
    [key],
  )

  const add = useCallback(
    (item: Omit<T, 'id'> & { id?: string }) => {
      const withId = { ...item, id: item.id ?? crypto.randomUUID() } as T
      persist([...loadJSON<T[]>(key, []), withId])
      return withId
    },
    [key, persist],
  )

  const remove = useCallback(
    (id: string) => {
      persist(loadJSON<T[]>(key, []).filter((i) => i.id !== id))
    },
    [key, persist],
  )

  const clear = useCallback(() => persist([]), [persist])

  return { items, add, remove, clear, reload: () => setItems(loadJSON<T[]>(key, [])) }
}
