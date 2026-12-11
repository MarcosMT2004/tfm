# Cliente Torpe · Kit web para federaciones (rivera-ernesto, MIT) · federacion-kit

- Fecha: 2026-12-11 05:58 (UTC)
- Campos del panel probados: 35
- Cambios raros probados: 220 (148 realistas con Pages CMS)
- Cambios que rompen algo: **108** (43 realistas)
- Cambios que paran la publicación entera: **1**
- Fallos distintos (firmas): **22** → ejecuta-codigo: 1, frenado: 1, no-publica: 1, recurso-roto: 7, se-sale: 12
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **31**
- Tiempo: 4.3 min
- De ellos, con cambios que el panel deja guardar (realistas): **16**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · correo-largo → se-sale | 10 | `cacaoteros-del-bosque.nombre · correo-largo` | se-sale: catalogo/* en movil (p.note) |
| string · solo-espacios → frenado | 4 | `cacaoteros-del-bosque.contacto.whatsapp · solo-espacios` | frenado: … |
| string · larguisimo → frenado | 4 | `cacaoteros-del-bosque.contacto.whatsapp · larguisimo` | frenado: … |
| string · codigo-html → frenado | 4 | `cacaoteros-del-bosque.contacto.whatsapp · codigo-html` | frenado: … |
| string · correo-largo → frenado | 3 | `cacaoteros-del-bosque.contacto.whatsapp · correo-largo` | frenado: … |
| rich-text · correo-largo → se-sale | 3 | `cacaoteros-del-bosque.body · correo-largo` | se-sale: directorio/* en movil (h3) |
| image · foto-borrada → recurso-roto | 3 | `aceite-de-castana.foto · foto-borrada` | recurso-roto: index.html enlaza un archivo que no existe |
| number · enorme → frenado | 2 | `cacaoteros-del-bosque.lat · enorme` | frenado: … |
| string · palabra-sin-espacios → frenado | 2 | `cacaoteros-del-bosque.contacto.whatsapp · palabra-sin-espacios` | frenado: … |
| string · vaciar → frenado | 2 | `cacaoteros-del-bosque.contacto.canales[0].nombre · vaciar` | frenado: … |
| string · palabra-sin-espacios → se-sale | 1 | `cacaoteros-del-bosque.sigla · palabra-sin-espacios` | se-sale: directorio/* en movil (a.btn) |
| number · negativo → frenado | 1 | `cacaoteros-del-bosque.familias · negativo` | frenado: … |
| number · decimal → frenado | 1 | `cacaoteros-del-bosque.familias · decimal` | frenado: … |
| object · entrada-vacia → frenado | 1 | `cacaoteros-del-bosque.contacto.canales · entrada-vacia` | frenado: … |
| reference · referencia-rota → no-publica | 1 | `aceite-de-castana.organizacion · referencia-rota` | no-publica: Producto «…»: la organización «…» no existe en src… |
| object · quitar-lista → frenado | 1 | `galeria.items · quitar-lista` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · nulo → frenado | 14 |
| string · numero → frenado | 14 |
| string · vaciar → frenado | 12 |
| string · correo-largo → se-sale | 10 |
| string · solo-espacios → frenado | 4 |
| string · larguisimo → frenado | 4 |
| string · codigo-html → frenado | 4 |
| number · vaciar → frenado | 3 |
| number · texto → frenado | 3 |
| string · correo-largo → frenado | 3 |
| rich-text · correo-largo → se-sale | 3 |
| rich-text · codigo-html → ejecuta-codigo | 3 |
| select · vaciar → frenado | 3 |
| select · opcion-rara → frenado | 3 |
| image · foto-borrada → recurso-roto | 3 |
| number · enorme → frenado | 2 |
| text · vaciar → frenado | 2 |
| text · nulo → frenado | 2 |
| text · numero → frenado | 2 |
| string · palabra-sin-espacios → frenado | 2 |
| object · entrada-vacia → frenado | 2 |
| string · palabra-sin-espacios → se-sale | 1 |
| number · negativo → frenado | 1 |
| number · decimal → frenado | 1 |
| object · vaciar → frenado | 1 |
| reference · vaciar → frenado | 1 |
| reference · referencia-rota → no-publica | 1 |
| date · vaciar → frenado | 1 |
| date · fecha-texto → frenado | 1 |
| object · quitar-lista → frenado | 1 |
| image · vaciar → frenado | 1 |

## Fallos distintos

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: codigo-html.
- Ejemplo: `cacaoteros-del-bosque.body · codigo-html` (pega texto con código HTML). Detalle: aviso «1»
- Campos: `cacaoteros-del-bosque.body`, `aceite-de-castana.body`, `busqueda-de-compradores-de-cacao.body`

### frenado: …

- Lo provocan 87 cambios, en 28 campos. Tipos de cambio: vaciar, nulo, numero, texto, enorme, negativo, decimal, solo-espacios, larguisimo, palabra-sin-espacios, correo-largo, codigo-html, entrada-vacia, opcion-rara, fecha-texto, quitar-lista.
- Ejemplo: `cacaoteros-del-bosque.nombre · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `cacaoteros-del-bosque.nombre`, `cacaoteros-del-bosque.sigla`, `cacaoteros-del-bosque.municipio`, `cacaoteros-del-bosque.departamento`, `cacaoteros-del-bosque.lat`, `cacaoteros-del-bosque.lon`, `cacaoteros-del-bosque.descripcion`, `cacaoteros-del-bosque.capacidad`, `cacaoteros-del-bosque.familias`, `cacaoteros-del-bosque.contacto`, `cacaoteros-del-bosque.contacto.whatsapp`, `cacaoteros-del-bosque.contacto.email`…

### no-publica: Producto «…»: la organización «…» no existe en src…

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: referencia-rota.
- Ejemplo: `aceite-de-castana.organizacion · referencia-rota` (apunta a algo que ya se ha borrado). Detalle:     at async #getPathsForRoute (file:///home/user/tfm/resultados/tmp/federacion-kit/trabajo-3/node_modules/astro/dist/runtime/prerender/static-paths.js:81:23)     at async generatePages (file:///home/user/tfm/resultados/tmp/federacion-kit/trabajo-3/node_modules/astro/dist/core/build/generate.js:79:2

### recurso-roto: index.html enlaza un archivo que no existe

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `aceite-de-castana.foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: index.html → media/foto-que-ya-no-existe.jpg
- Campos: `aceite-de-castana.foto`, `busqueda-de-compradores-de-cacao.foto`

### recurso-roto: catalogo/* enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `aceite-de-castana.foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: catalogo/aceite-de-castana/index.html → media/foto-que-ya-no-existe.jpg

### recurso-roto: catalogo/index.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `aceite-de-castana.foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: catalogo/index.html → media/foto-que-ya-no-existe.jpg

### recurso-roto: directorio/* enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `aceite-de-castana.foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: directorio/castanal-del-norte/index.html → media/foto-que-ya-no-existe.jpg

### recurso-roto: noticias/* enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `busqueda-de-compradores-de-cacao.foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: noticias/busqueda-de-compradores-de-cacao/index.html → media/foto-que-ya-no-existe.jpg

### recurso-roto: noticias/index.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `busqueda-de-compradores-de-cacao.foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: noticias/index.html → media/foto-que-ya-no-existe.jpg

### recurso-roto: galeria/index.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `galeria.items[0].imagen · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: galeria/index.html → media/foto-que-ya-no-existe.jpg

### se-sale: directorio/* en movil (h3)

- Lo provocan 5 cambios, en 5 campos. Tipos de cambio: correo-largo.
- Ejemplo: `cacaoteros-del-bosque.municipio · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 334px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Ubicación»
- Campos: `cacaoteros-del-bosque.municipio`, `cacaoteros-del-bosque.departamento`, `cacaoteros-del-bosque.capacidad`, `cacaoteros-del-bosque.contacto.email`, `cacaoteros-del-bosque.body`

### se-sale: catalogo/* en movil (p.note)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: correo-largo.
- Ejemplo: `cacaoteros-del-bosque.nombre · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 329px fuera de la pantalla · catalogo/cacao-silvestre-en-grano/index.html · «Contacto de la asociación: +59170000014. Si prefieres hablar con la federación, »
- Campos: `cacaoteros-del-bosque.nombre`, `aceite-de-castana.temporada`, `aceite-de-castana.body`

### se-sale: directorio/* en movil (a.btn)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `cacaoteros-del-bosque.sigla · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 11px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Cómo llegar a https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-s»

### se-sale: directorio/* en movil (span)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `cacaoteros-del-bosque.nombre · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 190px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: directorio/* en movil (div.leaflet-control-attribution)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `cacaoteros-del-bosque.contacto.canales[0].nombre · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 213px fuera de la pantalla · directorio/cacaoteros-del-bosque/index.html · «Leaflet | © colaboradores de OpenStreetMap»

### se-sale: catalogo/* en movil (span)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `aceite-de-castana.nombre · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 190px fuera de la pantalla · catalogo/aceite-de-castana/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: catalogo/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `aceite-de-castana.nombre · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 255px fuera de la pantalla · catalogo/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: directorio/* en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `aceite-de-castana.nombre · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 255px fuera de la pantalla · directorio/castanal-del-norte/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `busqueda-de-compradores-de-cacao.titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 255px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: noticias/* en movil (span)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `busqueda-de-compradores-de-cacao.titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 190px fuera de la pantalla · noticias/busqueda-de-compradores-de-cacao/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: noticias/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `busqueda-de-compradores-de-cacao.titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 255px fuera de la pantalla · noticias/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: noticias/* en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `busqueda-de-compradores-de-cacao.body · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 292px fuera de la pantalla · noticias/busqueda-de-compradores-de-cacao/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

## Límites que habría que poner en el panel (propuesta automática)

- `cacaoteros-del-bosque.nombre`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `cacaoteros-del-bosque.sigla`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `cacaoteros-del-bosque.municipio`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `cacaoteros-del-bosque.departamento`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `cacaoteros-del-bosque.lat`: obligatorio; solo números; enorme
- `cacaoteros-del-bosque.lon`: obligatorio; solo números; enorme
- `cacaoteros-del-bosque.descripcion`: obligatorio; guardar siempre como texto
- `cacaoteros-del-bosque.capacidad`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `cacaoteros-del-bosque.familias`: obligatorio; solo números; negativo; decimal
- `cacaoteros-del-bosque.contacto`: obligatorio
- `cacaoteros-del-bosque.contacto.whatsapp`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `cacaoteros-del-bosque.contacto.email`: obligatorio; guardar siempre como texto; poner un máximo de letras; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `cacaoteros-del-bosque.contacto.canales`: no guardar elementos a medias
- `cacaoteros-del-bosque.contacto.canales[0].nombre`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `cacaoteros-del-bosque.contacto.canales[0].url`: obligatorio; no aceptar solo espacios; guardar siempre como texto; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `cacaoteros-del-bosque.body`: cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `aceite-de-castana.nombre`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `aceite-de-castana.categoria`: obligatorio; solo opciones de la lista
- `aceite-de-castana.organizacion`: obligatorio; referencia-rota
- `aceite-de-castana.disponibilidad`: obligatorio; solo opciones de la lista
- `aceite-de-castana.temporada`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `aceite-de-castana.foto`: no dejar borrar fotos en uso
- `aceite-de-castana.body`: cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `busqueda-de-compradores-de-cacao.titulo`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `busqueda-de-compradores-de-cacao.fecha`: obligatorio; fecha-texto
- `busqueda-de-compradores-de-cacao.tipo`: obligatorio; solo opciones de la lista
- `busqueda-de-compradores-de-cacao.resumen`: obligatorio; guardar siempre como texto
- `busqueda-de-compradores-de-cacao.foto`: no dejar borrar fotos en uso
- `busqueda-de-compradores-de-cacao.body`: cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `galeria.items`: al menos 1 elemento; no guardar elementos a medias
- `galeria.items[0].imagen`: foto obligatoria; no dejar borrar fotos en uso
- `galeria.items[0].descripcion`: obligatorio; guardar siempre como texto
- `galeria.items[0].video`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
