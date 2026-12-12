# Cliente Torpe · astro-boilerplate · astro-boilerplate

- Fecha: 2026-12-12 14:36 (UTC)
- Campos del panel probados: 28
- Cambios raros probados: 179 (121 realistas con Pages CMS)
- Cambios que rompen algo: **11** (2 realistas)
- Cambios que paran la publicación entera: **11**
- Fallos distintos (firmas): **6** → no-publica: 6
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **10**
- Tiempo: 36.5 min
- De ellos, con cambios que el panel deja guardar (realistas): **1**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| object · vaciar → no-publica | 2 | `business.contact · vaciar` | no-publica: Cannot destructure property «…» of «…» as it is undefined. |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| object · vaciar → no-publica | 2 |
| string · nulo → no-publica | 1 |
| string · numero → no-publica | 1 |
| string · solo-espacios → no-publica | 1 |
| string · larguisimo → no-publica | 1 |
| string · correo-largo → no-publica | 1 |
| string · codigo-html → no-publica | 1 |
| string · pegado-de-word → no-publica | 1 |
| string · solo-invisible → no-publica | 1 |
| string · vaciar → no-publica | 1 |

## Fallos distintos

### no-publica: ! Invalid URL

- Lo provocan 6 cambios, en 1 campos. Tipos de cambio: solo-espacios, larguisimo, correo-largo, codigo-html, pegado-de-word, solo-invisible.
- Ejemplo: `business.site · solo-espacios` (escribe solo espacios). Detalle: [config] Astro found issue(s) with your configuration:  ! Invalid URL

### no-publica: ! site: Expected type "string", received "object"

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: nulo.
- Ejemplo: `business.site · nulo` (el campo queda guardado como «null»). Detalle: [config] Astro found issue(s) with your configuration:  ! site: Expected type "string", received "object"

### no-publica: ! site: Expected type "string", received "number"

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `business.site · numero` (escribe solo un número (2026) y se guarda como número). Detalle: [config] Astro found issue(s) with your configuration:  ! site: Expected type "string", received "number"

### no-publica: Invalid URL

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.site · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle:   Stack trace:     at new URL (node:internal/url:818:25)     at renderEndpoint (file:///home/user/tfm/resultados/tmp/astro-boilerplate/trabajo-2/dist/server/.prerender/chunks/sequence_COUj1cpr.mjs:3351:31)

### no-publica: Cannot destructure property «…» of «…» as it is undefined.

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.contact · vaciar` (deja todo el bloque vacío). Detalle:     at async Object.getComponentByRoute (file:///home/user/tfm/resultados/tmp/astro-boilerplate/trabajo-2/dist/server/.prerender/prerender-entry.DcJkaB0r.mjs:97:10)     at async handleMiddleware (file:///home/user/tfm/resultados/tmp/astro-boilerplate/trabajo-2/dist/server/.prerender/chunks/server_cS

### no-publica: Cannot read properties of undefined (reading «…»)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.contact.tel · vaciar` (deja todo el bloque vacío). Detalle:     at async Object.getComponentByRoute (file:///home/user/tfm/resultados/tmp/astro-boilerplate/trabajo-2/dist/server/.prerender/prerender-entry.CERBDhGa.mjs:97:10)     at async handleMiddleware (file:///home/user/tfm/resultados/tmp/astro-boilerplate/trabajo-2/dist/server/.prerender/chunks/server_CO

## Límites que habría que poner en el panel (propuesta automática)

- `business.site`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word; solo-invisible
- `business.contact`: obligatorio
- `business.contact.tel`: obligatorio
