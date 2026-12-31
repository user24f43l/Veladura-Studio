# Mandalart 2027 · Veladura Studio

Aplicación web para que estudios de arquitectura definan su visión 2027 con la matriz Mandalart: una visión, 8 bloques, 64 acciones y 3 prioridades, exportables a PDF.

React 19, TypeScript, Tailwind CSS 4 y Vite. No necesita servidor: el plan se guarda en `localStorage`.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # pruebas
npm run build    # genera dist/
```

## Publicación

Es un sitio estático. En Vercel, Netlify o Cloudflare Pages, importa el repositorio con el comando `npm run build` y la carpeta de salida `dist`. No hacen falta reglas de redirección.

## Variables de entorno

Defínelas en el hosting y vuelve a compilar (en local, copia `.env.example` a `.env`).

| Variable | Uso |
|---|---|
| `VITE_LEAD_WEBHOOK_URL` | URL que recibe cada registro. Es visible en el navegador: no pongas claves de API |
| `VITE_LEAD_WEBHOOK_FORMAT` | `form` (por defecto) o `json` |
| `VITE_PRIVACY_URL` | Enlace al aviso de privacidad del formulario |

## Conexión con email marketing

El webhook recibe `lead_id`, `name`, `email`, `studio`, `created_at` y `source`. Nunca recibe el contenido del plan.

- **Formspree:** usa la URL del formulario, `https://formspree.io/f/…`.
- **Make:** crea un escenario con el módulo «Custom webhook» y usa su URL.
- **Mailchimp:** su API exige una clave secreta, así que conéctalo a través de Make o de una función propia.

El acceso es inmediato aunque el envío falle. Los registros pendientes se reintentan al volver a abrir la app o al recuperar conexión, hasta 5 veces. Si el servicio recibe el dato pero no permite leer su respuesta (CORS), puede llegar repetido: descarta duplicados con `lead_id`.

Para otro servicio, cambia el handler `onLead` en `src/main.tsx` por cualquier función `LeadHandler`.

## Estructura

- `src/data/blocks.ts`: textos y ejemplos de los 8 bloques
- `src/lib/plan.ts`: modelo, filtro de Pareto y prioridades
- `src/lib/leads.ts`: entrega de registros
- `src/lib/storage.ts`: persistencia local
- `src/lib/pdf.ts`: documento PDF
- `src/components/`: pantallas
