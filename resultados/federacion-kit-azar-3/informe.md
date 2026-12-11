# Cliente Torpe · Kit web para federaciones (rivera-ernesto, MIT) · federacion-kit-azar-3

- Fecha: 2026-12-11 06:08 (UTC)
- Campos del panel probados: 35
- Cambios raros probados: 220 (39 realistas con Pages CMS)
- Cambios que rompen algo: **171** (17 realistas)
- Cambios que paran la publicación entera: **1**
- Fallos distintos (firmas): **9** → frenado: 1, no-publica: 1, se-sale: 7
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **56**
- Tiempo: 3.2 min
- De ellos, con cambios que el panel deja guardar (realistas): **9**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · azar-texto-largo → se-sale | 3 | `aceite-de-castana.temporada · azar-texto-largo #96` | se-sale: catalogo/* en movil (p.note) |
| number · azar-decimal → frenado | 2 | `cacaoteros-del-bosque.lon · azar-decimal #94` | frenado: … |
| string · azar-texto-corto → frenado | 2 | `cacaoteros-del-bosque.contacto.canales[0].url · azar-texto-corto #106` | frenado: … |
| number · azar-entero → frenado | 2 | `cacaoteros-del-bosque.lat · azar-entero #199` | frenado: … |
| object · azar-borrar → frenado | 1 | `galeria.items · azar-borrar #112` | frenado: … |
| string · azar-texto-largo → frenado | 1 | `cacaoteros-del-bosque.contacto.whatsapp · azar-texto-largo #142` | frenado: … |
| string · azar-borrar → frenado | 1 | `cacaoteros-del-bosque.contacto.canales[0].url · azar-borrar #145` | frenado: … |
| rich-text · azar-texto-largo → se-sale | 1 | `cacaoteros-del-bosque.body · azar-texto-largo #144` | se-sale: directorio/* en movil (h3) |
| string · azar-vacio → frenado | 1 | `cacaoteros-del-bosque.contacto.canales[0].url · azar-vacio #209` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · azar-nulo → frenado | 9 |
| string · azar-decimal → frenado | 8 |
| string · azar-entero → frenado | 6 |
| string · azar-lista-vacia → frenado | 6 |
| string · azar-si-no → frenado | 6 |
| string · azar-borrar → frenado | 6 |
| image · azar-si-no → frenado | 4 |
| string · azar-vacio → frenado | 4 |
| select · azar-entero → frenado | 3 |
| string · azar-texto-largo → se-sale | 3 |
| image · azar-entero → frenado | 2 |
| object · azar-si-no → frenado | 2 |
| object · azar-decimal → frenado | 2 |
| number · azar-texto-largo → frenado | 2 |
| image · azar-nulo → frenado | 2 |
| number · azar-texto-corto → frenado | 2 |
| select · azar-nulo → frenado | 2 |
| select · azar-borrar → frenado | 2 |
| number · azar-si-no → frenado | 2 |
| text · azar-entero → frenado | 2 |
| select · azar-vacio → frenado | 2 |
| number · azar-lista-vacia → frenado | 2 |
| number · azar-decimal → frenado | 2 |
| string · azar-texto-corto → frenado | 2 |
| select · azar-decimal → frenado | 2 |
| object · azar-nulo → frenado | 2 |
| object · azar-texto-largo → frenado | 2 |
| image · azar-decimal → frenado | 2 |
| object · azar-texto-corto → frenado | 2 |
| number · azar-entero → frenado | 2 |
| select · azar-texto-corto → frenado | 1 |
| object · azar-entero → frenado | 1 |
| reference · azar-si-no → frenado | 1 |
| date · azar-texto-corto → frenado | 1 |
| image · azar-lista-vacia → frenado | 1 |
| number · azar-vacio → frenado | 1 |
| select · azar-texto-largo → frenado | 1 |
| text · azar-decimal → frenado | 1 |
| date · azar-borrar → frenado | 1 |
| object · azar-vacio → frenado | 1 |
| date · azar-texto-largo → frenado | 1 |
| number · azar-borrar → frenado | 1 |
| reference · azar-lista-vacia → frenado | 1 |
| reference · azar-vacio → no-publica | 1 |
| image · azar-texto-largo → frenado | 1 |
| text · azar-si-no → frenado | 1 |
| date · azar-lista-vacia → frenado | 1 |
| object · azar-borrar → frenado | 1 |
| select · azar-si-no → frenado | 1 |
| string · azar-texto-largo → frenado | 1 |
| rich-text · azar-texto-largo → se-sale | 1 |
| text · azar-lista-vacia → frenado | 1 |
| reference · azar-nulo → frenado | 1 |
| select · azar-lista-vacia → frenado | 1 |
| text · azar-nulo → frenado | 1 |
| reference · azar-entero → frenado | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 166 cambios, en 31 campos. Tipos de cambio: azar-entero, azar-texto-corto, azar-si-no, azar-nulo, azar-decimal, azar-texto-largo, azar-lista-vacia, azar-vacio, azar-borrar.
- Ejemplo: `aceite-de-castana.foto · azar-entero #4` (valor al azar). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit-azar-3/trabajo-3/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit-azar-3/trabajo-3/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `aceite-de-castana.foto`, `aceite-de-castana.categoria`, `cacaoteros-del-bosque.contacto.canales`, `cacaoteros-del-bosque.contacto.canales[0].nombre`, `aceite-de-castana.organizacion`, `galeria.items[0].video`, `busqueda-de-compradores-de-cacao.fecha`, `cacaoteros-del-bosque.contacto.email`, `galeria.items[0].descripcion`, `cacaoteros-del-bosque.contacto.whatsapp`, `aceite-de-castana.temporada`, `cacaoteros-del-bosque.lat`…

### no-publica: Producto «…»: la organización «…» no existe en src…

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-vacio.
- Ejemplo: `aceite-de-castana.organizacion · azar-vacio #87` (valor al azar). Detalle:     at async #getPathsForRoute (file:///home/user/tfm/resultados/tmp/federacion-kit-azar-3/trabajo-1/node_modules/astro/dist/runtime/prerender/static-paths.js:81:23)     at async generatePages (file:///home/user/tfm/resultados/tmp/federacion-kit-azar-3/trabajo-1/node_modules/astro/dist/core/build/ge

### se-sale: catalogo/* en movil (p.note)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.temporada · azar-texto-largo #96` (valor al azar). Detalle: 557px fuera de la pantalla · catalogo/aceite-de-castana/index.html · «Contacto de la asociación: +59170000012. Si prefieres hablar con la federación, »

### se-sale: index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.nombre · azar-texto-largo #92` (valor al azar). Detalle: 447px fuera de la pantalla · index.html · «4TRPZí09lñg!Zq3=Ucañv%CVZJv_d#¡Te5d.Pq)8aF8SñA9iRíDgDJá 9%ágKisV.G#Az4( €uybUUL<»

### se-sale: catalogo/* en movil (span)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.nombre · azar-texto-largo #92` (valor al azar). Detalle: 308px fuera de la pantalla · catalogo/aceite-de-castana/index.html · «4TRPZí09lñg!Zq3=Ucañv%CVZJv_d#¡Te5d.Pq)8aF8SñA9iRíDgDJá 9%ágKisV.G#Az4( €uybUUL<»

### se-sale: catalogo/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.nombre · azar-texto-largo #92` (valor al azar). Detalle: 447px fuera de la pantalla · catalogo/index.html · «4TRPZí09lñg!Zq3=Ucañv%CVZJv_d#¡Te5d.Pq)8aF8SñA9iRíDgDJá 9%ágKisV.G#Az4( €uybUUL<»

### se-sale: directorio/* en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.nombre · azar-texto-largo #92` (valor al azar). Detalle: 447px fuera de la pantalla · directorio/castanal-del-norte/index.html · «4TRPZí09lñg!Zq3=Ucañv%CVZJv_d#¡Te5d.Pq)8aF8SñA9iRíDgDJá 9%ágKisV.G#Az4( €uybUUL<»

### se-sale: directorio/* en movil (a.btn)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `cacaoteros-del-bosque.sigla · azar-texto-largo #138` (valor al azar). Detalle: 291px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Cómo llegar a i>Zá5#k9W(k gzóh!xpkj?híjó¡LBóté nv:S9Hú¡:0NíZcPlI/3zGhE1qó'86y=0/»

### se-sale: directorio/* en movil (h3)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `cacaoteros-del-bosque.body · azar-texto-largo #144` (valor al azar). Detalle: 355px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Ubicación»

## Límites que habría que poner en el panel (propuesta automática)

- `aceite-de-castana.foto`: azar-entero; azar-si-no; azar-nulo
- `aceite-de-castana.categoria`: azar-texto-corto; azar-entero; azar-borrar; azar-vacio; azar-decimal
- `cacaoteros-del-bosque.contacto.canales`: azar-entero; azar-si-no; azar-decimal; azar-nulo; azar-texto-corto
- `cacaoteros-del-bosque.contacto.canales[0].nombre`: azar-entero
- `aceite-de-castana.organizacion`: azar-si-no; azar-lista-vacia; azar-vacio; azar-nulo; azar-entero
- `galeria.items[0].video`: azar-nulo; azar-lista-vacia; azar-si-no; azar-decimal
- `busqueda-de-compradores-de-cacao.fecha`: azar-texto-corto; azar-borrar; azar-texto-largo; azar-lista-vacia
- `cacaoteros-del-bosque.contacto.email`: azar-entero; azar-si-no; azar-borrar; azar-nulo; azar-decimal; azar-texto-corto; azar-vacio
- `galeria.items[0].descripcion`: azar-decimal; azar-nulo
- `cacaoteros-del-bosque.contacto.whatsapp`: azar-decimal; azar-nulo; azar-vacio; azar-borrar; azar-texto-largo
- `aceite-de-castana.temporada`: azar-entero; azar-nulo; azar-texto-largo
- `cacaoteros-del-bosque.lat`: azar-texto-largo; azar-vacio; azar-borrar; azar-lista-vacia; azar-texto-corto; azar-entero; azar-si-no
- `cacaoteros-del-bosque.municipio`: azar-nulo; azar-borrar
- `busqueda-de-compradores-de-cacao.foto`: azar-nulo; azar-si-no; azar-lista-vacia
- `cacaoteros-del-bosque.capacidad`: azar-lista-vacia; azar-nulo; azar-decimal
- `galeria.items`: azar-si-no; azar-borrar; azar-texto-largo; azar-nulo
- `cacaoteros-del-bosque.lon`: azar-texto-corto; azar-decimal; azar-lista-vacia; azar-entero
- `busqueda-de-compradores-de-cacao.titulo`: azar-entero; azar-si-no
- `busqueda-de-compradores-de-cacao.tipo`: azar-nulo; azar-borrar; azar-texto-largo; azar-si-no; azar-decimal; azar-entero; azar-lista-vacia
- `cacaoteros-del-bosque.familias`: azar-si-no; azar-texto-largo; azar-decimal
- `busqueda-de-compradores-de-cacao.resumen`: azar-decimal; azar-entero
- `cacaoteros-del-bosque.nombre`: azar-nulo; azar-entero; azar-decimal; azar-si-no; azar-lista-vacia
- `cacaoteros-del-bosque.contacto`: azar-decimal; azar-vacio; azar-texto-largo; azar-texto-corto
- `cacaoteros-del-bosque.sigla`: azar-borrar; azar-lista-vacia; azar-si-no; azar-decimal; azar-texto-largo
- `aceite-de-castana.nombre`: azar-si-no; azar-texto-largo; azar-lista-vacia; azar-borrar; azar-entero
- `aceite-de-castana.presentaciones`: azar-nulo; azar-vacio; azar-decimal
- `cacaoteros-del-bosque.fotos`: azar-si-no; azar-texto-largo; azar-decimal
- `galeria.items[0].imagen`: azar-entero; azar-si-no; azar-decimal
- `cacaoteros-del-bosque.contacto.canales[0].url`: azar-texto-corto; azar-borrar; azar-lista-vacia; azar-vacio
- `cacaoteros-del-bosque.descripcion`: azar-si-no; azar-lista-vacia; azar-entero; azar-nulo
- `cacaoteros-del-bosque.body`: azar-texto-largo
- `aceite-de-castana.disponibilidad`: azar-entero; azar-nulo; azar-vacio
