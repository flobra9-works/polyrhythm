import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export const HEADER_ACTIONS_ID = 'header-actions'

/**
 * Lets a page put its own controls into the shared header. The alternative —
 * teaching the layout about every page's state — would couple them for no gain.
 */
export function HeaderActions({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null)

  // The header is already mounted by the time a page renders, but the node is
  // only reachable after the first commit.
  useEffect(() => setHost(document.getElementById(HEADER_ACTIONS_ID)), [])

  return host ? createPortal(children, host) : null
}
