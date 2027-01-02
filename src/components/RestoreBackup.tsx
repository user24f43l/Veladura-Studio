import { useRef, useState } from 'react'
import { BackupError, readBackup, type Backup } from '../lib/backup'
import { allActions, progress, type Plan } from '../lib/plan'

const countActions = (plan: Plan) => {
  const { defined } = progress(allActions(plan).map((r) => r.action))
  return `${defined} ${defined === 1 ? 'acción' : 'acciones'}`
}

interface Props {
  label: string
  /** Plan que se perdería; si existe, se pide confirmación antes de reemplazarlo. */
  current?: Plan
  onRestore: (backup: Backup) => void
}

export function RestoreBackup({ label, current, onRestore }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState<Backup | null>(null)

  const choose = async (file: File) => {
    setError('')
    setPending(null)
    try {
      const backup = await readBackup(file)
      if (current) setPending(backup)
      else onRestore(backup)
    } catch (e) {
      setError(e instanceof BackupError ? e.message : 'No se pudo abrir el archivo. Inténtalo de nuevo.')
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label="Archivo de respaldo"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Permite volver a elegir el mismo archivo.
          e.target.value = ''
          if (file) void choose(file)
        }}
      />
      <button type="button" onClick={() => input.current?.click()} className="link min-h-11 text-left">
        {label}
      </button>
      <div role="alert" className="basis-full leading-normal empty:hidden">
        {error && <p className="text-error">{error} No se cambió nada.</p>}
        {pending && current && (
          <>
            <p>
              El respaldo{' '}
              {pending.exportedAt &&
                `del ${new Date(pending.exportedAt).toLocaleDateString('es-MX', { dateStyle: 'long' })} `}
              de {pending.lead.studio || pending.lead.name} tiene {countActions(pending.plan)}. Reemplazará tu plan actual,
              que tiene {countActions(current)}, y tus datos.
            </p>
            <div className="flex gap-6">
              <button type="button" onClick={() => onRestore(pending)} className="link min-h-11">
                Reemplazar mi plan
              </button>
              <button type="button" onClick={() => setPending(null)} className="link min-h-11">
                Conservar el actual
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
