import { useState, type RefObject } from 'react'
import type { Backup } from '../lib/backup'
import type { StoredLead } from '../lib/leads'
import type { Plan } from '../lib/plan'
import { Field } from './Landing'
import { RestoreBackup } from './RestoreBackup'

interface Props {
  ref: RefObject<HTMLDialogElement | null>
  lead: StoredLead
  plan: Plan
  onBackup: () => void
  onRestore: (backup: Backup) => void
  onSave: (patch: Pick<StoredLead, 'name' | 'studio'>) => void
  onClear: () => void
}

export function StudioDialog({ ref, lead, plan, onBackup, onRestore, onSave, onClear }: Props) {
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string>()
  // Al cerrar se remonta el formulario para descartar lo que no se guardó.
  const [version, setVersion] = useState(0)

  return (
    <dialog
      ref={ref}
      aria-labelledby="datos-titulo"
      onClose={() => {
        setConfirming(false)
        setError(undefined)
        setVersion((v) => v + 1)
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] border border-tinta bg-papel p-6 text-tinta backdrop:bg-tinta/40 sm:p-8"
    >
      <h2 id="datos-titulo" className="mb-6 text-2xl">
        Datos del estudio
      </h2>
      <form
        key={`${version}-${lead.id}`}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const name = String(data.get('edit-name')).trim()
          if (!name) return setError('Escribe tu nombre.')
          onSave({ name, studio: String(data.get('edit-studio')).trim() })
          ref.current?.close()
        }}
      >
        <Field id="edit-name" label="Nombre completo" defaultValue={lead.name} error={error} />
        <Field id="edit-studio" label="Nombre del estudio" hint="Aparece en el PDF" defaultValue={lead.studio} />
        <div className="flex gap-3">
          <button className="btn-solid min-h-11 px-5">Guardar</button>
          <button type="button" onClick={() => ref.current?.close()} className="btn-line min-h-11 px-5">
            Cancelar
          </button>
        </div>
      </form>
      <section aria-labelledby="respaldo-titulo" className="mt-8 border-t border-hairline pt-5 text-sm">
        <h3 id="respaldo-titulo" className="text-lg">
          Respaldo
        </h3>
        <p className="mt-1 leading-normal text-cuerpo">
          Guarda tu plan y tus datos en un archivo para recuperarlos aquí o en otro dispositivo. Contiene tu nombre y tu
          correo.
        </p>
        <div className="mt-1 flex flex-wrap gap-x-6">
          <button type="button" onClick={onBackup} className="link min-h-11">
            Descargar respaldo
          </button>
          <RestoreBackup key={version} label="Restaurar desde un archivo" current={plan} onRestore={onRestore} />
        </div>
      </section>
      <div className="mt-4 border-t border-hairline pt-4 text-sm">
        {confirming ? (
          <>
            <p className="leading-normal">Se borrarán la visión, las acciones y tus datos de este navegador. No se puede deshacer.</p>
            <div className="mt-2 flex gap-6">
              <button onClick={onClear} className="link min-h-11 text-error">
                Borrar todo
              </button>
              <button onClick={() => setConfirming(false)} className="link min-h-11">
                Conservar
              </button>
            </div>
          </>
        ) : (
          <button onClick={() => setConfirming(true)} className="link min-h-11 text-pie">
            Borrar mi plan y empezar de cero
          </button>
        )}
      </div>
    </dialog>
  )
}
