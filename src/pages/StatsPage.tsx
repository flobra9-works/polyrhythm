import { useMemo } from 'react'
import { Clock, Flame, Repeat, TrendingUp } from 'lucide-react'
import { useCollection } from '@/lib/storage'
import { computeStreak, minutesToday, STREAK_MINUTES } from '@/lib/streak'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { PracticeSession } from '@/types'

interface DayTotal {
  date: string
  minutes: number
  loops: number
}

function formatDay(iso: string, locale: string): string {
  return new Date(iso + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'numeric' })
}

function Sparkline({ days, locale, unit }: { days: DayTotal[]; locale: string; unit: string }) {
  const W = 320
  const H = 120
  const PAD = 8

  const max = Math.max(...days.map((d) => d.minutes), 1)
  const step = days.length > 1 ? (W - PAD * 2) / (days.length - 1) : 0

  const points = days.map((d, i) => ({
    x: PAD + i * step,
    y: H - PAD - (d.minutes / max) * (H - PAD * 2),
    day: d,
  }))

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const area = `${line} L ${points[points.length - 1].x} ${H - PAD} L ${points[0].x} ${H - PAD} Z`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={unit}>
      <defs>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.28" />
          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
        </linearGradient>
      </defs>

      {points.length > 1 && <path d={area} fill="url(#fade)" />}
      {points.length > 1 && (
        <path d={line} fill="none" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      )}

      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3" fill="hsl(var(--primary))" />
          <title>
            {formatDay(p.day.date, locale)}: {p.day.minutes} min
          </title>
        </g>
      ))}
    </svg>
  )
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return (
    <div className="rounded-xl border border-border/40 bg-card/40 p-3 text-center">
      <div className="mx-auto mb-1 text-primary">{icon}</div>
      <div className="text-lg font-bold tabular-nums">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  )
}

export function StatsPage() {
  const { t, locale } = useT()
  const { items } = useCollection<PracticeSession>('sessions')

  const days = useMemo<DayTotal[]>(() => {
    const byDate = new Map<string, DayTotal>()
    for (const s of items) {
      const entry = byDate.get(s.date) ?? { date: s.date, minutes: 0, loops: 0 }
      entry.minutes += s.minutes
      entry.loops += s.loops
      byDate.set(s.date, entry)
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
  }, [items])

  const totalMinutes = days.reduce((sum, d) => sum + d.minutes, 0)
  const totalLoops = days.reduce((sum, d) => sum + d.loops, 0)

  const streak = computeStreak(days)
  const today = minutesToday(days)
  const todayDone = today >= STREAK_MINUTES
  const remaining = Math.max(0, STREAK_MINUTES - today)

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight">{t('stats.title')}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t('stats.subtitle')}</p>
      </div>

      <div
        className={cn(
          'rounded-2xl border p-5 text-center transition-colors',
          streak > 0 ? 'border-primary/40 bg-primary/10' : 'border-border/40 bg-card/40',
        )}
      >
        <Flame
          size={26}
          className={cn('mx-auto mb-1', streak > 0 ? 'text-primary glow-text' : 'text-muted-foreground')}
        />
        <div className="font-display text-4xl font-bold tabular-nums">{streak}</div>
        <div className="text-xs font-medium text-muted-foreground">
          {streak === 1 ? t('stats.streakOne') : t('stats.streakMany')}
        </div>

        <div className="mt-3 border-t border-border/40 pt-3">
          {todayDone ? (
            <p className="text-xs text-primary">{t('stats.todayDone', { n: today })}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t('stats.todayRemainingPre')}{' '}
              <span className="font-semibold text-foreground tabular-nums">{remaining}</span>{' '}
              {t('stats.todayRemaining')}
            </p>
          )}
          <div className="mx-auto mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${Math.min(100, (today / STREAK_MINUTES) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat icon={<Clock size={18} className="mx-auto" />} value={totalMinutes} label={t('stats.minutes')} />
        <Stat icon={<Repeat size={18} className="mx-auto" />} value={totalLoops} label={t('stats.loops')} />
        <Stat icon={<TrendingUp size={18} className="mx-auto" />} value={days.length} label={t('stats.days')} />
      </div>

      {days.length > 0 ? (
        <div className="rounded-2xl border border-border/40 bg-card/30 p-4 backdrop-blur-sm">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t('stats.minutesPerDay')}
          </div>
          <Sparkline days={days} locale={locale} unit={t('stats.minutesPerDay')} />
          <div className="mt-2 flex justify-between text-[10px] tabular-nums text-muted-foreground">
            <span>{formatDay(days[0].date, locale)}</span>
            <span>{formatDay(days[days.length - 1].date, locale)}</span>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-sm text-muted-foreground">{t('stats.empty')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('stats.emptyHint')}</p>
        </div>
      )}
    </div>
  )
}
