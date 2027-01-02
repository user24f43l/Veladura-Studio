import { parseLead, type StoredLead } from './leads'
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

export const loadLead = (): StoredLead | null => parseLead(read(LEAD_KEY))
export const saveLead = (lead: StoredLead) => write(LEAD_KEY, lead)

export function clearAll() {
  try {
    localStorage.removeItem(PLAN_KEY)
    localStorage.removeItem(LEAD_KEY)
  } catch {
    // Sin acceso a localStorage no hay nada que borrar.
  }
}
