import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react'
import { usePersistentState } from './storage'
import { SOUND_TYPES, type SoundType } from './audio'

export type Lang = 'en' | 'de'

const en = {
  'nav.circle': 'Circle',
  'nav.metronome': 'Metronome',
  'nav.practice': 'Practice',
  'nav.stats': 'Stats',
  'nav.settings': 'Settings',

  'common.sound': 'Sound',
  'common.sounds': 'Sounds',
  'common.beats': 'Beats',
  'common.add': 'Add',
  'common.volume': 'Volume',
  'common.less': 'less',
  'common.more': 'more',
  'common.cancel': 'Cancel',
  'common.all': 'All',
  'common.default': 'Default',
  'common.save': 'Save',
  'common.tap': 'Tap',
  'common.tempo': 'Tempo',
  'common.mute': 'Mute',
  'common.unmute': 'Unmute',
  'common.remove': 'Remove {name}',
  'common.delete': 'Delete {name}',
  'common.close': 'Close',
  'common.fullscreen': 'Fullscreen',
  'common.exitFullscreen': 'Leave fullscreen',

  'sound.click': 'Metronome',
  'sound.kick': 'Bass Drum',
  'sound.snare': 'Snare',
  'sound.hihat': 'Hi-Hat',
  'sound.openhat': 'Open Hi-Hat',
  'sound.rim': 'Rimshot',
  'sound.clap': 'Clap',
  'sound.tomHigh': 'Tom High',
  'sound.tomLow': 'Tom Low',
  'sound.ride': 'Ride',
  'sound.crash': 'Crash',
  'sound.cowbell': 'Cowbell',
  'sound.triangle': 'Triangle',
  'sound.xylophone': 'Xylophone',

  'presets.title': 'Presets',
  'presets.manage': 'Manage presets',
  'presets.name': 'Preset name…',
  'presets.empty': 'No presets saved yet.',

  'circle.hint': 'Tap a position on a ring to switch beats on and off',
  'circle.gridHint': 'Tap a step to switch it on and off',
  'circle.view': 'View',
  'circle.viewCircle': 'Circle',
  'circle.viewGrid': 'Grid',
  'circle.instruments': 'Instruments',
  'circle.empty': 'No instrument yet. Add one below.',

  'metronome.subtitle': 'Classic metronome',
  'metronome.timeSignature': 'Time signature',
  'metronome.custom': 'Custom',
  'metronome.subdivision': 'Subdivision',
  'metronome.triplet': 'Triplet',
  'metronome.downbeat': 'Downbeat',
  'metronome.beat': 'Beat',
  'metronome.sub': 'Subdivision',

  'practice.subtitle': 'Sight-reading practice',
  'practice.noteValue': 'Note value',
  'practice.whole': 'Whole',
  'practice.half': 'Half',
  'practice.quarter': 'Quarter',
  'practice.eighth': 'Eighth',
  'practice.sixteenth': 'Sixteenth',
  'practice.barsPerLine': 'Bars/line',
  'practice.lines': 'Lines',
  'practice.endless': 'Endless reading',
  'practice.endlessDesc': 'Lines you have read are replaced with new ones',
  'practice.click': 'Metronome',
  'practice.clickDesc': 'Counts quarter notes, accenting the first of each bar',
  'practice.quarters': 'Quarters',
  'practice.newExercise': 'New exercise',
  'practice.hint': 'Sessions from 30 seconds are saved · from 5 minutes the day counts towards your streak.',
  'practice.bar': 'Bar',
  'practice.line': 'Line',
  'practice.combos': 'Combinations',
  'practice.combosHint': 'Every beat is drawn at random from the selected cells.',

  'stats.title': 'Statistics',
  'stats.subtitle': 'Your practice progress',
  'stats.minutes': 'Minutes',
  'stats.loops': 'Run-throughs',
  'stats.days': 'Days',
  'stats.streakOne': 'day in a row',
  'stats.streakMany': 'days in a row',
  'stats.todayDone': 'Done for today — {n} min practised.',
  'stats.todayRemaining': 'min left today, then the day counts.',
  'stats.todayRemainingPre': 'Another',
  'stats.minutesPerDay': 'Minutes per day',
  'stats.empty': 'No practice data yet.',
  'stats.emptyHint': 'Practise in the Practice tab to collect statistics.',

  'settings.title': 'Settings',
  'settings.appearance': 'Appearance',
  'settings.light': 'Light',
  'settings.dark': 'Dark',
  'settings.system': 'System',
  'settings.language': 'Language',
  'settings.whilePractising': 'While practising',
  'settings.keepAwake': 'Keep screen on',
  'settings.keepAwakeDesc': 'The display stays on during playback',
  'settings.haptics': 'Vibration',
  'settings.hapticsDesc': 'Short feedback on beats and taps',
  'settings.data': 'Data',
  'settings.dataDesc':
    'All settings, presets and practice data live on this device only. There is no account and nothing is sent to a server.',
  'settings.reset': 'Reset everything',
  'settings.resetTitle': 'Reset everything?',
  'settings.resetDesc':
    'Presets, practice statistics and all settings will be deleted. This cannot be undone.',
  'settings.resetConfirm': 'Reset',
  'settings.footer': 'Polyrhythm Metronome · v1.0.0',
}

