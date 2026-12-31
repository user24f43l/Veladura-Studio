import { useState, type RefObject } from 'react'
import type { StoredLead } from '../lib/leads'
import { Field } from './Landing'

interface Props {
  ref: RefObject<HTMLDialogElement | null>
  lead: StoredLead
  onSave: (patch: Pick<StoredLead, 'name' | 'studio'>) => void
  onClear: () => void
}

export function StudioDialog({ ref, lead, onSave, onClear }: Props) {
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
        key={version}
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
      <div className="mt-8 border-t border-hairline pt-4 text-sm">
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
