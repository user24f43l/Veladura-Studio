import { useSyncExternalStore } from 'react'
import { BLOCKS, type Block } from '../data/blocks'

export type Route = { view: 'matriz' } | { view: 'plan' } | { view: 'bloque'; block: Block }

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export const blockHref = (id: string) => `#/bloque/${id}`

export function useRoute(): Route {
  const [, view, id] = useSyncExternalStore(subscribe, () => window.location.hash).split('/')
  if (view === 'plan') return { view }
  const block = view === 'bloque' && BLOCKS.find((b) => b.id === id)
  return block ? { view: 'bloque', block } : { view: 'matriz' }
}
