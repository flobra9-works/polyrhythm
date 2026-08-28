import { Pause, Play } from 'lucide-react'
import { cn } from '@/lib/utils'
import { unlockAudio } from '@/lib/audio'
import { haptic } from '@/lib/device'

interface Props {
  isPlaying: boolean
  onToggle: () => void
  size?: 'md' | 'lg'
}

export function PlayButton({ isPlaying, onToggle, size = 'lg' }: Props) {
  const handle = async () => {
    // Browsers only let us start audio from inside a user gesture.
    await unlockAudio()
    haptic(isPlaying ? 10 : [12, 40, 12])
    onToggle()
  }

  const dim = size === 'lg' ? 'h-16 w-16' : 'h-12 w-12'
  const icon = size === 'lg' ? 28 : 20

  return (
    <button
      type="button"
      onClick={handle}
      aria-label={isPlaying ? 'Stopp' : 'Start'}
      className={cn(
        'flex items-center justify-center rounded-full bg-primary text-primary-foreground transition-all active:scale-95',
        dim,
        isPlaying ? 'glow-turquoise' : 'hover:glow-turquoise',
      )}
    >
      {isPlaying ? <Pause size={icon} fill="currentColor" /> : <Play size={icon} fill="currentColor" className="ml-1" />}
    </button>
  )
}
