import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BLOCKS } from '../data/blocks'
import { BackupError, backupFileName, createBackup, parseBackup, readBackup } from './backup'
import { createWebhookHandler, deliverLead, isValidEmail, MAX_ATTEMPTS, parseLead, type StoredLead } from './leads'
import { buildPlanPdf, pdfFileName, toPdfText } from './pdf'
import { ACTION_MAX, normalizePlan, paretoActions, progress, togglePriority, updateAction, type Plan } from './plan'
import { loadPlan, PLAN_KEY, savePlan } from './storage'

const empty = () => normalizePlan(null)
const star = (plan: Plan, i: number, effort: 'bajo' | 'medio' | 'alto' = 'bajo') =>
  updateAction(plan, 'finanzas', i, { text: `Acción ${i}`, impact: 'alto', effort })

describe('plan', () => {
  it('crea 8 bloques de 8 celdas', () => {
    expect(Object.values(empty().blocks).map((b) => b.length)).toEqual(Array(8).fill(8))
  })

  it('filtra alto impacto con esfuerzo bajo o medio, primero el menor esfuerzo', () => {
    let p = star(star(star(empty(), 0, 'alto'), 1, 'medio'), 2, 'bajo')
    p = updateAction(p, 'finanzas', 3, { text: 'x', impact: 'medio', effort: 'bajo' })
    expect(paretoActions(p).map((r) => r.key)).toEqual(['finanzas:2', 'finanzas:1'])
  })

  it('limita a 3 prioridades y retira las que dejan de pasar el filtro', () => {
    let p = [0, 1, 2, 3].reduce((acc, i) => star(acc, i), empty())
    for (const i of [0, 1, 2, 3]) p = togglePriority(p, `finanzas:${i}`)
    expect(p.priorities).toEqual(['finanzas:0', 'finanzas:1', 'finanzas:2'])
    p = updateAction(p, 'finanzas', 1, { impact: 'bajo' })
    expect(p.priorities).toEqual(['finanzas:0', 'finanzas:2'])
  })

  it('reinicia una celda al vaciarla', () => {
    const p = updateAction(updateAction(star(empty(), 0), 'finanzas', 0, { done: true }), 'finanzas', 0, { text: '' })
    expect(p.blocks.finanzas[0]).toEqual({ text: '', done: false, impact: null, effort: null })
    expect(progress(p.blocks.finanzas).done).toBe(0)
  })
})

describe('storage', () => {
  beforeEach(() => localStorage.clear())
  it('recupera lo guardado', () => {
    const p = togglePriority(star(empty(), 0), 'finanzas:0')
    savePlan(p)
    expect(loadPlan()).toEqual(p)
  })
  it('tolera datos dañados', () => {
    localStorage.setItem(PLAN_KEY, '{roto')
    expect(loadPlan()).toEqual(empty())
    localStorage.setItem(PLAN_KEY, JSON.stringify({ blocks: { finanzas: [{ text: 5 }, null] }, priorities: ['zzz:1', 4] }))
    expect(loadPlan()).toEqual(empty())
  })
})

describe('leads', () => {
  const lead: StoredLead = { id: '1', name: 'Ana', email: 'ana@a.mx', studio: '', newsletterOptIn: false, createdAt: '', delivered: false, attempts: 0 }
  it('queda pendiente sin destino configurado', async () => {
    expect(await deliverLead(lead, createWebhookHandler(undefined))).toEqual(lead)
  })
  it('cuenta los fallos y se detiene en el máximo', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const handler = vi.fn().mockRejectedValue(new Error('red'))
    expect((await deliverLead(lead, handler)).attempts).toBe(1)
    await deliverLead({ ...lead, attempts: MAX_ATTEMPTS }, handler)
    expect(handler).toHaveBeenCalledTimes(1)
  })
  it('envía newsletter_opt_in en los dos formatos', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    await createWebhookHandler('https://hook.test')(lead)
    await createWebhookHandler('https://hook.test')({ ...lead, newsletterOptIn: true })
    await createWebhookHandler('https://hook.test', 'json')({ ...lead, newsletterOptIn: true })
    const bodies = fetchMock.mock.calls.map(([, init]) => init.body)
    expect(bodies[0].get('newsletter_opt_in')).toBe('false')
    expect(bodies[1].get('newsletter_opt_in')).toBe('true')
    expect(JSON.parse(bodies[2]).newsletter_opt_in).toBe(true)
    vi.unstubAllGlobals()
  })
  it('trata los registros anteriores a la casilla como no suscritos', () => {
    expect(parseLead({ name: 'Ana', email: 'ana@a.mx' })?.newsletterOptIn).toBe(false)
  })
  it('valida correos', () => {
    expect(['a@b.mx', 'a.b+c@d.com.mx'].every(isValidEmail)).toBe(true)
    expect(['', 'a@b', 'a b@c.mx'].some(isValidEmail)).toBe(false)
  })
})

