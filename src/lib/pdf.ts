import type { jsPDF } from 'jspdf'
import { BLOCKS } from '../data/blocks'
import { downloadFile } from './download'
import { isDefined, LEVEL_LABEL, priorityActions, progress, type Action, type Plan } from './plan'

const INK = '#1E1E1C'
const BODY = '#3A3935'
const NOTE = '#64635F'
const HAIR = '#CFCECA'
const PAPER = '#EDECE8'
const DEFINED = '#B4B2AC'
const OCHRE = '#A8895F'

const M = 18 // margen, mm
const LINE = 0.3528 * 1.35 // alto de línea en mm por punto

// Helvetica integrada en PDF solo cubre Windows-1252.
const CP1252_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'
export function toPdfText(s: string): string {
  return Array.from(s.normalize('NFC').replace(/\r/g, '').replace(/[\t\u2028\u2029\u202f]/g, ' '))
    .map((c) => {
      const ok = (x: string) =>
        x === '\n' || (x >= ' ' && x <= '~') || (x >= '\u00a0' && x <= '\u00ff') || CP1252_EXTRA.includes(x)
      if (ok(c)) return c
      const base = c.normalize('NFD')[0]
      return ok(base) ? base : ''
    })
    .join('')
    .trim()
}

export const pdfFileName = (owner: string) => {
  const slug = owner
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50)
  return `plan-2027${slug ? `-${slug}` : ''}.pdf`
}

