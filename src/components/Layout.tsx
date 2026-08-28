import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Activity, BarChart3, Circle, Gauge, Music, Settings } from 'lucide-react'
import { HEADER_ACTIONS_ID } from './HeaderActions'
import { useT, type TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const TABS: { to: string; key: TranslationKey; icon: typeof Circle }[] = [
  { to: '/', key: 'nav.circle', icon: Circle },
  { to: '/metronome', key: 'nav.metronome', icon: Gauge },
  { to: '/practice', key: 'nav.practice', icon: Music },
  { to: '/statistics', key: 'nav.stats', icon: BarChart3 },
  { to: '/settings', key: 'nav.settings', icon: Settings },
]

function Header() {
  const { pathname } = useLocation()
  const { t } = useT()
  const title = TABS.find((tab) => tab.to === pathname)?.key

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border/40 bg-card/80 backdrop-blur-lg safe-top">
      <div className="relative mx-auto flex h-14 max-w-lg items-center justify-between gap-2 px-4">
        {/* The mark stays put on every tab — it is the app's anchor, not a nav control. */}
        <div className="flex shrink-0 items-center gap-1.5">
          <Activity size={18} className="text-primary glow-text" />
          <span className="font-display text-[13px] font-bold tracking-tight">
            <span className="text-primary">Poly</span>
            <span className="text-foreground">rhythm</span>
          </span>
        </div>

        {/* Truly centred, and it truncates rather than colliding with the sides. */}
        <h1 className="pointer-events-none absolute left-1/2 max-w-[32%] -translate-x-1/2 truncate font-display text-base font-semibold tracking-tight">
          {title ? t(title) : ''}
        </h1>

        {/* Pages hand their own controls in here through HeaderActions. */}
        <div id={HEADER_ACTIONS_ID} className="flex shrink-0 items-center gap-1.5" />
      </div>
    </header>
  )
}

function BottomNav() {
  const { t } = useT()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/40 bg-card/90 backdrop-blur-lg safe-bottom">
      <div className="mx-auto flex max-w-lg items-stretch justify-around">
        {TABS.map(({ to, key, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-1 select-none flex-col items-center gap-1 px-2 py-2 transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
              )
            }
          >
            <Icon size={22} />
            <span className="text-[10px] font-medium">{t(key)}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export function Layout() {
  return (
    <div className="min-h-full">
      <Header />
      {/* Bottom padding clears both the tab bar and the floating controls. */}
      <main className="mx-auto min-h-full max-w-lg px-4 pb-44 pt-20">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
