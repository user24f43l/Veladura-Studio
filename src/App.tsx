import { useEffect, useRef, useState } from 'react'
import { BlockView } from './components/BlockView'
import { Dashboard } from './components/Dashboard'
import { Header } from './components/Header'
import { Landing } from './components/Landing'
import { PlanView } from './components/PlanView'
import { StudioDialog } from './components/StudioDialog'
import { backupFileName, createBackup, type Backup } from './lib/backup'
import { downloadFile } from './lib/download'
import { deliverLead, type LeadHandler, type StoredLead } from './lib/leads'
import type { Plan } from './lib/plan'
import { useRoute } from './lib/route'
import { clearAll, LEAD_KEY, loadLead, loadPlan, PLAN_KEY, saveLead, savePlan } from './lib/storage'

export function App({ onLead }: { onLead: LeadHandler }) {
  const [lead, setLead] = useState(loadLead)
  const [plan, setPlan] = useState(loadPlan)
  const [saved, setSaved] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const route = useRoute()

  const updatePlan = (fn: (plan: Plan) => Plan) => {
    const next = fn(plan)
    setPlan(next)
    setSaved(savePlan(next))
  }

  const updateLead = (next: StoredLead) => {
    setLead(next)
    setSaved(saveLead(next))
  }

  const restore = (backup: Backup) => {
    // Si es el mismo registro y ya se entregó, no se vuelve a enviar.
    const delivered = backup.lead.delivered || (lead?.id === backup.lead.id && lead.delivered)
    const next = { ...backup.lead, delivered }
    setLead(next)
    setPlan(backup.plan)
    const planSaved = savePlan(backup.plan)
    setSaved(saveLead(next) && planSaved)
  }

  // Entrega el registro al entrar, y reintenta los pendientes al volver o al recuperar conexión.
  const leadId = lead?.id
  useEffect(() => {
    if (!leadId) return
    const attempt = async () => {
      const current = loadLead() ?? lead
      if (!current) return
      const result = await deliverLead(current, onLead)
      if (result === current) return
      const { delivered, attempts } = result
      // Conserva cualquier edición hecha mientras se enviaba, y no revive datos borrados.
      setLead((l) => {
        if (l?.id !== leadId) return l
        const next = { ...l, delivered, attempts }
        saveLead(next)
        return next
      })
    }
    void attempt()
    window.addEventListener('online', attempt)
    return () => window.removeEventListener('online', attempt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId, onLead])

  // Mantiene sincronizadas varias pestañas abiertas.
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === PLAN_KEY || e.key === null) setPlan(loadPlan())
      if (e.key === LEAD_KEY || e.key === null) setLead(loadLead())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // Al cambiar de vista, vuelve arriba y anuncia el título a lectores de pantalla.
  const viewKey = !lead ? 'acceso' : route.view === 'bloque' ? route.block.id : route.view
  const previousView = useRef(viewKey)
  useEffect(() => {
    if (previousView.current === viewKey) return
    previousView.current = viewKey
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [viewKey])

  if (!lead) {
    return (
      <Landing
        onRestore={restore}
        onSubmit={(data) => {
          // Pide al navegador que no descarte los datos por falta de espacio.
          void navigator.storage?.persist?.().catch(() => {})
          updateLead({ ...data, delivered: false, attempts: 0 })
        }}
      />
    )
  }

  const owner = lead.studio || lead.name

  const exportPdf = async () => {
    setExporting(true)
    setExportError('')
    try {
      const { downloadPlanPdf } = await import('./lib/pdf')
      await downloadPlanPdf(plan, owner)
    } catch (error) {
      console.error(error)
      setExportError('No se pudo generar el PDF. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setExporting(false)
    }
  }

  const downloadBackup = async () => {
    setExportError('')
    try {
      await downloadFile(backupFileName(), new Blob([createBackup(plan, lead)], { type: 'application/json' }))
    } catch (error) {
      console.error(error)
      dialog.current?.close()
      setExportError('No se pudo descargar el respaldo. Inténtalo de nuevo.')
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col px-4 sm:px-8 lg:px-12">
      <Header
        view={route.view}
        owner={owner}
        exporting={exporting}
        onExport={exportPdf}
        onEditStudio={() => dialog.current?.showModal()}
      />
      <div role="alert">
        {!saved && (
          <p className="border-b border-hairline py-3 text-error">
            Este navegador no permite guardar. Descarga un respaldo antes de cerrar la pestaña o usa una ventana
            normal, no privada.
          </p>
        )}
        {exportError && (
          <p className="border-b border-hairline py-3 text-error">
            {exportError}
          </p>
        )}
      </div>
      <main className="flex-1 py-8 lg:py-12">
        {route.view === 'matriz' && <Dashboard plan={plan} owner={owner} update={updatePlan} />}
        {route.view === 'bloque' && (
          <BlockView key={route.block.id} block={route.block} plan={plan} update={updatePlan} />
        )}
        {route.view === 'plan' && <PlanView plan={plan} update={updatePlan} />}
      </main>
      <footer className="flex flex-wrap justify-between items-center gap-x-8 gap-y-1 border-t border-hairline py-6 text-sm text-pie">
        <p>Herramienta desarrollada por Veladura Studio</p>
        <p>
          Tu plan se guarda solo en este navegador.{' '}
          <button onClick={() => dialog.current?.showModal()} className="link min-h-11">
            Respaldar o restaurar
          </button>
        </p>
      </footer>
      <StudioDialog
        ref={dialog}
        lead={lead}
        plan={plan}
        onBackup={downloadBackup}
        onRestore={(backup) => {
          restore(backup)
          dialog.current?.close()
        }}
        onSave={(patch) => updateLead({ ...lead, ...patch })}
        onClear={() => {
          clearAll()
          setLead(null)
          setPlan(loadPlan())
          window.location.hash = ''
        }}
      />
    </div>
  )
}