export async function buildPlanPdf(plan: Plan, ownerRaw: string): Promise<jsPDF> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'letter' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const right = W - M
  const bottom = H - 24
  const colX = M + 62 // arranque de la columna de contenido
  const colW = right - colX
  const owner = toPdfText(ownerRaw)

  doc.setProperties({ title: `Plan de Acción 2027, ${owner}`, author: owner, creator: 'Veladura Studio' })

  const paintPage = () => {
    doc.setFillColor(PAPER)
    doc.rect(0, 0, W, H, 'F')
  }
  const newPage = () => {
    doc.addPage()
    paintPage()
  }
  const lines = (s: string, size: number, width: number): string[] => {
    doc.setFont('helvetica', 'normal').setFontSize(size)
    return doc.splitTextToSize(toPdfText(s), width)
  }
  /** Escribe líneas con el borde superior en y; devuelve el borde inferior. */
  const write = (ls: string[], x: number, y: number, size: number, color = INK, align: 'left' | 'right' = 'left') => {
    doc.setFont('helvetica', 'normal').setFontSize(size).setTextColor(color)
    ls.forEach((l, i) => doc.text(l, x, y + size * 0.3528 * 0.8 + i * size * LINE, { align }))
    return y + ls.length * size * LINE
  }
  const rule = (x1: number, x2: number, y: number, color = HAIR, w = 0.2) => {
    doc.setDrawColor(color).setLineWidth(w).line(x1, y, x2, y)
  }
  const glyph = (actions: Action[], x: number, y: number, size: number) => {
    const s = size / 3
    let i = 0
    for (let n = 0; n < 9; n++) {
      const cx = x + (n % 3) * s
      const cy = y + Math.floor(n / 3) * s
      if (n === 4) continue
      const a = actions[i++]
      const defined = isDefined(a)
      doc.setDrawColor(DEFINED).setLineWidth(0.15).setFillColor(a.done ? INK : DEFINED)
      doc.rect(cx + 0.3, cy + 0.3, s - 0.6, s - 0.6, defined ? 'F' : 'S')
    }
  }
  const symbol = (x: number, y: number, s: number) => {
    const pts = [[0, 0], [0.23, 0], [0.5, 0.6], [0.77, 0], [1, 0], [0.5, 1]].map(([a, b]) => [a * s, b * s])
    const deltas = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]])
    doc.setFillColor(INK).lines(deltas, x, y, [1, 1], 'F', true)
    doc.setFillColor(OCHRE).rect(x, y + s * 1.12, s, s * 0.08, 'F')
  }

  // Portada
  paintPage()
  write(lines(owner, 11, 115), M, M, 11)
  write(['Plan de Acción 2027'], right, M, 11, NOTE, 'right')
  write(['Visión 2027', 'del estudio'], M, 50, 9, NOTE)
  const vision = plan.vision.trim().replace(/\s*\n\s*/g, '\n')
  const cw = (W - M * 2) / 3
  const ch = 36
  const gy = bottom - ch * 3
  // Reduce el cuerpo si la visión no cabe sobre la matriz.
  let size = 19
  while (size > 9 && 49 + lines(vision, size, colW).length * size * LINE > gy - 8) size--
  const visionLines = lines(vision || 'Visión por definir', size, colW).slice(0, 20)
  write(visionLines, colX, 49, size, vision ? INK : NOTE)
  for (let n = 0; n < 9; n++) {
    const x = M + (n % 3) * cw
    const y = gy + Math.floor(n / 3) * ch
    if (n === 4) {
      write(['Visión 2027'], x + 5, y + 5, 11)
      rule(x + 5, x + cw - 5, y + ch - 5, OCHRE, 0.7)
      continue
    }
    const block = BLOCKS[n > 4 ? n - 1 : n]
    const actions = plan.blocks[block.id]
    write(lines(block.name, 11, cw - 10), x + 5, y + 5, 11)
    write([`${progress(actions).done}/8 completadas`], x + 5, y + ch - 8.5, 8.5, NOTE)
    glyph(actions, x + cw - 16, y + ch - 16, 11)
  }
  doc.setDrawColor(NOTE).setLineWidth(0.15)
  for (let i = 0; i <= 3; i++) {
    doc.line(M, gy + i * ch, right, gy + i * ch)
    doc.line(M + i * cw, gy, M + i * cw, gy + ch * 3)
  }

  // Bloques y acciones
  newPage()
  let y = write(['Los 8 bloques'], M, M, 17) + 8
  for (const block of BLOCKS) {
    const actions = plan.blocks[block.id].filter(isDefined)
    const { done, defined } = progress(actions)
    const items = actions.map((a) => {
      const text = lines(a.text, 10, colW - 8)
      const meta = [
        a.impact && `Impacto ${LEVEL_LABEL[a.impact].toLowerCase()}`,
        a.effort && `esfuerzo ${LEVEL_LABEL[a.effort].toLowerCase()}`,
      ]
        .filter(Boolean)
        .join(', ')
      const note = meta ? meta[0].toUpperCase() + meta.slice(1) : 'Sin calificar'
      return { a, text, note, h: text.length * 10 * LINE + 8 * LINE + 2.6 }
    })
    const total = Math.max(24, items.reduce((s, i) => s + i.h, 0) + 5)
    // Si queda poco espacio, el bloque pasa a otra página; si queda bastante, se parte entre acciones.
    if (y + total > bottom && y + 70 > bottom) {
      newPage()
      y = M
    }
    const heading = (suffix = '') => {
      rule(M, right, y)
      const end = write(lines(block.name + suffix, 12, 52), M, y + 5, 12)
      write([`${done}/8 completadas`, `${defined} ${defined === 1 ? 'definida' : 'definidas'}`], M, end + 1, 8.5, NOTE)
    }
    heading()
    let top = y
    y += 5
    if (!items.length) write(['Sin acciones todavía'], colX, y, 10, NOTE)
    for (const { a, text, note, h } of items) {
      if (y + h > bottom) {
        newPage()
        y = top = M
        heading(' (continúa)')
        y += 5
      }
      doc.setDrawColor(INK).setFillColor(INK).setLineWidth(0.2)
      doc.rect(colX, y + 0.1, 2.8, 2.8, a.done ? 'FD' : 'S')
      const end = write(text, colX + 8, y, 10, a.done ? NOTE : INK)
      write([a.done ? `${note}. Completada` : note], colX + 8, end, 8, NOTE)
      y += h
    }
    y = Math.max(y + 3, top + 24)
  }

  // Prioridades y créditos
  newPage()
  write(['Las 3 prioridades del trimestre'], M, M, 17)
  rule(M, right, M + 13, OCHRE, 1)
  y = 52
  const priorities = priorityActions(plan)
  if (!priorities.length) {
    write(lines('Aún no has elegido prioridades. Márcalas en la pestaña Plan de Acción.', 13, colW), colX, y, 13, NOTE)
  }
  const prioritySize =
    priorities.reduce((n, { action }) => n + lines(action.text, 17, colW).length, 0) > 9 ? 13 : 17
  priorities.forEach(({ action, block }, i) => {
    if (i) rule(M, right, y - 8)
    write([String(i + 1)], M, y, 34)
    const end = write(lines(action.text, prioritySize, colW), colX, y, prioritySize)
    const effort = action.effort ? `, esfuerzo ${action.effort}` : ''
    write([block.name, `Impacto alto${effort}${action.done ? '. Completada' : ''}`], colX, end + 2, 9.5, BODY)
    y = Math.max(end + 14, y + 22) + 16
  })
  symbol(M, H - 38, 4.5)
  write(['Herramienta desarrollada por Veladura Studio'], M + 8, H - 37, 8.5, NOTE)

  const footer = lines(owner, 8, 140)[0] ?? ''
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    if (p > 1) write([footer], M, H - 15, 8, NOTE)
    write([`${String(p).padStart(2, '0')} / ${String(pages).padStart(2, '0')}`], right, H - 15, 8, NOTE, 'right')
  }
  return doc
}

export async function downloadPlanPdf(plan: Plan, owner: string) {
  const doc = await buildPlanPdf(plan, owner)
  await downloadFile(pdfFileName(owner), doc.output('blob'))
}