export type TranslationKey = keyof typeof en

const de: Record<TranslationKey, string> = {
  'nav.circle': 'Kreis',
  'nav.metronome': 'Metronom',
  'nav.practice': 'Übung',
  'nav.stats': 'Statistik',
  'nav.settings': 'Einstellungen',

  'common.sound': 'Sound',
  'common.sounds': 'Sounds',
  'common.beats': 'Beats',
  'common.add': 'Hinzufügen',
  'common.volume': 'Lautstärke',
  'common.less': 'weniger',
  'common.more': 'mehr',
  'common.cancel': 'Abbrechen',
  'common.all': 'Alle',
  'common.default': 'Standard',
  'common.save': 'Speichern',
  'common.tap': 'Tap',
  'common.tempo': 'Tempo',
  'common.mute': 'Stumm',
  'common.unmute': 'Ton an',
  'common.remove': '{name} entfernen',
  'common.delete': '{name} löschen',
  'common.close': 'Schließen',
  'common.fullscreen': 'Vollbild',
  'common.exitFullscreen': 'Vollbild verlassen',

  'sound.click': 'Metronom',
  'sound.kick': 'Bass Drum',
  'sound.snare': 'Snare',
  'sound.hihat': 'Hi-Hat',
  'sound.openhat': 'Hi-Hat offen',
  'sound.rim': 'Rimshot',
  'sound.clap': 'Clap',
  'sound.tomHigh': 'Tom hoch',
  'sound.tomLow': 'Tom tief',
  'sound.ride': 'Ride',
  'sound.crash': 'Crash',
  'sound.cowbell': 'Cowbell',
  'sound.triangle': 'Triangel',
  'sound.xylophone': 'Xylophon',

  'presets.title': 'Presets',
  'presets.manage': 'Presets verwalten',
  'presets.name': 'Preset-Name…',
  'presets.empty': 'Noch keine Presets gespeichert.',

  'circle.hint': 'Tippe auf eine Position im Ring, um Beats ein-/auszuschalten',
  'circle.gridHint': 'Tippe auf einen Schritt, um ihn ein-/auszuschalten',
  'circle.view': 'Ansicht',
  'circle.viewCircle': 'Kreis',
  'circle.viewGrid': 'Raster',
  'circle.instruments': 'Instrumente',
  'circle.empty': 'Noch kein Instrument. Füge unten eines hinzu.',

  'metronome.subtitle': 'Klassischer Metronom',
  'metronome.timeSignature': 'Taktart',
  'metronome.custom': 'Eigene',
  'metronome.subdivision': 'Unterteilung',
  'metronome.triplet': 'Triole',
  'metronome.downbeat': 'Eins',
  'metronome.beat': 'Zählzeit',
  'metronome.sub': 'Unterteilung',

  'practice.subtitle': 'Notenlesen üben',
  'practice.noteValue': 'Notenwert',
  'practice.whole': 'Ganze',
  'practice.half': 'Halbe',
  'practice.quarter': 'Viertel',
  'practice.eighth': 'Achtel',
  'practice.sixteenth': 'Sechzehntel',
  'practice.barsPerLine': 'Takte/Zeile',
  'practice.lines': 'Zeilen',
  'practice.endless': 'Endloses Lesen',
  'practice.endlessDesc': 'Gelesene Zeilen werden durch neue ersetzt',
  'practice.click': 'Metronom',
  'practice.clickDesc': 'Zählt Viertel mit, die Eins jedes Takts betont',
  'practice.quarters': 'Viertel',
  'practice.newExercise': 'Neue Übung',
  'practice.hint': 'Übungen ab 30 Sekunden werden gespeichert · ab 5 Minuten zählt der Tag für deine Serie.',
  'practice.bar': 'Takt',
  'practice.line': 'Zeile',
  'practice.combos': 'Kombinationen',
  'practice.combosHint': 'Jede Zählzeit wird zufällig aus den ausgewählten Zellen gebaut.',

  'stats.title': 'Statistik',
  'stats.subtitle': 'Deine Übungsfortschritte',
  'stats.minutes': 'Minuten',
  'stats.loops': 'Durchläufe',
  'stats.days': 'Tage',
  'stats.streakOne': 'Tag in Folge',
  'stats.streakMany': 'Tage in Folge',
  'stats.todayDone': 'Heute geschafft — {n} Min geübt.',
  'stats.todayRemaining': 'Min heute, dann zählt der Tag.',
  'stats.todayRemainingPre': 'Noch',
  'stats.minutesPerDay': 'Minuten pro Tag',
  'stats.empty': 'Noch keine Übungsdaten vorhanden.',
  'stats.emptyHint': 'Übe im Übungs-Tab, um Statistiken zu sammeln.',

  'settings.title': 'Einstellungen',
  'settings.appearance': 'Erscheinungsbild',
  'settings.light': 'Hell',
  'settings.dark': 'Dunkel',
  'settings.system': 'System',
  'settings.language': 'Sprache',
  'settings.whilePractising': 'Beim Üben',
  'settings.keepAwake': 'Display anlassen',
  'settings.keepAwakeDesc': 'Bildschirm bleibt während der Wiedergabe an',
  'settings.haptics': 'Vibration',
  'settings.hapticsDesc': 'Kurzes Feedback auf Zählzeiten und Taps',
  'settings.data': 'Daten',
  'settings.dataDesc':
    'Alle Einstellungen, Presets und Übungsdaten liegen ausschließlich auf diesem Gerät. Es gibt kein Konto und keine Übertragung an einen Server.',
  'settings.reset': 'Alles zurücksetzen',
  'settings.resetTitle': 'Alles zurücksetzen?',
  'settings.resetDesc':
    'Presets, Übungsstatistik und alle Einstellungen werden gelöscht. Das lässt sich nicht rückgängig machen.',
  'settings.resetConfirm': 'Zurücksetzen',
  'settings.footer': 'Polyrhythm Metronom · v1.0.0',
}

const DICTIONARIES: Record<Lang, Record<TranslationKey, string>> = { en, de }

export const LANGUAGES: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
]

interface I18n {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
  /** BCP 47 tag for `toLocaleDateString` and friends. */
  locale: string
}

const Ctx = createContext<I18n | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  // English by default: the app ships to a wider audience than its author.
  const [lang, setLang] = usePersistentState<Lang>('lang', 'en')

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const raw = DICTIONARIES[lang][key] ?? en[key] ?? key
      if (!vars) return raw
      return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`))
    },
    [lang],
  )

  return (
    <Ctx.Provider value={{ lang, setLang, t, locale: lang === 'de' ? 'de-DE' : 'en-US' }}>{children}</Ctx.Provider>
  )
}

/** The sound picker options, named in the current language. */
export function useSoundOptions(): { value: SoundType; label: string }[] {
  const { t } = useT()
  return SOUND_TYPES.map((value) => ({ value, label: t(`sound.${value}` as TranslationKey) }))
}

export function useT(): I18n {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useT must be used within LanguageProvider')
  return ctx
}
