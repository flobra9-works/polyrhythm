import { useMemo, useState } from 'react'
import { Bookmark, Trash2 } from 'lucide-react'
import { useCollection } from '@/lib/storage'
import { useT } from '@/lib/i18n'
import { Dialog } from './ui'
import type { Preset, PresetMode } from '@/types'

interface Props<T> {
  mode: PresetMode
  currentData: T
  onLoad: (data: T) => void
}

export function PresetDialog<T>({ mode, currentData, onLoad }: Props<T>) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const { items, add, remove } = useCollection<Preset>('presets')

  const presets = useMemo(() => items.filter((p) => p.mode === mode), [items, mode])

  const save = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    add({ name: trimmed, mode, createdAt: new Date().toISOString(), data: currentData })
    setName('')
  }

  return (
    <>
      {/* Icon only: it lives in the header, where every pixel is contested. */}
      <button
        type="button"
        aria-label={t('presets.title')}
        title={t('presets.title')}
        onClick={() => setOpen(true)}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/40 bg-secondary/50 text-muted-foreground transition-colors hover:text-foreground"
      >
        <Bookmark size={15} />
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} title={t('presets.manage')}>
        <div className="mb-4 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            placeholder={t('presets.name')}
            className="h-9 flex-1 rounded-lg border border-border/40 bg-secondary/40 px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
          />
          <button
            type="button"
            onClick={save}
            disabled={!name.trim()}
            className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity disabled:opacity-40"
          >
            {t('common.save')}
          </button>
        </div>

        {presets.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t('presets.empty')}</p>
        ) : (
          <ul className="space-y-2">
            {presets.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-2 rounded-xl border border-border/40 bg-secondary/30 p-2 pl-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    onLoad(p.data as T)
                    setOpen(false)
                  }}
                  className="flex-1 text-left text-sm font-medium"
                >
                  {p.name}
                </button>
                <button
                  type="button"
                  aria-label={t('common.delete', { name: p.name })}
                  onClick={() => remove(p.id)}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </>
  )
}
