export interface Lead {
  /** Identificador único: úsalo para descartar duplicados si un envío se reintenta. */
  id: string
  name: string
  email: string
  studio: string
  createdAt: string
}

export interface StoredLead extends Lead {
  delivered: boolean
  attempts: number
}

/**
 * Punto de conexión con email marketing.
 * Recibe cada registro y devuelve true si se entregó, o false si no hay destino
 * configurado (el registro queda pendiente). Si lanza un error, se reintenta.
 */
export type LeadHandler = (lead: Lead) => Promise<boolean>

export const MAX_ATTEMPTS = 5

export function createWebhookHandler(url: string | undefined, format: 'form' | 'json' = 'form'): LeadHandler {
  return async (lead) => {
    if (!url) return false
    const payload: Record<string, string> = {
      lead_id: lead.id,
      name: lead.name,
      email: lead.email,
      studio: lead.studio,
      created_at: lead.createdAt,
      source: 'mandalart-2027',
    }
    const res = await fetch(url, {
      method: 'POST',
      keepalive: true,
      headers:
        format === 'json'
          ? { Accept: 'application/json', 'Content-Type': 'application/json' }
          : { Accept: 'application/json' },
      // URLSearchParams se envía como formulario y evita el preflight CORS.
      body: format === 'json' ? JSON.stringify(payload) : new URLSearchParams(payload),
    })
    if (!res.ok) throw new Error(`El webhook respondió ${res.status}`)
    return true
  }
}

const inFlight = new Set<string>()

/** Intenta entregar un registro pendiente. Nunca lanza: el acceso no depende del webhook. */
export async function deliverLead(lead: StoredLead, handler: LeadHandler): Promise<StoredLead> {
  if (lead.delivered || lead.attempts >= MAX_ATTEMPTS || inFlight.has(lead.id)) return lead
  inFlight.add(lead.id)
  try {
    return { ...lead, delivered: await handler(lead) }
  } catch (error) {
    console.warn('No se pudo entregar el registro; se reintentará.', error)
    return { ...lead, attempts: lead.attempts + 1 }
  } finally {
    inFlight.delete(lead.id)
  }
}

export const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
