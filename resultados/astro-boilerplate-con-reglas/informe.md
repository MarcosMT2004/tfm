# Cliente Torpe · astro-boilerplate · astro-boilerplate-con-reglas

- Fecha: 2026-12-12 15:38 (UTC)
- Campos del panel probados: 28
- Cambios raros probados: 179 (119 realistas con Pages CMS)
- Cambios que rompen algo: **22** (9 realistas)
- Cambios que paran la publicación entera: **22**
- Fallos distintos (firmas): **8** → no-publica: 8
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **21**
- Tiempo: 40.3 min
- De ellos, con cambios que el panel deja guardar (realistas): **9**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| array · larguisimo → no-publica | 1 | `business.settings.bccEmail · larguisimo` | no-publica: Could not initialize provider «…». «…» will not be able to process fonts provided by this provider. TypeErro |
| array · solo-espacios → no-publica | 1 | `business.settings.bccEmail · solo-espacios` | no-publica: Could not initialize provider «…». «…» will not be able to process fonts provided by this provider. TypeErro |
| array · numero → no-publica | 1 | `business.settings.bccEmail · numero` | no-publica: Could not initialize provider «…». «…» will not be able to process fonts provided by this provider. TypeErro |
| array · correo-largo → no-publica | 1 | `business.settings.bccEmail · correo-largo` | no-publica: sh: 1: astro: not found |
| array · solo-invisible → no-publica | 1 | `business.settings.bccEmail · solo-invisible` | no-publica: sh: 1: astro: not found |
| boolean · vaciar → no-publica | 1 | `business.settings.resendToCompany · vaciar` | no-publica: sh: 1: astro: not found |
| array · palabra-sin-espacios → no-publica | 1 | `business.settings.bccEmail · palabra-sin-espacios` | no-publica: Could not initialize provider «…». «…» will not be able to process fonts provided by this provider. TypeErro |
| array · pegado-de-word → no-publica | 1 | `business.settings.bccEmail · pegado-de-word` | no-publica: Could not initialize provider «…». «…» will not be able to process fonts provided by this provider. TypeErro |
| array · codigo-html → no-publica | 1 | `business.settings.bccEmail · codigo-html` | no-publica: Could not initialize provider «…». «…» will not be able to process fonts provided by this provider. TypeErro |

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
| array · larguisimo → no-publica | 1 |
| array · solo-espacios → no-publica | 1 |
| array · numero → no-publica | 1 |
| array · nulo → no-publica | 1 |
| array · correo-largo → no-publica | 1 |
| array · solo-invisible → no-publica | 1 |
| boolean · vaciar → no-publica | 1 |
| boolean · texto → no-publica | 1 |
| array · palabra-sin-espacios → no-publica | 1 |
| array · pegado-de-word → no-publica | 1 |
| array · codigo-html → no-publica | 1 |

## Fallos distintos

### no-publica: Could not initialize provider «…». «…» will not be able to process fonts provided by this provider. TypeError:

- Lo provocan 7 cambios, en 1 campos. Tipos de cambio: larguisimo, solo-espacios, numero, nulo, palabra-sin-espacios, pegado-de-word, codigo-html.
- Ejemplo: `business.settings.bccEmail · larguisimo` (pega un texto de 400 letras). Detalle: } Could not fetch from `https://api.fontsource.org/v1/fonts`. Will retry in `1000ms`. `3` retries left. Could not fetch from `https://api.fontsource.org/v1/fonts`. Will retry in `1000ms`. `2` retries left.

### no-publica: ! Invalid URL

- Lo provocan 6 cambios, en 1 campos. Tipos de cambio: solo-espacios, larguisimo, correo-largo, codigo-html, pegado-de-word, solo-invisible.
- Ejemplo: `business.site · solo-espacios` (escribe solo espacios). Detalle: [config] Astro found issue(s) with your configuration:  ! Invalid URL

### no-publica: sh: 1: astro: not found

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: correo-largo, solo-invisible, vaciar, texto.
- Ejemplo: `business.settings.bccEmail · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: > astro build  sh: 1: astro: not found
- Campos: `business.settings.bccEmail`, `business.settings.resendToCompany`

### no-publica: ! site: Expected type "string", received "object"

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: nulo.
- Ejemplo: `business.site · nulo` (el campo queda guardado como «null»). Detalle: [config] Astro found issue(s) with your configuration:  ! site: Expected type "string", received "object"

### no-publica: ! site: Expected type "string", received "number"

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `business.site · numero` (escribe solo un número (2026) y se guarda como número). Detalle: [config] Astro found issue(s) with your configuration:  ! site: Expected type "string", received "number"

### no-publica: Invalid URL

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.site · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle:   Stack trace:     at new URL (node:internal/url:818:25)     at renderEndpoint (file:///home/user/tfm/resultados/tmp/astro-boilerplate-con-reglas/trabajo-2/dist/server/.prerender/chunks/sequence_COUj1cpr.mjs:3351:31)

### no-publica: Cannot destructure property «…» of «…» as it is undefined.

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.contact · vaciar` (deja todo el bloque vacío). Detalle:     at async Object.getComponentByRoute (file:///home/user/tfm/resultados/tmp/astro-boilerplate-con-reglas/trabajo-2/dist/server/.prerender/prerender-entry.BDm8j66y.mjs:97:10)     at async handleMiddleware (file:///home/user/tfm/resultados/tmp/astro-boilerplate-con-reglas/trabajo-2/dist/server/.prer

### no-publica: Cannot read properties of undefined (reading «…»)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `business.contact.tel · vaciar` (deja todo el bloque vacío). Detalle:     at async Object.getComponentByRoute (file:///home/user/tfm/resultados/tmp/astro-boilerplate-con-reglas/trabajo-2/dist/server/.prerender/prerender-entry.hlzYwArR.mjs:97:10)     at async handleMiddleware (file:///home/user/tfm/resultados/tmp/astro-boilerplate-con-reglas/trabajo-2/dist/server/.prer

## Límites que habría que poner en el panel (propuesta automática)

- `business.site`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word; solo-invisible
- `business.contact`: obligatorio
- `business.contact.tel`: obligatorio
- `business.settings.bccEmail`: poner un máximo de letras; no aceptar solo espacios; guardar siempre como texto; obligatorio; cortar palabras largas o poner máximo de letras; solo-invisible; pegado-de-word; no aceptar código HTML
- `business.settings.resendToCompany`: obligatorio; solo números
