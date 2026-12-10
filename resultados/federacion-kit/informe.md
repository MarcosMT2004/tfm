# Cliente Torpe · Kit web para federaciones (rivera-ernesto, MIT) · federacion-kit

- Fecha: 2026-12-10 21:55 (UTC)
- Campos del panel probados: 35
- Cambios raros probados: 7 (5 realistas con Pages CMS)
- Cambios que rompen algo: **3** (1 realistas)
- Cambios que paran la publicación entera: **3**
- Fallos distintos (firmas): **1** → no-publica: 1
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **3**
- Tiempo: 0.8 min

## Fallos por causa

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · numero → no-publica | 1 |
| string · nulo → no-publica | 1 |
| string · vaciar → no-publica | 1 |

## Fallos distintos

### no-publica: [InvalidContentEntryDataError] noticias → busqueda-de-compradores-de-cacao data does not match collection sche

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: numero, nulo, vaciar.
- Ejemplo: `busqueda-de-compradores-de-cacao.titulo · numero` (escribe solo un número (2026) y se guarda como número). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-2/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-2/node_modules/astro/dist/content/loaders/glob.js:230:6)

## Límites que habría que poner en el panel (propuesta automática)

- `busqueda-de-compradores-de-cacao.titulo`: guardar siempre como texto; obligatorio
