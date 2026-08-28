import { PlayButton } from './PlayButton'

/**
 * Start/stop stays reachable no matter how far the page is scrolled — on a
 * music stand you reach for it without looking, so it must never move.
 */
export function FloatingPlay({ isPlaying, onToggle }: { isPlaying: boolean; onToggle: () => void }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 mx-auto flex max-w-lg justify-end px-4"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 5rem)' }}
    >
      <div className="pointer-events-auto rounded-full shadow-xl shadow-black/25">
        <PlayButton isPlaying={isPlaying} onToggle={onToggle} />
      </div>
    </div>
  )
}
