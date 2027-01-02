import { useEffect, useRef, useState } from 'react'
import { BLOCKS, type Block } from '../data/blocks'
import {
  ACTION_MAX, actionKey, isDefined, LEVEL_LABEL, LEVELS, progress, updateAction,
  type Action, type Level, type Plan,
} from '../lib/plan'
import { blockHref } from '../lib/route'

interface Props {
  block: Block
  plan: Plan
  update: (fn: (plan: Plan) => Plan) => void
}

export function BlockView({ block, plan, update }: Props) {
  const actions = plan.blocks[block.id]
  const { done, defined } = progress(actions)
  const [helpOpen, setHelpOpen] = useState(() => defined === 0 || window.innerWidth >= 1280)
  const [focusSlot, setFocusSlot] = useState<number | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const position = BLOCKS.indexOf(block)
  const previous = BLOCKS[(position + 7) % 8]
  const next = BLOCKS[(position + 1) % 8]

  useEffect(() => {
    if (focusSlot === null) return
    grid.current?.querySelector<HTMLTextAreaElement>(`#accion-${focusSlot}`)?.focus()
    setFocusSlot(null)
  }, [focusSlot])

  const patch = (i: number, p: Partial<Action>) => update((plan) => updateAction(plan, block.id, i, p))

  const applyExample = (text: string) => {
    const slot = actions.findIndex((a) => !isDefined(a))
    if (slot < 0) return
    patch(slot, { text })
    setFocusSlot(slot)
  }

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <a href="#matriz" className="link flex min-h-11 items-center">
          Volver a la matriz
        </a>
        <button
          onClick={() => setHelpOpen(!helpOpen)}
          aria-expanded={helpOpen}
          aria-controls="ayuda"
          className="btn-line min-h-11 px-5"
        >
          {helpOpen ? 'Ocultar ayuda' : 'Ver ayuda y ejemplos'}
        </button>
      </div>

      <div className={helpOpen ? 'grid items-start gap-8 xl:grid-cols-[1fr_18rem]' : ''}>
        {helpOpen && (
          <aside id="ayuda" aria-label="Ayuda del bloque" className="xl:sticky xl:top-8 xl:order-last">
            <p className="max-w-[60ch] leading-normal text-cuerpo">{block.focus}</p>
            <h2 className="mt-6 text-lg">Ejemplos para empezar</h2>
            <ul className="mt-2 grid gap-x-8 md:grid-cols-3 xl:grid-cols-1">
              {block.examples.map((example) => {
                const used = actions.some((a) => a.text.trim() === example)
                return (
                  <li key={example} className="flex flex-col items-start justify-between gap-1 border-t border-hairline py-3">
                    <p className="leading-snug">{example}</p>
                    <button
                      onClick={() => applyExample(example)}
                      disabled={used || defined === 8}
                      aria-label={used ? undefined : `Usar como base: ${example}`}
                      className="link min-h-11 text-sm disabled:text-pie disabled:no-underline"
                    >
                      {used ? 'Ya está en tu bloque' : defined === 8 ? 'Bloque completo' : 'Usar como base'}
                    </button>
                  </li>
                )
              })}
            </ul>
          </aside>
        )}

        <div ref={grid} className="grid border-t border-l border-trazo md:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col justify-between gap-6 border-r border-b border-trazo p-5 md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-2">
            <h1 tabIndex={-1} className="text-2xl leading-tight xl:text-3xl">
              {block.name}
            </h1>
            <div>
              <p className="text-pie">
                <span className="text-tinta">{done}/8</span> completadas
              </p>
              <div className="mt-3 h-[3px] bg-hairline">
                <div className="h-full bg-ocre transition-[width]" style={{ width: `${(done / 8) * 100}%` }} />
              </div>
            </div>
          </div>
          {actions.map((action, i) => (
            <ActionCell
              key={i}
              index={i}
              action={action}
              placeholder={block.examples[i] ? `Ej.: ${block.examples[i]}` : 'Otra acción concreta'}
              priority={plan.priorities.includes(actionKey(block.id, i))}
              onChange={(p) => patch(i, p)}
            />
          ))}
        </div>
      </div>

      <nav aria-label="Otros bloques" className="mt-8 flex justify-between gap-8">
        <a href={blockHref(previous.id)} className="py-2">
          <span className="block text-sm text-pie">Anterior</span>
          <span className="link">{previous.name}</span>
        </a>
        <a href={blockHref(next.id)} className="py-2 text-right">
          <span className="block text-sm text-pie">Siguiente</span>
          <span className="link">{next.name}</span>
        </a>
      </nav>
    </>
  )
}

interface CellProps {
  index: number
  action: Action
  placeholder: string
  priority: boolean
  onChange: (patch: Partial<Action>) => void
}

function ActionCell({ index, action, placeholder, priority, onChange }: CellProps) {
  const n = index + 1
  const defined = isDefined(action)
  return (
    <div
      role="group"
      aria-label={`Acción ${n}`}
      className="flex min-w-0 flex-col border-r border-b border-trazo p-4 focus-within:bg-white/40"
    >
      <div className="flex min-h-8 items-center justify-between text-sm text-pie">
        <span>
          {n}
          {priority && <span className="ml-3 border-b-2 border-ocre text-tinta">Prioridad</span>}
        </span>
        {defined && (
          <label className="flex min-h-8 items-center gap-2 text-tinta">
            <input
              type="checkbox"
              checked={action.done}
              onChange={(e) => onChange({ done: e.target.checked })}
              className="size-4 accent-tinta"
            />
            Completada
          </label>
        )}
      </div>
      <textarea
        id={`accion-${index}`}
        aria-label={`Texto de la acción ${n}`}
        rows={4}
        maxLength={ACTION_MAX}
        value={action.text}
        placeholder={placeholder}
        onChange={(e) => onChange({ text: e.target.value.replace(/\s*\n\s*/g, ' ') })}
        className={`mt-1 field-sizing-content min-h-12 w-full bg-transparent md:min-h-22 leading-snug outline-none ${action.done ? 'text-pie line-through' : ''}`}
      />
      <div className="mt-3 grid gap-2">
        <Rating label="Impacto" value={action.impact} disabled={!defined} onChange={(impact) => onChange({ impact })} />
        <Rating label="Esfuerzo" value={action.effort} disabled={!defined} onChange={(effort) => onChange({ effort })} />
      </div>
    </div>
  )
}

interface RatingProps {
  label: string
  value: Level | null
  disabled: boolean
  onChange: (value: Level | null) => void
}

function Rating({ label, value, disabled, onChange }: RatingProps) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3 text-sm">
      <span className="w-14 shrink-0 text-pie">{label}</span>
      <div className="grid flex-1 grid-cols-3 border border-hairline">
        {LEVELS.map((level) => {
          const active = value === level
          return (
            <button
              key={level}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(active ? null : level)}
              className={`min-h-10 border-hairline not-first:border-l lg:min-h-8 ${
                active ? 'bg-tinta text-papel' : disabled ? 'text-pie/70' : 'hover:bg-hairline'
              }`}
            >
              {LEVEL_LABEL[level]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
