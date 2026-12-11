# Cliente Torpe · Kit web para federaciones (rivera-ernesto, MIT) · federacion-kit-aprendido

- Fecha: 2026-12-11 05:08 (UTC)
- Campos del panel probados: 35
- Cambios raros probados: 17 (17 realistas con Pages CMS)
- Cambios que rompen algo: **5** (5 realistas)
- Cambios que paran la publicación entera: **0**
- Fallos distintos (firmas): **1** → frenado: 1
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **2**
- Tiempo: 1.5 min
- De ellos, con cambios que el panel deja guardar (realistas): **2**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · aprendido-2 → frenado | 4 | `cacaoteros-del-bosque.contacto.whatsapp · aprendido-2` | frenado: … |
| number · aprendido-1 → frenado | 1 | `cacaoteros-del-bosque.familias · aprendido-1` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · aprendido-2 → frenado | 4 |
| number · aprendido-1 → frenado | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 5 cambios, en 5 campos. Tipos de cambio: aprendido-1, aprendido-2.
- Ejemplo: `cacaoteros-del-bosque.familias · aprendido-1` (pone lo que frenó el Guardián en Mairie d'Ajat (k1n0b0n, MIT): 5.5). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit-aprendido/trabajo-1/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit-aprendido/trabajo-1/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `cacaoteros-del-bosque.familias`, `cacaoteros-del-bosque.contacto.whatsapp`, `cacaoteros-del-bosque.contacto.email`, `cacaoteros-del-bosque.contacto.canales[0].url`, `galeria.items[0].video`

## Límites que habría que poner en el panel (propuesta automática)

- `cacaoteros-del-bosque.familias`: aprendido-1
- `cacaoteros-del-bosque.contacto.whatsapp`: aprendido-2
- `cacaoteros-del-bosque.contacto.email`: aprendido-2
- `cacaoteros-del-bosque.contacto.canales[0].url`: aprendido-2
- `galeria.items[0].video`: aprendido-2
