import { useSyncExternalStore } from 'react'
import { BLOCKS, type Block } from '../data/blocks'

export type Route = { view: 'matriz' } | { view: 'plan' } | { view: 'bloque'; block: Block }

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export const blockHref = (id: string) => `#bloque-${id}`

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  if (hash === '#plan') return { view: 'plan' }
  const block = BLOCKS.find((b) => blockHref(b.id) === hash)
  return block ? { view: 'bloque', block } : { view: 'matriz' }
}
