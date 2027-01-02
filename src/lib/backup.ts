import { BLOCKS } from '../data/blocks'
import { isValidEmail, parseLead, type StoredLead } from './leads'
import { ACTION_MAX, LEVELS, normalizePlan, SLOTS, VISION_MAX, type Plan } from './plan'

const APP = 'veladura-mandalart-2027'
const VERSION = 1
const MAX_BYTES = 1_000_000

export interface Backup {
  exportedAt: string
  plan: Plan
  lead: StoredLead
}

/** Error con un mensaje que se puede mostrar tal cual a la persona. */
export class BackupError extends Error {}

export function createBackup(plan: Plan, lead: StoredLead, now = new Date()): string {
  return JSON.stringify({ app: APP, version: VERSION, exportedAt: now.toISOString(), plan, lead }, null, 2)
}

export function backupFileName(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `mandalart-2027-respaldo-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const isText = (v: unknown, max: number) => typeof v === 'string' && v.length <= max
const isLevel = (v: unknown) => v === null || LEVELS.includes(v as never)

/** A diferencia de normalizePlan, aquí no se repara nada: un archivo alterado se rechaza entero. */
function isPlan(v: unknown): boolean {
  if (!isObject(v) || !isText(v.vision, VISION_MAX) || !isObject(v.blocks) || !Array.isArray(v.priorities)) return false
  const blocks = v.blocks
  return BLOCKS.every(({ id }) => {
    const actions = blocks[id]
    return (
      Array.isArray(actions) &&
      actions.length === SLOTS &&
      actions.every(
        (a) =>
          isObject(a) &&
          isText(a.text, ACTION_MAX) &&
          typeof a.done === 'boolean' &&
          isLevel(a.impact) &&
          isLevel(a.effort),
      )
    )
  })
}

export function parseBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new BackupError('Este archivo no se puede leer. Elige el respaldo .json que descargaste de esta herramienta.')
  }
  if (!isObject(raw) || raw.app !== APP) {
    throw new BackupError('Este archivo no es un respaldo de esta herramienta.')
  }
  if (raw.version !== VERSION) {
    throw new BackupError('Este respaldo se creó con otra versión de la herramienta y no se puede restaurar aquí.')
  }
  const lead = parseLead(raw.lead)
  if (!isPlan(raw.plan) || !lead || !lead.id || !lead.name.trim() || !isValidEmail(lead.email)) {
    throw new BackupError('El respaldo está incompleto o fue modificado, así que no se puede restaurar.')
  }
  const exportedAt = typeof raw.exportedAt === 'string' && !isNaN(Date.parse(raw.exportedAt)) ? raw.exportedAt : ''
  return { exportedAt, plan: normalizePlan(raw.plan), lead }
}

export async function readBackup(file: File): Promise<Backup> {
  if (file.size > MAX_BYTES) throw new BackupError('Este archivo es demasiado grande para ser un respaldo.')
  return parseBackup(await file.text())
}
