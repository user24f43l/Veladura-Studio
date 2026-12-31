import { BLOCKS } from '../data/blocks'
import { allActions, isDefined, progress, VISION_MAX, type Plan } from '../lib/plan'
import { blockHref } from '../lib/route'
import { Glyph } from './marks'

interface Props {
  plan: Plan
  owner: string
  update: (fn: (plan: Plan) => Plan) => void
}

export function Dashboard({ plan, owner, update }: Props) {
  const total = progress(allActions(plan).map((r) => r.action))
  const vision = (id: string, className: string) => (
    <textarea
      id={id}
      value={plan.vision}
      maxLength={VISION_MAX}
      onChange={(e) => update((p) => ({ ...p, vision: e.target.value }))}
      placeholder="Ej.: Ser el estudio de referencia en vivienda de bajo impacto en nuestra región, con 12 obras construidas y un equipo estable."
      className={`w-full bg-transparent outline-none ${className}`}
    />
  )

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h1 tabIndex={-1} className="max-w-full text-3xl leading-tight break-words lg:text-4xl">
          Matriz 2027 de {owner}
        </h1>
        <p className="text-pie">
          {total.defined} de 64 acciones definidas, {total.done} completadas
        </p>
      </div>

      {/* En móvil la visión se edita sobre la matriz, donde cabe completa. */}
      <div className="mb-6 border border-trazo p-4 focus-within:border-tinta md:hidden">
        <label htmlFor="vision-movil" className="text-sm text-pie">
          Visión 2027 del Estudio
        </label>
        {vision('vision-movil', 'mt-2 h-36 text-lg leading-snug')}
      </div>

      <div className="grid grid-cols-3 border-t border-l border-trazo">
        {BLOCKS.map((block, i) => {
          const actions = plan.blocks[block.id]
          const { done, defined } = progress(actions)
          return [
            i === 4 && (
              <div
                key="vision"
                className="flex min-h-36 flex-col border-r border-b border-trazo p-3 focus-within:bg-white/40 md:min-h-56 md:p-5"
              >
                <label
                  htmlFor="vision-movil"
                  className="text-[0.8125rem] leading-tight md:hidden"
                >
                  Visión 2027 del Estudio
                  <span className="mt-1 line-clamp-4 break-words text-pie">{plan.vision || 'Escríbela arriba'}</span>
                </label>
                <label htmlFor="vision" className="hidden text-sm text-pie md:block">
                  Visión 2027 del Estudio
                </label>
                {vision('vision', 'mt-2 hidden flex-1 text-lg leading-snug md:block xl:text-xl')}
                <span className="mt-auto block h-[3px] bg-ocre md:mt-3" />
              </div>
            ),
            <a
              key={block.id}
              href={blockHref(block.id)}
              className="group flex min-h-36 min-w-0 flex-col justify-between border-r border-b border-trazo p-3 hover:bg-white/40 md:min-h-56 md:p-5"
            >
              <h2 className="text-[0.8125rem] leading-tight hyphens-auto break-words md:text-xl xl:text-2xl">
                {block.name}
              </h2>
              <span className="mt-3 flex flex-col-reverse items-start justify-between gap-2 md:flex-row md:items-end">
                <span className="text-xs leading-snug text-pie md:text-base">
                  <span className="text-tinta">{done}/8</span> <span className="hidden sm:inline">completadas</span>
                  <span className="sr-only sm:hidden">completadas</span>
                  <span className="hidden md:block">
                    {defined === 0 ? 'Sin acciones' : `${defined} ${defined === 1 ? 'definida' : 'definidas'}`}
                  </span>
                </span>
                <Glyph actions={actions} className="size-8 md:size-16" />
              </span>
            </a>,
          ]
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-pie" aria-hidden="true">
        {[
          ['Vacía', 'border border-trazo'],
          ['Definida', 'bg-definida'],
          ['Completada', 'bg-tinta'],
        ].map(([label, style]) => (
          <span key={label} className="flex items-center gap-2">
            <span className={`size-3 ${style}`} />
            {label}
          </span>
        ))}
      </div>
      {!allActions(plan).some((r) => isDefined(r.action)) && (
        <p className="mt-8 max-w-[60ch] leading-normal text-cuerpo">
          Empieza por la visión y abre después el bloque que más te preocupa. Cada uno trae ejemplos que puedes usar como
          base.
        </p>
      )}
    </>
  )
}
