import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function Chip({
  active,
  onClick,
  children,
  className,
}: {
  active?: boolean
  onClick?: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'select-none rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border/40 bg-secondary/50 text-muted-foreground hover:text-foreground',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  suffix,
  size = 'md',
}: {
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  label?: string
  suffix?: string
  size?: 'md' | 'lg'
}) {
  const { t } = useT()
  const btn =
    'flex items-center justify-center rounded-full border border-border/40 bg-secondary/50 text-muted-foreground transition-colors hover:text-foreground active:scale-95'
  const dim = size === 'lg' ? 'h-11 w-11 text-xl' : 'h-8 w-8 text-base'

  return (
    <div className="flex flex-col items-center gap-1">
      {label && <SectionLabel>{label}</SectionLabel>}
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={t('common.less')}
          className={cn(btn, dim)}
          onClick={() => onChange(Math.max(min, value - step))}
        >
          −
        </button>
        <div className="min-w-[3.5rem] text-center">
          <div className={cn('font-display font-bold tabular-nums', size === 'lg' ? 'text-3xl' : 'text-xl')}>
            {value}
          </div>
          {suffix && <div className="text-[10px] text-muted-foreground">{suffix}</div>}
        </div>
        <button
          type="button"
          aria-label={t('common.more')}
          className={cn(btn, dim)}
          onClick={() => onChange(Math.min(max, value + step))}
        >
          +
        </button>
      </div>
    </div>
  )
}

export function Slider({
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  className,
  'aria-label': ariaLabel,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  className?: string
  'aria-label'?: string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <input
      type="range"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={cn('h-1.5 w-full cursor-pointer appearance-none rounded-full outline-none', className)}
      style={{
        background: `linear-gradient(to right, hsl(var(--primary)) ${pct}%, hsl(var(--muted)) ${pct}%)`,
      }}
    />
  )
}

export function Select<T extends string | number>({
  value,
  onChange,
  options,
  className,
  size = 'md',
  'aria-label': ariaLabel,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  className?: string
  /** `sm` trades padding for label width, for selects that share a row. */
  size?: 'md' | 'sm'
  'aria-label'?: string
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => {
        const raw = e.target.value
        const match = options.find((o) => String(o.value) === raw)
        if (match) onChange(match.value)
      }}
      className={cn(
        'h-9 rounded-lg border border-border/40 bg-secondary/50 text-foreground outline-none focus:border-primary',
        size === 'sm' ? 'px-1.5 text-xs' : 'px-3 text-sm',
        className,
      )}
    >
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const { t } = useT()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-border/40 bg-card p-5 shadow-xl safe-bottom sm:rounded-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
