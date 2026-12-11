# Cliente Torpe · Kit web para federaciones (rivera-ernesto, MIT) · federacion-kit-azar-1

- Fecha: 2026-12-11 06:01 (UTC)
- Campos del panel probados: 35
- Cambios raros probados: 220 (48 realistas con Pages CMS)
- Cambios que rompen algo: **160** (17 realistas)
- Cambios que paran la publicación entera: **2**
- Fallos distintos (firmas): **4** → frenado: 1, no-publica: 1, se-sale: 2
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **50**
- Tiempo: 3.1 min
- De ellos, con cambios que el panel deja guardar (realistas): **7**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · azar-texto-corto → frenado | 4 | `cacaoteros-del-bosque.contacto.whatsapp · azar-texto-corto #42` | frenado: … |
| string · azar-texto-largo → frenado | 3 | `cacaoteros-del-bosque.contacto.canales[0].url · azar-texto-largo #23` | frenado: … |
| object · azar-borrar → frenado | 1 | `galeria.items · azar-borrar #5` | frenado: … |
| string · azar-texto-largo → se-sale | 1 | `cacaoteros-del-bosque.capacidad · azar-texto-largo #1` | se-sale: directorio/* en movil (a) |
| number · azar-entero → frenado | 1 | `cacaoteros-del-bosque.familias · azar-entero #26` | frenado: … |
| string · azar-vacio → frenado | 1 | `galeria.items[0].video · azar-vacio #55` | frenado: … |
| string · azar-borrar → frenado | 1 | `cacaoteros-del-bosque.contacto.canales[0].nombre · azar-borrar #179` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · azar-nulo → frenado | 9 |
| string · azar-entero → frenado | 8 |
| string · azar-borrar → frenado | 8 |
| string · azar-lista-vacia → frenado | 8 |
| string · azar-si-no → frenado | 7 |
| string · azar-decimal → frenado | 6 |
| string · azar-texto-corto → frenado | 5 |
| string · azar-texto-largo → frenado | 4 |
| object · azar-texto-largo → frenado | 3 |
| select · azar-texto-largo → frenado | 3 |
| select · azar-si-no → frenado | 3 |
| select · azar-texto-corto → frenado | 2 |
| image · azar-entero → frenado | 2 |
| object · azar-borrar → frenado | 2 |
| text · azar-entero → frenado | 2 |
| object · azar-vacio → frenado | 2 |
| number · azar-si-no → frenado | 2 |
| number · azar-borrar → frenado | 2 |
| image · azar-decimal → frenado | 2 |
| image · azar-nulo → frenado | 2 |
| number · azar-texto-largo → frenado | 2 |
| object · azar-nulo → frenado | 2 |
| image · azar-si-no → frenado | 2 |
| object · azar-texto-corto → frenado | 1 |
| string · azar-texto-largo → se-sale | 1 |
| reference · azar-borrar → frenado | 1 |
| number · azar-vacio → frenado | 1 |
| reference · azar-vacio → no-publica | 1 |
| number · azar-entero → frenado | 1 |
| text · azar-decimal → frenado | 1 |
| object · azar-si-no → frenado | 1 |
| select · azar-decimal → frenado | 1 |
| date · azar-texto-corto → frenado | 1 |
| text · azar-si-no → frenado | 1 |
| date · azar-texto-largo → frenado | 1 |
| string · azar-vacio → frenado | 1 |
| select · azar-lista-vacia → frenado | 1 |
| reference · azar-nulo → frenado | 1 |
| number · azar-lista-vacia → frenado | 1 |
| date · azar-lista-vacia → frenado | 1 |
| image · azar-texto-largo → frenado | 1 |
| select · azar-borrar → frenado | 1 |
| number · azar-texto-corto → frenado | 1 |
| text · azar-borrar → frenado | 1 |
| reference · azar-si-no → frenado | 1 |
| object · azar-decimal → frenado | 1 |
| image · azar-lista-vacia → frenado | 1 |
| select · azar-entero → frenado | 1 |
| reference · azar-entero → frenado | 1 |
| image · azar-texto-corto → frenado | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 155 cambios, en 32 campos. Tipos de cambio: azar-decimal, azar-texto-corto, azar-entero, azar-borrar, azar-vacio, azar-texto-largo, azar-lista-vacia, azar-si-no, azar-nulo.
- Ejemplo: `galeria.items[0].video · azar-decimal #3` (valor al azar). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit-azar-1/trabajo-3/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit-azar-1/trabajo-3/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `galeria.items[0].video`, `aceite-de-castana.disponibilidad`, `galeria.items[0].imagen`, `aceite-de-castana.temporada`, `galeria.items`, `cacaoteros-del-bosque.descripcion`, `cacaoteros-del-bosque.sigla`, `aceite-de-castana.organizacion`, `cacaoteros-del-bosque.lat`, `cacaoteros-del-bosque.contacto`, `cacaoteros-del-bosque.contacto.canales`, `cacaoteros-del-bosque.nombre`…

### no-publica: Producto «…»: la organización «…» no existe en src…

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: azar-vacio.
- Ejemplo: `aceite-de-castana.organizacion · azar-vacio #13` (valor al azar). Detalle:     at async #getPathsForRoute (file:///home/user/tfm/resultados/tmp/federacion-kit-azar-1/trabajo-0/node_modules/astro/dist/runtime/prerender/static-paths.js:81:23)     at async generatePages (file:///home/user/tfm/resultados/tmp/federacion-kit-azar-1/trabajo-0/node_modules/astro/dist/core/build/ge

### se-sale: directorio/* en movil (a)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `cacaoteros-del-bosque.capacidad · azar-texto-largo #1` (valor al azar). Detalle: 51px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Leaflet»

### se-sale: directorio/* en movil (h3)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `cacaoteros-del-bosque.capacidad · azar-texto-largo #101` (valor al azar). Detalle: 374px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Ubicación»

## Límites que habría que poner en el panel (propuesta automática)

- `galeria.items[0].video`: azar-decimal; azar-vacio; azar-entero; azar-texto-corto; azar-texto-largo
- `aceite-de-castana.disponibilidad`: azar-texto-corto; azar-texto-largo; azar-decimal; azar-si-no; azar-lista-vacia; azar-borrar
- `galeria.items[0].imagen`: azar-entero; azar-nulo; azar-decimal
- `aceite-de-castana.temporada`: azar-decimal; azar-entero; azar-lista-vacia; azar-nulo
- `galeria.items`: azar-texto-corto; azar-borrar; azar-texto-largo; azar-nulo
- `cacaoteros-del-bosque.descripcion`: azar-entero; azar-decimal; azar-si-no; azar-borrar
- `cacaoteros-del-bosque.capacidad`: azar-texto-largo; azar-decimal; azar-si-no; azar-entero
- `cacaoteros-del-bosque.sigla`: azar-borrar; azar-nulo; azar-si-no; azar-lista-vacia
- `aceite-de-castana.organizacion`: azar-borrar; azar-vacio; azar-nulo; azar-si-no; azar-entero
- `cacaoteros-del-bosque.lat`: azar-vacio; azar-si-no; azar-borrar; azar-texto-largo; azar-lista-vacia
- `cacaoteros-del-bosque.contacto`: azar-vacio; azar-si-no; azar-nulo; azar-texto-largo; azar-decimal; azar-borrar
- `cacaoteros-del-bosque.contacto.canales`: azar-texto-largo; azar-vacio
- `cacaoteros-del-bosque.nombre`: azar-lista-vacia; azar-entero; azar-nulo
- `cacaoteros-del-bosque.contacto.whatsapp`: azar-decimal; azar-texto-corto; azar-si-no; azar-borrar
- `cacaoteros-del-bosque.contacto.canales[0].url`: azar-texto-largo; azar-nulo; azar-texto-corto; azar-si-no
- `cacaoteros-del-bosque.familias`: azar-entero; azar-borrar
- `aceite-de-castana.presentaciones`: azar-texto-corto; azar-decimal; azar-texto-largo; azar-nulo
- `aceite-de-castana.categoria`: azar-texto-largo; azar-si-no
- `busqueda-de-compradores-de-cacao.titulo`: azar-lista-vacia; azar-entero; azar-borrar
- `busqueda-de-compradores-de-cacao.fecha`: azar-texto-corto; azar-texto-largo; azar-lista-vacia
- `cacaoteros-del-bosque.departamento`: azar-nulo; azar-lista-vacia; azar-si-no; azar-entero; azar-borrar
- `cacaoteros-del-bosque.contacto.canales[0].nombre`: azar-nulo; azar-borrar
- `cacaoteros-del-bosque.municipio`: azar-borrar; azar-si-no; azar-lista-vacia; azar-nulo
- `cacaoteros-del-bosque.lon`: azar-si-no; azar-texto-largo; azar-texto-corto
- `cacaoteros-del-bosque.contacto.email`: azar-lista-vacia; azar-texto-corto; azar-texto-largo; azar-si-no; azar-borrar
- `cacaoteros-del-bosque.fotos`: azar-decimal; azar-texto-largo; azar-texto-corto
- `aceite-de-castana.foto`: azar-nulo; azar-entero; azar-lista-vacia; azar-si-no
- `busqueda-de-compradores-de-cacao.tipo`: azar-texto-largo; azar-texto-corto; azar-entero; azar-si-no
- `busqueda-de-compradores-de-cacao.resumen`: azar-entero
- `aceite-de-castana.nombre`: azar-nulo; azar-entero; azar-lista-vacia
- `galeria.items[0].descripcion`: azar-decimal; azar-entero; azar-borrar
- `busqueda-de-compradores-de-cacao.foto`: azar-si-no
