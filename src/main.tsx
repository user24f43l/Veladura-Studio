import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { createWebhookHandler } from './lib/leads'

// Para usar otro servicio, sustituye este handler por cualquier función LeadHandler.
const onLead = createWebhookHandler(
  import.meta.env.VITE_LEAD_WEBHOOK_URL,
  import.meta.env.VITE_LEAD_WEBHOOK_FORMAT === 'json' ? 'json' : 'form',
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App onLead={onLead} />
  </StrictMode>,
)
