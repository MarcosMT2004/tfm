# Cliente Torpe · astro-boilerplate · astro-boilerplate-con-reglas

- Fecha: 2026-12-12 19:08 (UTC)
- Campos del panel probados: 28
- Cambios raros probados: 179 (119 realistas con Pages CMS)
- Cambios que rompen algo: **11** (0 realistas)
- Cambios que paran la publicación entera: **11**
- Fallos distintos (firmas): **6** → no-publica: 6
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **10**
- Tiempo: 46.1 min
- De ellos, con cambios que el panel deja guardar (realistas): **0**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| object · vaciar → no-publica | 2 |
| string · nulo → no-publica | 1 |
| string · numero → no-publica | 1 |
| string · solo-espacios → no-publica | 1 |
| string · larguisimo → no-publica | 1 |
| string · vaciar → no-publica | 1 |
| string · correo-largo → no-publica | 1 |
| string · codigo-html → no-publica | 1 |
| string · pegado-de-word → no-publica | 1 |
| string · solo-invisible → no-publica | 1 |

## Fallos distintos

### no-publica: [31m! Invalid URL[39m

- Lo provocan 6 cambios, en 1 campos. Tipos de cambio: solo-espacios, larguisimo, correo-largo, codigo-html, pegado-de-word, solo-invisible.
- Ejemplo: `business.site · solo-espacios` (escribe solo espacios). Detalle: [31m[config][39m Astro found issue(s) with your configuration:  [31m! Invalid URL[39m

### no-publica: [31m! [1msite[22m: Expected type [34m"string"[31m, received [34m"object"[

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: nulo.
- Ejemplo: `business.site · nulo` (el campo queda guardado como «null»). Detalle: [31m[config][39m Astro found issue(s) with your configuration:  [31m! [1msite[22m: Expected type [34m"string"[31m, received [34m"object"[31m[39m

### no-publica: [31m! [1msite[22m: Expected type [34m"string"[31m, received [34m"number"[

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `business.site · numero` (escribe solo un número (2026) y se guarda como número). Detalle: [31m[config][39m Astro found issue(s) with your configuration:  [31m! [1msite[22m: Expected type [34m"string"[31m, received [34m"number"[31m[39m

### no-publica: Invalid URL

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.site · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle:   [1mStack trace:[22m [2m    at new URL (node:internal/url:818:25)     at renderEndpoint (file:///C:/Users/marcu/TFM/resultados/tmp/astro-boilerplate-con-reglas/trabajo-0/dist/server/.prerender/chunks/sequence_B-A1NB5q.mjs:3351:31)[22m

### no-publica: Cannot destructure property «…» of «…» as it is undefined.

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.contact · vaciar` (deja todo el bloque vacío). Detalle:     at async Object.getComponentByRoute (file:///C:/Users/marcu/TFM/resultados/tmp/astro-boilerplate-con-reglas/trabajo-3/dist/server/.prerender/prerender-entry.DjFg5oN2.mjs:97:10)     at async handleMiddleware (file:///C:/Users/marcu/TFM/resultados/tmp/astro-boilerplate-con-reglas/trabajo-3/dist/se

### no-publica: Cannot read properties of undefined (reading «…»)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.contact.tel · vaciar` (deja todo el bloque vacío). Detalle:     at async Object.getComponentByRoute (file:///C:/Users/marcu/TFM/resultados/tmp/astro-boilerplate-con-reglas/trabajo-3/dist/server/.prerender/prerender-entry.DXkHSKvI.mjs:97:10)     at async handleMiddleware (file:///C:/Users/marcu/TFM/resultados/tmp/astro-boilerplate-con-reglas/trabajo-3/dist/se

## Límites que habría que poner en el panel (propuesta automática)

- `business.site`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word; solo-invisible
- `business.contact`: obligatorio
- `business.contact.tel`: obligatorio
