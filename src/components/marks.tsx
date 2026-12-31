import { isDefined, type Action } from '../lib/plan'

export function Symbol({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden="true">
      <path d="M0 0h23l27 60L77 0h23L50 100z" className="fill-tinta" />
      <path d="M0 110h100v8H0z" className="fill-ocre" />
    </svg>
  )
}

/** Miniatura 3×3 de un bloque: contorno = vacía, gris = definida, tinta = completada. */
export function Glyph({ actions, className }: { actions: Action[]; className?: string }) {
  return (
    <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
      {actions.map((a, i) => {
        const n = i < 4 ? i : i + 1
        return (
          <rect
            key={i}
            x={(n % 3) * 10 + 1}
            y={Math.floor(n / 3) * 10 + 1}
            width="8"
            height="8"
            strokeWidth="0.75"
            className={
              !isDefined(a) ? 'fill-none stroke-trazo' : a.done ? 'fill-tinta stroke-tinta' : 'fill-definida stroke-definida'
            }
          />
        )
      })}
    </svg>
  )
}
