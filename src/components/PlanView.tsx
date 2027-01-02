import { BLOCKS } from '../data/blocks'
import {
  allActions, isDefined, MAX_PRIORITIES, paretoActions, priorityActions, togglePriority, updateAction,
  type Plan,
} from '../lib/plan'
import { blockHref } from '../lib/route'

interface Props {
  plan: Plan
  update: (fn: (plan: Plan) => Plan) => void
}

export function PlanView({ plan, update }: Props) {
  const candidates = paretoActions(plan)
  const priorities = priorityActions(plan)
  const full = priorities.length === MAX_PRIORITIES
  const defined = allActions(plan).filter((r) => isDefined(r.action))
  const unrated = defined.filter(({ action }) => !action.impact || !action.effort)
  const unratedBlocks = BLOCKS.map((block) => ({
    block,
    count: unrated.filter((r) => r.block === block).length,
  })).filter((b) => b.count > 0)

  return (
    <>
      <h1 tabIndex={-1} className="text-3xl leading-tight lg:text-4xl">
        Plan de Acción
      </h1>
      <p className="mt-3 max-w-[62ch] leading-normal text-cuerpo">
        Aquí solo llegan las acciones de alto impacto con esfuerzo bajo o medio. Elige 3 para arrancar el trimestre.
      </p>

      <section aria-labelledby="prioridades" className="mt-10">
        <div className="flex items-baseline justify-between gap-6 border-b-[3px] border-ocre pb-3">
          <h2 id="prioridades" className="text-2xl">
            Tus 3 prioridades absolutas
          </h2>
          <p className="shrink-0 text-pie" aria-live="polite">
            {priorities.length} de 3
          </p>
        </div>
        <ol className="grid md:grid-cols-3">
          {Array.from({ length: MAX_PRIORITIES }, (_, i) => {
            const item = priorities[i]
            return (
              <li
                key={item?.key ?? i}
                className="flex flex-col border-b border-trazo py-5 md:min-h-60 md:border-r md:px-5 md:first:border-l"
              >
                <span className={`text-4xl ${item ? '' : 'text-trazo'}`}>{i + 1}</span>
                {item ? (
                  <>
                    <p className={`mt-4 text-xl leading-snug break-words ${item.action.done ? 'text-pie line-through' : ''}`}>
                      {item.action.text}
                    </p>
                    <p className="mt-2 text-sm text-pie">{item.block.name}</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-4 text-sm">
                      <label className="flex min-h-11 items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.action.done}
                          onChange={(e) => {
                            const done = e.target.checked
                            update((p) => updateAction(p, item.block.id, item.index, { done }))
                          }}
                          className="size-4 accent-tinta"
                        />
                        Completada
                      </label>
                      <button className="link min-h-11" onClick={() => update((p) => togglePriority(p, item.key))}>
                        Quitar
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="mt-4 text-pie">Por elegir</p>
                )}
              </li>
            )
          })}
        </ol>
      </section>

      <section aria-labelledby="candidatas" className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="candidatas" className="text-2xl">
            Alto impacto, esfuerzo bajo o medio
          </h2>
          <p className="text-pie">
            {candidates.length} de {defined.length} acciones pasan el filtro
          </p>
        </div>
        {full && <p className="mt-2 text-pie">Ya elegiste 3. Quita una para cambiarla por otra.</p>}

        {candidates.length ? (
          <ul className="mt-5 border-t border-trazo">
            {candidates.map(({ key, action, block }) => {
              const chosen = plan.priorities.includes(key)
              return (
                <li
                  key={key}
                  className="grid items-center gap-x-6 gap-y-2 border-b border-hairline py-4 md:grid-cols-12"
                >
                  <p className={`text-lg leading-snug break-words md:col-span-5 ${action.done ? 'text-pie line-through' : ''}`}>
                    {action.text}
                  </p>
                  <a href={blockHref(block.id)} className="link justify-self-start text-sm text-cuerpo md:col-span-3">
                    {block.name}
                  </a>
                  <p className="text-sm text-pie md:col-span-2">Esfuerzo {action.effort}</p>
                  <button
                    aria-pressed={chosen}
                    aria-label={`Prioridad: ${action.text}`}
                    disabled={full && !chosen}
                    onClick={() => update((p) => togglePriority(p, key))}
                    className={`min-h-11 px-4 text-sm md:col-span-2 ${chosen ? 'btn-solid' : 'btn-line'}`}
                  >
                    {chosen ? 'Es prioridad' : 'Hacer prioridad'}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-5 max-w-[60ch] border-t border-trazo pt-5 leading-normal text-cuerpo">
            {defined.length
              ? 'Ninguna acción pasa el filtro todavía. Califica su impacto y esfuerzo dentro de cada bloque.'
              : 'Todavía no hay acciones. Abre un bloque, escribe la primera y califica su impacto y esfuerzo.'}{' '}
            {!unrated.length && (
              <a href="#matriz" className="link">
                Ir a la matriz
              </a>
            )}
          </p>
        )}
      </section>

      {unratedBlocks.length > 0 && (
        <section aria-labelledby="pendientes" className="mt-14">
          <h2 id="pendientes" className="text-2xl">
            Acciones sin calificar
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-1">
            {unratedBlocks.map(({ block, count }) => (
              <li key={block.id}>
                <a href={blockHref(block.id)} className="flex min-h-11 items-center gap-2">
                  <span className="link">{block.name}</span>
                  <span className="text-pie">{count}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
