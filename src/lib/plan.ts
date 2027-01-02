import { BLOCKS, type Block, type BlockId } from '../data/blocks'

export const SLOTS = 8
export const MAX_PRIORITIES = 3
export const ACTION_MAX = 120
export const VISION_MAX = 240

export const LEVELS = ['bajo', 'medio', 'alto'] as const
export type Level = (typeof LEVELS)[number]
export const LEVEL_LABEL: Record<Level, string> = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' }

export interface Action {
  text: string
  done: boolean
  impact: Level | null
  effort: Level | null
}

export interface Plan {
  vision: string
  blocks: Record<BlockId, Action[]>
  /** Claves «bloque:índice», en el orden en que se eligieron. */
  priorities: string[]
}

export interface ActionRef {
  key: string
  index: number
  block: Block
  action: Action
}

const emptyAction = (): Action => ({ text: '', done: false, impact: null, effort: null })
export const actionKey = (block: BlockId, index: number) => `${block}:${index}`
export const isDefined = (a: Action) => a.text.trim() !== ''

/** Filtro de Pareto: alto impacto con esfuerzo bajo o medio. */
export const isPareto = (a: Action) =>
  isDefined(a) && a.impact === 'alto' && (a.effort === 'bajo' || a.effort === 'medio')

export function allActions(plan: Plan): ActionRef[] {
  return BLOCKS.flatMap((block) =>
    plan.blocks[block.id].map((action, index) => ({
      key: actionKey(block.id, index),
      index,
      block,
      action,
    })),
  )
}

/** Primero el menor esfuerzo; las ya completadas, al final. */
export function paretoActions(plan: Plan): ActionRef[] {
  const rank = ({ action }: ActionRef) => (action.done ? 2 : 0) + (action.effort === 'bajo' ? 0 : 1)
  return allActions(plan)
    .filter((r) => isPareto(r.action))
    .sort((a, b) => rank(a) - rank(b))
}

export function priorityActions(plan: Plan): ActionRef[] {
  const byKey = new Map(allActions(plan).map((r) => [r.key, r]))
  return plan.priorities.flatMap((k) => byKey.get(k) ?? [])
}

export function progress(actions: Action[]) {
  return {
    defined: actions.filter(isDefined).length,
    done: actions.filter((a) => isDefined(a) && a.done).length,
  }
}

/** Una prioridad solo existe mientras su acción siga pasando el filtro. */
function prunePriorities(plan: Plan): Plan {
  const valid = new Set(paretoActions(plan).map((r) => r.key))
  const priorities = [...new Set(plan.priorities)].filter((k) => valid.has(k)).slice(0, MAX_PRIORITIES)
  return { ...plan, priorities }
}

export function updateAction(plan: Plan, block: BlockId, index: number, patch: Partial<Action>): Plan {
  const actions = plan.blocks[block].map((a, i) => {
    if (i !== index) return a
    const next = { ...a, ...patch }
    // Una celda vaciada vuelve a su estado inicial.
    return isDefined(next) ? next : { ...emptyAction(), text: next.text }
  })
  return prunePriorities({ ...plan, blocks: { ...plan.blocks, [block]: actions } })
}

export function togglePriority(plan: Plan, key: string): Plan {
  const priorities = plan.priorities.includes(key)
    ? plan.priorities.filter((k) => k !== key)
    : plan.priorities.length < MAX_PRIORITIES
      ? [...plan.priorities, key]
      : plan.priorities
  return prunePriorities({ ...plan, priorities })
}

/** Reconstruye un plan válido a partir de datos guardados, posiblemente dañados o antiguos. */
export function normalizePlan(raw: unknown): Plan {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>
  const level = (v: unknown) => (LEVELS.includes(v as Level) ? (v as Level) : null)
  const blocks = Object.fromEntries(
    BLOCKS.map(({ id }) => [
      id,
      Array.from({ length: SLOTS }, (_, i): Action => {
        const a = src.blocks?.[id]?.[i]
        if (typeof a?.text !== 'string' || !a.text.trim()) return emptyAction()
        return {
          text: a.text.slice(0, ACTION_MAX),
          done: a.done === true,
          impact: level(a.impact),
          effort: level(a.effort),
        }
      }),
    ]),
  ) as Record<BlockId, Action[]>
  return prunePriorities({
    vision: typeof src.vision === 'string' ? src.vision.slice(0, VISION_MAX) : '',
    blocks,
    priorities: Array.isArray(src.priorities) ? src.priorities : [],
  })
}
