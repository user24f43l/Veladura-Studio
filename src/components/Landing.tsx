import { useState, type FormEvent } from 'react'
import type { Backup } from '../lib/backup'
import { isValidEmail, type Lead } from '../lib/leads'
import { Symbol } from './marks'
import { RestoreBackup } from './RestoreBackup'

const PRIVACY_URL = import.meta.env.VITE_PRIVACY_URL || './privacidad.html'

/** Lámina 9×9: el centro de cada bloque repite una celda del bloque central. */
function MandalartDrawing() {
  const cells = Array.from({ length: 81 }, (_, i) => ({ c: i % 9, r: Math.floor(i / 9) }))
  return (
    <svg viewBox="-1 -1 362 372" className="w-full" role="img" aria-label="Matriz Mandalart de nueve por nueve celdas">
      {cells.map(({ c, r }) => {
        const vision = c === 4 && r === 4
        const pillar = !vision && ((c % 3 === 1 && r % 3 === 1) || (c > 2 && c < 6 && r > 2 && r < 6))
        return (
          <rect
            key={`${c}-${r}`}
            x={c * 40}
            y={r * 40}
            width="40"
            height="40"
            strokeWidth="0.5"
            className={`stroke-trazo ${vision ? 'fill-tinta' : pillar ? 'fill-hairline' : 'fill-none'}`}
          />
        )
      })}
      <path d="M120 0v360M240 0v360M0 120h360M0 240h360M0 0h360v360H0z" className="fill-none stroke-tinta" />
      <path d="M0 367h360" strokeWidth="3" className="stroke-ocre" />
    </svg>
  )
}

interface LandingProps {
  onSubmit: (lead: Lead) => void
  onRestore: (backup: Backup) => void
}

export function Landing({ onSubmit, onRestore }: LandingProps) {
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const get = (k: string) => String(data.get(k) ?? '').trim()
    const [name, email, studio] = [get('name'), get('email'), get('studio')]
    const next = {
      name: name ? undefined : 'Escribe tu nombre.',
      email: isValidEmail(email) ? undefined : 'Escribe un correo válido, como nombre@estudio.com.',
    }
    setErrors(next)
    if (next.name || next.email) {
      form.querySelector<HTMLInputElement>(next.name ? '#name' : '#email')?.focus()
      return
    }
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
    onSubmit({
      id,
      name,
      email,
      studio,
      newsletterOptIn: data.get('newsletter') === 'on',
      createdAt: new Date().toISOString(),
    })
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col px-4 sm:px-8 lg:px-12">
      <header className="flex items-center gap-3 py-6">
        <Symbol />
        <span>Veladura Studio</span>
      </header>
      <main className="grid flex-1 items-center gap-12 py-8 lg:grid-cols-12 lg:gap-6">
        <div className="hidden lg:col-span-5 lg:block">
          <MandalartDrawing />
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <h1 tabIndex={-1} className="max-w-[18ch] text-4xl leading-[1.1] sm:text-5xl">
            La visión 2027 de tu estudio en una sola lámina
          </h1>
          <p className="mt-6 max-w-[62ch] leading-normal text-cuerpo">
            Desglosa tu visión en 8 frentes y 64 acciones con la matriz Mandalart.
            <br />
            Termina con 3 prioridades para arrancar el trimestre y un PDF para tu equipo.
          </p>
          <form onSubmit={submit} noValidate className="mt-10 max-w-lg">
            <Field id="name" label="Nombre completo" autoComplete="name" error={errors.name} required />
            <Field
              id="email"
              type="email"
              label="Correo electrónico"
              autoComplete="email"
              error={errors.email}
              required
            />
            <Field id="studio" label="Nombre del estudio" hint="Opcional si eres independiente" autoComplete="organization" />
            <label className="flex min-h-11 items-start gap-3 py-2 leading-normal">
              <input type="checkbox" name="newsletter" className="mt-1 size-4 shrink-0 accent-tinta" />
              Quiero recibir contenido editorial de Veladura Studio por correo.
            </label>
            <button className="btn-solid mt-4 min-h-12 w-full px-6 sm:w-auto">Abrir mi matriz</button>
            <p className="mt-6 text-sm leading-normal text-pie">
              [Nombre del responsable], bajo el nombre comercial Veladura Studio, es responsable de tus datos. Usamos tu
              nombre, correo y estudio para darte acceso a la herramienta y contactarte sobre ella, y, si marcas la
              casilla, para enviarte contenido de Veladura Studio. Tu plan se queda en tu navegador. Consulta el{' '}
              <a className="link" href={PRIVACY_URL} target="_blank" rel="noreferrer">
                aviso de privacidad integral
              </a>
              .
            </p>
          </form>
          <div className="mt-6 flex max-w-lg flex-wrap items-center gap-x-4 border-t border-hairline pt-4 text-sm">
            <span>¿Ya tienes un plan?</span>
            <RestoreBackup label="Restaurar desde un respaldo" onRestore={onRestore} />
          </div>
        </div>
      </main>
    </div>
  )
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  hint?: string
  error?: string
}

export function Field({ id, label, hint, error, ...input }: FieldProps) {
  return (
    <div className="mb-5">
      <label htmlFor={id} className="flex flex-wrap justify-between gap-x-4 text-sm">
        {label}
        {hint && <span className="text-pie">{hint}</span>}
      </label>
      <input
        id={id}
        name={id}
        maxLength={120}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-1 h-11 w-full border-b bg-transparent text-lg outline-none focus:border-tinta focus:shadow-[0_1px_0_0_var(--color-tinta)] ${error ? 'border-error' : 'border-trazo'}`}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  )
}
