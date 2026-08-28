export const BEATS_PER_BAR = 4

/** How many notation slots one beat is divided into for a given note value. */
export function slotsPerBeat(noteValue: number): number {
  return noteValue / BEATS_PER_BAR
}

/** Combinations are only offered where a beat actually has inner slots. */
export function supportsCombos(noteValue: number): boolean {
  return slotsPerBeat(noteValue) >= 2
}

/**
 * Every possible one-beat rhythm cell as a bit string ('1' = note, '0' = rest),
 * ordered from busiest to emptiest so the picker reads top-left to bottom-right.
 */
export function allCombos(noteValue: number): string[] {
  const n = slotsPerBeat(noteValue)
  const total = 2 ** n
  return Array.from({ length: total }, (_, i) => (total - 1 - i).toString(2).padStart(n, '0'))
}

/** Everything except the fully silent beat — the same spread the app had before. */
export function defaultCombos(noteValue: number): string[] {
  return allCombos(noteValue).filter((c) => c.includes('1'))
}

export function comboToSlots(combo: string): boolean[] {
  return [...combo].map((c) => c === '1')
}

/** Probability that a slot carries a note when no combinations apply. */
const NOTE_DENSITY = 0.55

function generateByDensity(slots: number): boolean[] {
  const bar = Array.from({ length: slots }, () => Math.random() < NOTE_DENSITY)
  // Always start on a note, and never leave a bar nearly empty.
  bar[0] = true
  if (bar.filter(Boolean).length < 2 && slots > 1) bar[Math.floor(slots / 2)] = true
  return bar
}

/**
 * One bar of rhythm. With combinations selected, each beat is drawn from that
 * pool — which is what makes practice targeted rather than merely random.
 */
export function generateBar(noteValue: number, combos: string[]): boolean[] {
  const slots = noteValue === 1 ? 1 : noteValue === 2 ? 2 : noteValue

  if (!supportsCombos(noteValue) || combos.length === 0) return generateByDensity(slots)

  const bar: boolean[] = []
  for (let beat = 0; beat < BEATS_PER_BAR; beat++) {
    bar.push(...comboToSlots(combos[Math.floor(Math.random() * combos.length)]))
  }
  // A bar of nothing but rests is a dead exercise, so give it an anchor.
  if (!bar.some(Boolean)) bar[0] = true
  return bar
}
