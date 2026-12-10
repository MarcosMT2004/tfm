# Cliente Torpe · Kit web para federaciones (rivera-ernesto, MIT) · prueba-banco

- Fecha: 2026-12-10 23:03 (UTC)
- Campos del panel probados: 35
- Cambios raros probados: 7 (4 realistas con Pages CMS)
- Cambios que rompen algo: **7** (4 realistas)
- Cambios que paran la publicación entera: **0**
- Fallos distintos (firmas): **1** → frenado: 1
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **7**
- Tiempo: 0.9 min
- De ellos, con cambios que el panel deja guardar (realistas): **4**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · solo-espacios → frenado | 1 | `cacaoteros-del-bosque.contacto.whatsapp · solo-espacios` | frenado: … |
| string · larguisimo → frenado | 1 | `cacaoteros-del-bosque.contacto.whatsapp · larguisimo` | frenado: … |
| string · palabra-sin-espacios → frenado | 1 | `cacaoteros-del-bosque.contacto.whatsapp · palabra-sin-espacios` | frenado: … |
| string · codigo-html → frenado | 1 | `cacaoteros-del-bosque.contacto.whatsapp · codigo-html` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · solo-espacios → frenado | 1 |
| string · numero → frenado | 1 |
| string · nulo → frenado | 1 |
| string · vaciar → frenado | 1 |
| string · larguisimo → frenado | 1 |
| string · palabra-sin-espacios → frenado | 1 |
| string · codigo-html → frenado | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 7 cambios, en 1 campos. Tipos de cambio: solo-espacios, numero, nulo, vaciar, larguisimo, palabra-sin-espacios, codigo-html.
- Ejemplo: `cacaoteros-del-bosque.contacto.whatsapp · solo-espacios` (escribe solo espacios). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/prueba-banco/trabajo-3/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/prueba-banco/trabajo-3/node_modules/astro/dist/content/loaders/glob.js:230:6)

## Límites que habría que poner en el panel (propuesta automática)

- `cacaoteros-del-bosque.contacto.whatsapp`: no aceptar solo espacios; guardar siempre como texto; obligatorio; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