describe('pdf', () => {
  it('conserva acentos y descarta lo que la fuente no cubre', () => {
    expect(toPdfText('Visión “m²” ñ 🚀 ő')).toBe('Visión “m²” ñ  o')
    expect(pdfFileName('Taller Ñandú & Co.')).toBe('plan-2027-taller-nandu-co.pdf')
  })
  it('genera el documento vacío y con las 64 acciones al máximo de texto', async () => {
    expect((await buildPlanPdf(empty(), 'Ana')).getNumberOfPages()).toBeGreaterThanOrEqual(3)
    let p = empty()
    for (const b of BLOCKS)
      for (let i = 0; i < 8; i++) p = updateAction(p, b.id, i, { text: 'palabra '.repeat(20).slice(0, ACTION_MAX) })
    expect((await buildPlanPdf(p, 'Ana')).getNumberOfPages()).toBeLessThanOrEqual(8)
  })
})

describe('respaldo', () => {
  const lead: StoredLead = {
    id: 'abc', name: 'Ana', email: 'ana@a.mx', studio: 'Taller', newsletterOptIn: true,
    createdAt: '2027-01-02T00:00:00.000Z', delivered: true, attempts: 1,
  }
  const plan = togglePriority({ ...star(empty(), 0), vision: 'Visión ñ' }, 'finanzas:0')
  const altered = (change: (raw: any) => void) => {
    const raw = JSON.parse(createBackup(plan, lead))
    change(raw)
    return () => parseBackup(JSON.stringify(raw))
  }

  it('recupera el plan y el registro completos', async () => {
    const text = createBackup(plan, lead)
    expect(parseBackup(text)).toMatchObject({ plan, lead })
    expect(await readBackup(new File(['\uFEFF' + text], 'r.json'))).toMatchObject({ plan, lead })
  })
  it('rechaza archivos ajenos o ilegibles', () => {
    for (const text of ['', 'hola', 'null', '[]', '{"a":1}']) expect(() => parseBackup(text)).toThrow(BackupError)
  })
  it('rechaza otra versión', () => {
    expect(altered((r) => (r.version = 2))).toThrow(/otra versión/)
  })
  it.each<[string, (r: any) => void]>([
    ['falta un bloque', (r) => delete r.plan.blocks.calidad],
    ['faltan celdas', (r) => r.plan.blocks.talento.pop()],
    ['nivel inexistente', (r) => (r.plan.blocks.finanzas[0].impact = 'enorme')],
    ['texto demasiado largo', (r) => (r.plan.blocks.finanzas[0].text = 'x'.repeat(ACTION_MAX + 1))],
    ['visión que no es texto', (r) => (r.plan.vision = 3)],
    ['sin registro', (r) => delete r.lead],
    ['correo inválido', (r) => (r.lead.email = 'ana')],
  ])('rechaza un respaldo alterado: %s', (_, change) => {
    expect(altered(change)).toThrow(/incompleto/)
  })
  it('rechaza archivos enormes sin leerlos', async () => {
    await expect(readBackup(new File(['x'.repeat(1_000_001)], 'r.json'))).rejects.toThrow(/demasiado grande/)
  })
  it('nombra el archivo con la fecha local', () => {
    expect(backupFileName(new Date(2027, 0, 5))).toBe('mandalart-2027-respaldo-2027-01-05.json')
  })
})
