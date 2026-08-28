import { BpmDial } from './BpmDial'

/** Mirrors the floating play button on the other side of the screen. */
export function FloatingDial({ bpm, onChange }: { bpm: number; onChange: (bpm: number) => void }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 mx-auto flex max-w-lg justify-start px-4"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 5rem)' }}
    >
      <div className="pointer-events-auto rounded-full bg-card shadow-xl shadow-black/25">
        <BpmDial bpm={bpm} onChange={onChange} variant="compact" />
      </div>
    </div>
  )
}
