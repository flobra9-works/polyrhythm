import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, BarChart3, ChevronLeft, Circle, Gauge, Music, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

const TITLES: Record<string, string> = {
  '/': 'Polyrhythm',
  '/metronome': 'Metronome',
  '/practice': 'Practice',
  '/statistics': 'Statistik',
  '/settings': 'Einstellungen',
}

const TABS = [
  { to: '/', label: 'Circle', icon: Circle },
  { to: '/metronome', label: 'Metronome', icon: Gauge },
  { to: '/practice', label: 'Practice', icon: Music },
  { to: '/statistics', label: 'Stats', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Header() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isHome = pathname === '/'

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border/40 bg-card/80 backdrop-blur-lg safe-top">
      <div className="relative mx-auto flex h-14 max-w-lg items-center justify-between px-4">
        <div className="flex w-24 items-center gap-2">
          {isHome ? (
            <div className="flex items-center gap-1.5 text-primary">
              <Activity size={20} className="glow-text" />
              <span className="font-display text-sm font-bold tracking-tight">Poly</span>
            </div>
          ) : (
            <button
              type="button"
              aria-label="Zurück"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
              className="-ml-1 flex items-center gap-0.5 py-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronLeft size={22} />
              <span className="text-sm font-medium">Zurück</span>
            </button>
          )}
        </div>
        <h1 className="absolute left-1/2 -translate-x-1/2 font-display text-base font-semibold tracking-tight">
          {TITLES[pathname] ?? 'Polyrhythm'}
        </h1>
        <div className="w-24" />
      </div>
    </header>
  )
}

function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/40 bg-card/90 backdrop-blur-lg safe-bottom">
      <div className="mx-auto flex max-w-lg items-stretch justify-around">
        {TABS.map(({ to, label, icon: Icon }) => (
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
            <span className="text-[10px] font-medium">{label}</span>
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
      <main className="mx-auto min-h-full max-w-lg px-4 pb-28 pt-20">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
