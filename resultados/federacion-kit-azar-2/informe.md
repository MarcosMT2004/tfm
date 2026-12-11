# Cliente Torpe · Kit web para federaciones (rivera-ernesto, MIT) · federacion-kit-azar-2

- Fecha: 2026-12-11 06:04 (UTC)
- Campos del panel probados: 35
- Cambios raros probados: 220 (55 realistas con Pages CMS)
- Cambios que rompen algo: **168** (24 realistas)
- Cambios que paran la publicación entera: **3**
- Fallos distintos (firmas): **11** → frenado: 1, no-publica: 1, se-sale: 9
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **56**
- Tiempo: 3.3 min
- De ellos, con cambios que el panel deja guardar (realistas): **8**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · azar-texto-largo → se-sale | 7 | `aceite-de-castana.nombre · azar-texto-largo #5` | se-sale: index.html en movil (a) |
| number · azar-entero → frenado | 2 | `cacaoteros-del-bosque.lon · azar-entero #20` | frenado: … |
| rich-text · azar-texto-largo → se-sale | 2 | `cacaoteros-del-bosque.body · azar-texto-largo #27` | se-sale: directorio/* en movil (a) |
| number · azar-decimal → frenado | 2 | `cacaoteros-del-bosque.lat · azar-decimal #53` | frenado: … |
| string · azar-vacio → frenado | 2 | `cacaoteros-del-bosque.contacto.canales[0].url · azar-vacio #110` | frenado: … |
| string · azar-texto-largo → frenado | 1 | `cacaoteros-del-bosque.contacto.email · azar-texto-largo #55` | frenado: … |
| string · azar-texto-corto → frenado | 1 | `cacaoteros-del-bosque.contacto.whatsapp · azar-texto-corto #72` | frenado: … |
| string · azar-borrar → frenado | 1 | `cacaoteros-del-bosque.contacto.canales[0].nombre · azar-borrar #106` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · azar-entero → frenado | 9 |
| string · azar-texto-largo → se-sale | 7 |
| string · azar-si-no → frenado | 7 |
| string · azar-borrar → frenado | 6 |
| string · azar-decimal → frenado | 6 |
| string · azar-nulo → frenado | 5 |
| string · azar-lista-vacia → frenado | 5 |
| string · azar-vacio → frenado | 4 |
| select · azar-borrar → frenado | 3 |
| image · azar-si-no → frenado | 3 |
| image · azar-lista-vacia → frenado | 3 |
| object · azar-vacio → frenado | 3 |
| number · azar-borrar → frenado | 3 |
| image · azar-decimal → frenado | 3 |
| select · azar-texto-largo → frenado | 2 |
| object · azar-texto-largo → frenado | 2 |
| select · azar-vacio → frenado | 2 |
| number · azar-texto-largo → frenado | 2 |
| number · azar-texto-corto → frenado | 2 |
| number · azar-entero → frenado | 2 |
| number · azar-si-no → frenado | 2 |
| rich-text · azar-texto-largo → se-sale | 2 |
| object · azar-si-no → frenado | 2 |
| object · azar-nulo → frenado | 2 |
| image · azar-entero → frenado | 2 |
| number · azar-decimal → frenado | 2 |
| number · azar-lista-vacia → frenado | 2 |
| text · azar-nulo → frenado | 2 |
| object · azar-texto-corto → frenado | 2 |
| select · azar-lista-vacia → frenado | 2 |
| reference · azar-entero → frenado | 1 |
| reference · azar-texto-largo → no-publica | 1 |
| object · azar-borrar → frenado | 1 |
| select · azar-texto-corto → frenado | 1 |
| select · azar-decimal → frenado | 1 |
| text · azar-decimal → frenado | 1 |
| select · azar-nulo → frenado | 1 |
| date · azar-texto-largo → frenado | 1 |
| string · azar-texto-largo → frenado | 1 |
| string · azar-texto-corto → frenado | 1 |
| reference · azar-nulo → frenado | 1 |
| image · azar-texto-largo → frenado | 1 |
| date · azar-lista-vacia → frenado | 1 |
| reference · azar-texto-corto → no-publica | 1 |
| text · azar-si-no → frenado | 1 |
| select · azar-entero → frenado | 1 |
| object · azar-lista-vacia → frenado | 1 |
| text · azar-lista-vacia → frenado | 1 |
| number · azar-nulo → frenado | 1 |
| reference · azar-borrar → frenado | 1 |
| number · azar-vacio → frenado | 1 |
| reference · azar-vacio → no-publica | 1 |
| date · azar-texto-corto → frenado | 1 |
| select · azar-si-no → frenado | 1 |
| object · azar-entero → frenado | 1 |
| object · azar-decimal → frenado | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 153 cambios, en 32 campos. Tipos de cambio: azar-texto-largo, azar-entero, azar-borrar, azar-vacio, azar-texto-corto, azar-decimal, azar-si-no, azar-nulo, azar-lista-vacia.
- Ejemplo: `busqueda-de-compradores-de-cacao.tipo · azar-texto-largo #3` (valor al azar). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit-azar-2/trabajo-3/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit-azar-2/trabajo-3/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `busqueda-de-compradores-de-cacao.tipo`, `aceite-de-castana.temporada`, `aceite-de-castana.disponibilidad`, `aceite-de-castana.organizacion`, `aceite-de-castana.nombre`, `galeria.items`, `cacaoteros-del-bosque.contacto`, `aceite-de-castana.categoria`, `cacaoteros-del-bosque.lon`, `cacaoteros-del-bosque.familias`, `galeria.items[0].descripcion`, `cacaoteros-del-bosque.lat`…

### no-publica: Producto «…»: la organización «…» no existe en src…

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: azar-texto-largo, azar-texto-corto, azar-vacio.
- Ejemplo: `aceite-de-castana.organizacion · azar-texto-largo #7` (valor al azar). Detalle:     at async #getPathsForRoute (file:///home/user/tfm/resultados/tmp/federacion-kit-azar-2/trabajo-3/node_modules/astro/dist/runtime/prerender/static-paths.js:81:23)     at async generatePages (file:///home/user/tfm/resultados/tmp/federacion-kit-azar-2/trabajo-3/node_modules/astro/dist/core/build/ge

### se-sale: directorio/* en movil (a)

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.nombre · azar-texto-largo #5` (valor al azar). Detalle: 239px fuera de la pantalla · directorio/castanal-del-norte/index.html · «Gd&ZR€F >qapVM:a9sN/wo:lk-A!WíóoíRá('Af8oó€0 óIb,X?4ToN%! u1¡r.NcsM¿¡IE99BúJq?4t»
- Campos: `aceite-de-castana.nombre`, `cacaoteros-del-bosque.body`, `cacaoteros-del-bosque.contacto.canales[0].nombre`, `cacaoteros-del-bosque.municipio`

### se-sale: catalogo/* en movil (p.note)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.body · azar-texto-largo #32` (valor al azar). Detalle: 355px fuera de la pantalla · catalogo/aceite-de-castana/index.html · «Contacto de la asociación: +59170000012. Si prefieres hablar con la federación, »
- Campos: `aceite-de-castana.body`, `aceite-de-castana.temporada`

### se-sale: index.html en movil (a)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.nombre · azar-texto-largo #5` (valor al azar). Detalle: 239px fuera de la pantalla · index.html · «Gd&ZR€F >qapVM:a9sN/wo:lk-A!WíóoíRá('Af8oó€0 óIb,X?4ToN%! u1¡r.NcsM¿¡IE99BúJq?4t»
- Campos: `aceite-de-castana.nombre`, `busqueda-de-compradores-de-cacao.titulo`

### se-sale: directorio/* en movil (h3)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `cacaoteros-del-bosque.departamento · azar-texto-largo #154` (valor al azar). Detalle: 641px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Ubicación»
- Campos: `cacaoteros-del-bosque.departamento`, `cacaoteros-del-bosque.body`

### se-sale: catalogo/* en movil (span)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.nombre · azar-texto-largo #5` (valor al azar). Detalle: 133px fuera de la pantalla · catalogo/aceite-de-castana/index.html · «Gd&ZR€F >qapVM:a9sN/wo:lk-A!WíóoíRá('Af8oó€0 óIb,X?4ToN%! u1¡r.NcsM¿¡IE99BúJq?4t»

### se-sale: catalogo/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `aceite-de-castana.nombre · azar-texto-largo #5` (valor al azar). Detalle: 239px fuera de la pantalla · catalogo/index.html · «Gd&ZR€F >qapVM:a9sN/wo:lk-A!WíóoíRá('Af8oó€0 óIb,X?4ToN%! u1¡r.NcsM¿¡IE99BúJq?4t»

### se-sale: directorio/* en movil (a.btn)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `cacaoteros-del-bosque.sigla · azar-texto-largo #198` (valor al azar). Detalle: 192px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Cómo llegar a é2N¿8XIn)ñX"#vñmdlHzúnzdnTKLxKkjG5lká#XN4O_m>.bcTs-VuUé>7g8n(=A-9R»

### se-sale: noticias/* en movil (span)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `busqueda-de-compradores-de-cacao.titulo · azar-texto-largo #211` (valor al azar). Detalle: 72px fuera de la pantalla · noticias/busqueda-de-compradores-de-cacao/index.html · «"_qob2/xé-coGLdl@-9uwáV)€mkFD8D¡p(ET-!5xHyz_ígBAU(Hx%DVb;q.ó>RJv"GN>ó-bmKBPY!áñW»

### se-sale: noticias/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `busqueda-de-compradores-de-cacao.titulo · azar-texto-largo #211` (valor al azar). Detalle: 160px fuera de la pantalla · noticias/index.html · «"_qob2/xé-coGLdl@-9uwáV)€mkFD8D¡p(ET-!5xHyz_ígBAU(Hx%DVb;q.ó>RJv"GN>ó-bmKBPY!áñW»

## Límites que habría que poner en el panel (propuesta automática)

- `busqueda-de-compradores-de-cacao.tipo`: azar-texto-largo; azar-vacio; azar-decimal; azar-borrar; azar-si-no
- `aceite-de-castana.temporada`: azar-entero; azar-texto-largo
- `aceite-de-castana.disponibilidad`: azar-borrar; azar-nulo; azar-entero; azar-lista-vacia
- `aceite-de-castana.organizacion`: azar-entero; azar-texto-largo; azar-nulo; azar-texto-corto; azar-borrar; azar-vacio
- `aceite-de-castana.nombre`: azar-borrar; azar-texto-largo; azar-decimal
- `galeria.items`: azar-texto-largo; azar-si-no; azar-nulo; azar-vacio; azar-texto-corto; azar-decimal
- `cacaoteros-del-bosque.contacto`: azar-borrar; azar-texto-largo; azar-vacio; azar-lista-vacia; azar-entero
- `aceite-de-castana.categoria`: azar-texto-corto; azar-vacio; azar-borrar; azar-texto-largo; azar-lista-vacia
- `cacaoteros-del-bosque.lon`: azar-texto-largo; azar-entero; azar-si-no; azar-borrar
- `cacaoteros-del-bosque.familias`: azar-texto-corto; azar-si-no; azar-lista-vacia; azar-borrar; azar-decimal; azar-nulo; azar-vacio
- `galeria.items[0].descripcion`: azar-decimal; azar-lista-vacia; azar-si-no; azar-nulo; azar-entero
- `cacaoteros-del-bosque.lat`: azar-texto-corto; azar-decimal; azar-texto-largo; azar-borrar; azar-entero; azar-lista-vacia
- `aceite-de-castana.foto`: azar-si-no; azar-entero; azar-lista-vacia; azar-decimal
- `cacaoteros-del-bosque.body`: azar-texto-largo
- `cacaoteros-del-bosque.contacto.canales`: azar-si-no; azar-vacio; azar-texto-corto; azar-nulo
- `cacaoteros-del-bosque.nombre`: azar-si-no; azar-borrar; azar-lista-vacia; azar-nulo; azar-entero
- `aceite-de-castana.body`: azar-texto-largo
- `cacaoteros-del-bosque.descripcion`: azar-decimal; azar-nulo; azar-si-no; azar-lista-vacia
- `cacaoteros-del-bosque.sigla`: azar-entero; azar-lista-vacia; azar-si-no; azar-texto-largo
- `cacaoteros-del-bosque.contacto.email`: azar-vacio; azar-texto-largo; azar-borrar; azar-entero
- `aceite-de-castana.presentaciones`: azar-si-no; azar-vacio; azar-entero; azar-decimal
- `busqueda-de-compradores-de-cacao.fecha`: azar-texto-largo; azar-lista-vacia; azar-texto-corto
- `cacaoteros-del-bosque.contacto.whatsapp`: azar-nulo; azar-borrar; azar-texto-corto; azar-decimal
- `cacaoteros-del-bosque.municipio`: azar-decimal; azar-texto-largo; azar-lista-vacia
- `galeria.items[0].imagen`: azar-lista-vacia; azar-si-no
- `busqueda-de-compradores-de-cacao.foto`: azar-lista-vacia; azar-decimal; azar-si-no
- `cacaoteros-del-bosque.contacto.canales[0].nombre`: azar-nulo; azar-borrar; azar-texto-largo; azar-entero
- `cacaoteros-del-bosque.contacto.canales[0].url`: azar-lista-vacia; azar-vacio
- `busqueda-de-compradores-de-cacao.titulo`: azar-si-no; azar-nulo; azar-borrar; azar-entero; azar-texto-largo
- `cacaoteros-del-bosque.capacidad`: azar-si-no; azar-decimal
- `cacaoteros-del-bosque.fotos`: azar-texto-largo; azar-entero; azar-decimal
- `cacaoteros-del-bosque.departamento`: azar-si-no; azar-texto-largo
- `busqueda-de-compradores-de-cacao.resumen`: azar-nulo
- `galeria.items[0].video`: azar-vacio; azar-entero
