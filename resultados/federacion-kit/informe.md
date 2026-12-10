# Cliente Torpe · Kit web para federaciones (rivera-ernesto, MIT) · federacion-kit

- Fecha: 2026-12-10 22:00 (UTC)
- Campos del panel probados: 35
- Cambios raros probados: 201 (143 realistas con Pages CMS)
- Cambios que rompen algo: **95** (40 realistas)
- Cambios que paran la publicación entera: **1**
- Fallos distintos (firmas): **15** → despliegue: 1, ejecuta-codigo: 1, frenado: 4, no-publica: 1, recurso-roto: 7, se-sale: 1
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **29**
- Tiempo: 4.5 min

## Fallos por causa

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · nulo → frenado | 14 |
| string · numero → frenado | 14 |
| string · vaciar → frenado | 12 |
| string · solo-espacios → frenado | 4 |
| string · larguisimo → frenado | 4 |
| string · codigo-html → frenado | 4 |
| number · vaciar → frenado | 3 |
| number · texto → frenado | 3 |
| rich-text · codigo-html → ejecuta-codigo | 3 |
| select · vaciar → frenado | 3 |
| select · opcion-rara → frenado | 3 |
| image · foto-borrada → recurso-roto | 3 |
| image · sube-pesada → despliegue | 3 |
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

### despliegue: archivo de más de 25 MB

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: sube-pesada.
- Ejemplo: `aceite-de-castana.foto · sube-pesada` (sube una foto de unos 27 MB (como un original de cámara)). Detalle: media/torpe-pesada.png (25.8 MB)
- Campos: `aceite-de-castana.foto`, `busqueda-de-compradores-de-cacao.foto`, `galeria.items[0].imagen`

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: codigo-html.
- Ejemplo: `cacaoteros-del-bosque.body · codigo-html` (pega texto con código HTML). Detalle: aviso «1»
- Campos: `cacaoteros-del-bosque.body`, `aceite-de-castana.body`, `busqueda-de-compradores-de-cacao.body`

### frenado: [InvalidContentEntryDataError] organizaciones → … data does not match collection schema.

- Lo provocan 53 cambios, en 15 campos. Tipos de cambio: vaciar, nulo, numero, texto, enorme, negativo, decimal, solo-espacios, larguisimo, palabra-sin-espacios, codigo-html, entrada-vacia.
- Ejemplo: `cacaoteros-del-bosque.nombre · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `cacaoteros-del-bosque.nombre`, `cacaoteros-del-bosque.sigla`, `cacaoteros-del-bosque.municipio`, `cacaoteros-del-bosque.departamento`, `cacaoteros-del-bosque.lat`, `cacaoteros-del-bosque.lon`, `cacaoteros-del-bosque.descripcion`, `cacaoteros-del-bosque.capacidad`, `cacaoteros-del-bosque.familias`, `cacaoteros-del-bosque.contacto`, `cacaoteros-del-bosque.contacto.whatsapp`, `cacaoteros-del-bosque.contacto.email`…

### frenado: [InvalidContentEntryDataError] galeria → … data does not match collection schema.

- Lo provocan 11 cambios, en 4 campos. Tipos de cambio: quitar-lista, entrada-vacia, vaciar, nulo, numero, solo-espacios, larguisimo, codigo-html.
- Ejemplo: `galeria.items · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `galeria.items`, `galeria.items[0].imagen`, `galeria.items[0].descripcion`, `galeria.items[0].video`

### frenado: [InvalidContentEntryDataError] productos → … data does not match collection schema.

- Lo provocan 10 cambios, en 5 campos. Tipos de cambio: vaciar, nulo, numero, opcion-rara.
- Ejemplo: `aceite-de-castana.nombre · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `aceite-de-castana.nombre`, `aceite-de-castana.categoria`, `aceite-de-castana.organizacion`, `aceite-de-castana.disponibilidad`, `aceite-de-castana.temporada`

### frenado: [InvalidContentEntryDataError] noticias → … data does not match collection schema.

- Lo provocan 10 cambios, en 4 campos. Tipos de cambio: vaciar, nulo, numero, fecha-texto, opcion-rara.
- Ejemplo: `busqueda-de-compradores-de-cacao.titulo · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/federacion-kit/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:230:6)
- Campos: `busqueda-de-compradores-de-cacao.titulo`, `busqueda-de-compradores-de-cacao.fecha`, `busqueda-de-compradores-de-cacao.tipo`, `busqueda-de-compradores-de-cacao.resumen`

### no-publica:     at async Object.buildApp (file:///home/user/tfm/resultados/tmp/federacion-ki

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

### se-sale: directorio/* en movil (a.btn)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `cacaoteros-del-bosque.sigla · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 11px fuera de la pantalla

## Límites que habría que poner en el panel (propuesta automática)

- `cacaoteros-del-bosque.nombre`: obligatorio; guardar siempre como texto
- `cacaoteros-del-bosque.sigla`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `cacaoteros-del-bosque.municipio`: obligatorio; guardar siempre como texto
- `cacaoteros-del-bosque.departamento`: obligatorio; guardar siempre como texto
- `cacaoteros-del-bosque.lat`: obligatorio; solo números; enorme
- `cacaoteros-del-bosque.lon`: obligatorio; solo números; enorme
- `cacaoteros-del-bosque.descripcion`: obligatorio; guardar siempre como texto
- `cacaoteros-del-bosque.capacidad`: obligatorio; guardar siempre como texto
- `cacaoteros-del-bosque.familias`: obligatorio; solo números; negativo; decimal
- `cacaoteros-del-bosque.contacto`: obligatorio
- `cacaoteros-del-bosque.contacto.whatsapp`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `cacaoteros-del-bosque.contacto.email`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `cacaoteros-del-bosque.contacto.canales`: no guardar elementos a medias
- `cacaoteros-del-bosque.contacto.canales[0].nombre`: obligatorio; guardar siempre como texto
- `cacaoteros-del-bosque.contacto.canales[0].url`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `cacaoteros-del-bosque.body`: no aceptar código HTML
- `aceite-de-castana.nombre`: obligatorio; guardar siempre como texto
- `aceite-de-castana.categoria`: obligatorio; solo opciones de la lista
- `aceite-de-castana.organizacion`: obligatorio; referencia-rota
- `aceite-de-castana.disponibilidad`: obligatorio; solo opciones de la lista
- `aceite-de-castana.temporada`: obligatorio; guardar siempre como texto
- `aceite-de-castana.foto`: no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara)
- `busqueda-de-compradores-de-cacao.titulo`: obligatorio; guardar siempre como texto
- `aceite-de-castana.body`: no aceptar código HTML
- `busqueda-de-compradores-de-cacao.fecha`: obligatorio; fecha-texto
- `busqueda-de-compradores-de-cacao.tipo`: obligatorio; solo opciones de la lista
- `busqueda-de-compradores-de-cacao.resumen`: obligatorio; guardar siempre como texto
- `busqueda-de-compradores-de-cacao.foto`: no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara)
- `galeria.items`: al menos 1 elemento; no guardar elementos a medias
- `busqueda-de-compradores-de-cacao.body`: no aceptar código HTML
- `galeria.items[0].imagen`: foto obligatoria; no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara)
- `galeria.items[0].descripcion`: obligatorio; guardar siempre como texto
- `galeria.items[0].video`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
