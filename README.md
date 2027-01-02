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

## Antes de publicar

**No publiques el sitio hasta que `public/privacidad.html` tenga el texto final, sin corchetes.** Hoy contiene un borrador en revisión; los corchetes marcan los datos por completar.

1. Completa los datos entre corchetes del aviso y del texto junto al formulario (`src/components/Landing.tsx`). Este comando no debe devolver nada: `grep -n '\[' public/privacidad.html; grep -n '\[Nombre' src/components/Landing.tsx`.
2. Quita de esa página la etiqueta `noindex`.
3. Revisa que el aviso breve del formulario coincida con el texto final, y que el texto describa lo que el sitio hace de verdad (hosting, analítica, baja de correos).
4. Crea el escenario de Make y define las variables de entorno.
5. Haz un registro de prueba en el sitio y comprueba que aparece una sola fila en la hoja.

## Publicación

Es un sitio estático. En Vercel, Netlify o Cloudflare Pages, importa el repositorio con el comando `npm run build` y la carpeta de salida `dist`. No hacen falta reglas de redirección.

## Variables de entorno

Defínelas en el hosting y vuelve a compilar (en local, copia `.env.example` a `.env`).

| Variable | Uso |
|---|---|
| `VITE_LEAD_WEBHOOK_URL` | URL del webhook de Make. Es visible en el navegador: no pongas claves de API |
| `VITE_LEAD_WEBHOOK_FORMAT` | `form` (por defecto, para Make) o `json` |
| `VITE_PRIVACY_URL` | Aviso de privacidad. Por defecto, `./privacidad.html` |

Sin `VITE_LEAD_WEBHOOK_URL`, los registros se quedan en el navegador de cada visitante.

## Registros: Make y Google Sheets

Cada registro se envía a un webhook de Make, que lo agrega como fila a una hoja de Google. El contenido del plan nunca se envía.

### 1. Hoja de Google

Crea una hoja con estos encabezados en la fila 1, en este orden:

| Columna | Encabezado | Contenido |
|---|---|---|
| A | `lead_id` | Identificador único, para descartar duplicados |
| B | `created_at` | Fecha y hora del registro, ISO 8601 en UTC |
| C | `name` | Nombre completo |
| D | `email` | Correo electrónico |
| E | `studio` | Nombre del estudio; vacío si es independiente |
| F | `newsletter_opt_in` | `true` solo si marcó la casilla de contenido editorial; si no, `false` |
| G | `source` | Siempre `mandalart-2027` |

Contiene datos personales: compártela solo con quien deba verlos.

### 2. Escenario en Make

Los nombres de módulos y opciones pueden variar según la versión y el idioma de Make.

1. Crea un escenario y añade **Webhooks > Custom webhook**. Copia su URL: es el valor de `VITE_LEAD_WEBHOOK_URL`.
2. Deja el webhook esperando datos y envíale una muestra para que Make reconozca los campos:

   ```bash
   curl -X POST 'URL_DEL_WEBHOOK' \
     -d lead_id=prueba-1 -d created_at=2027-01-01T00:00:00.000Z \
     -d name=Prueba -d email=prueba@example.com -d studio=Prueba \
     -d newsletter_opt_in=false -d source=mandalart-2027
   ```

3. Añade **Google Sheets > Search Rows** sobre la hoja, con el filtro `lead_id` igual al `lead_id` del webhook y límite 1. Activa la opción de continuar aunque no haya resultados.
4. Añade **Google Sheets > Add a Row** y asigna cada campo a su columna. En «Value input option» elige **Raw**, no «User entered»: así un nombre que empiece con `=` se guarda como texto y no se ejecuta como fórmula.
5. Entre los pasos 3 y 4 pon un filtro que solo deje pasar cuando la búsqueda no encontró ninguna fila.
6. Programa el escenario para ejecutarse de inmediato, procesando los registros en orden, y actívalo.
7. Borra de la hoja la fila de prueba.

### Comportamiento

- El acceso a la herramienta es inmediato aunque el envío falle. Los pendientes se reintentan al volver a abrir la app o al recuperar conexión, hasta 5 veces.
- Si Make recibe el dato pero el navegador no puede leer la respuesta (CORS), la app lo toma como fallo y lo reenvía. Por eso importa el filtro por `lead_id`. Si en la prueba ves envíos repetidos, responde desde Make con un módulo **Webhook response** de estado 200 y la cabecera `Access-Control-Allow-Origin` con el dominio del sitio.
- Con el formato `form`, `newsletter_opt_in` llega como texto, `true` o `false`; con `json`, como booleano.

### Consentimiento

Registrarse solo da acceso. Envía contenido editorial únicamente a quienes tengan `newsletter_opt_in` en `true`; la casilla aparece sin marcar.

Para usar otro destino, cambia el handler `onLead` en `src/main.tsx` por cualquier función `LeadHandler`.

## Respaldo

Desde «Respaldar o restaurar» se descarga un archivo JSON con el plan y el registro, y se restaura en el mismo navegador o en otro. También se puede restaurar desde la pantalla de acceso. Un archivo ajeno, incompleto o de otra versión se rechaza sin cambiar nada. El archivo incluye nombre y correo.

## Estructura

- `src/data/blocks.ts`: textos y ejemplos de los 8 bloques
- `src/lib/plan.ts`: modelo, filtro de Pareto y prioridades
- `src/lib/leads.ts`: entrega de registros
- `src/lib/storage.ts`: persistencia local
- `src/lib/backup.ts`: respaldo y su validación
- `src/lib/pdf.ts`: documento PDF
- `src/components/`: pantallas
- `public/privacidad.html`: aviso de privacidad
