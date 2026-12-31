import type { StoredLead } from './leads'
import { normalizePlan, type Plan } from './plan'

export const PLAN_KEY = 'veladura.mandalart2027.plan'
export const LEAD_KEY = 'veladura.mandalart2027.lead'

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

/** Devuelve false si el navegador no permite guardar (modo privado, cuota llena). */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const loadPlan = (): Plan => normalizePlan(read(PLAN_KEY))
export const savePlan = (plan: Plan) => write(PLAN_KEY, plan)

export function loadLead(): StoredLead | null {
  const l = read(LEAD_KEY) as Partial<StoredLead> | null
  if (typeof l?.name !== 'string' || typeof l.email !== 'string') return null
  return {
    id: String(l.id ?? ''),
    name: l.name,
    email: l.email,
    studio: typeof l.studio === 'string' ? l.studio : '',
    createdAt: String(l.createdAt ?? ''),
    delivered: l.delivered === true,
    attempts: Number(l.attempts) || 0,
  }
}
export const saveLead = (lead: StoredLead) => write(LEAD_KEY, lead)

export function clearAll() {
  try {
    localStorage.removeItem(PLAN_KEY)
    localStorage.removeItem(LEAD_KEY)
  } catch {
    // Sin acceso a localStorage no hay nada que borrar.
  }
}
