import type { Route } from '../lib/route'
import { Symbol } from './marks'

interface Props {
  view: Route['view']
  owner: string
  exporting: boolean
  onExport: () => void
  onEditStudio: () => void
}

export function Header({ view, owner, exporting, onExport, onEditStudio }: Props) {
  const tab = (href: string, label: string, active: boolean) => (
    <a
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-11 items-center border-b ${active ? 'border-tinta' : 'border-transparent text-pie hover:text-tinta'}`}
    >
      {label}
    </a>
  )
  return (
    <header className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-hairline py-3">
      <button
        onClick={onEditStudio}
        title="Editar datos del estudio"
        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left lg:flex-none"
      >
        <Symbol className="size-6 shrink-0" />
        <span className="link max-w-[28ch] truncate">{owner}</span>
      </button>
      <nav aria-label="Vistas" className="order-last flex w-full gap-6 lg:order-none lg:w-auto lg:flex-1">
        {tab('#matriz', 'Matriz', view !== 'plan')}
        {tab('#plan', 'Plan de Acción (Prioridades)', view === 'plan')}
      </nav>
      <button onClick={onExport} disabled={exporting} className="btn-solid min-h-11 shrink-0 px-5">
        {exporting ? (
          'Generando…'
        ) : (
          <>
            Exportar <span className="hidden sm:inline">Plan de Acción en </span>PDF
          </>
        )}
      </button>
    </header>
  )
}
