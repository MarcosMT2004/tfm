# Cliente Torpe · villa-springs-website · villa-springs-website

- Fecha: 2026-12-12 13:23 (UTC)
- Campos del panel probados: 21
- Cambios raros probados: 170 (106 realistas con Pages CMS)
- Cambios que rompen algo: **42** (25 realistas)
- Cambios que paran la publicación entera: **8**
- Fallos distintos (firmas): **26** → ejecuta-codigo: 1, foto-recortada: 8, frenado: 1, no-publica: 3, recurso-roto: 3, se-sale: 10
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **29**
- Tiempo: 3.0 min
- De ellos, con cambios que el panel deja guardar (realistas): **14**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · correo-largo → se-sale | 4 | `upcoming-schedule.title · correo-largo` | se-sale: index.html en movil (p) |
| string · pegado-de-word → se-sale | 4 | `upcoming-schedule.title · pegado-de-word` | se-sale: index.html en movil (p) |
| string · palabra-sin-espacios → se-sale | 3 | `upcoming-schedule.title · palabra-sin-espacios` | se-sale: index.html en movil (p) |
| text · correo-largo → se-sale | 2 | `upcoming-schedule.description · correo-largo` | se-sale: index.html en movil (p) |
| text · pegado-de-word → se-sale | 2 | `upcoming-schedule.description · pegado-de-word` | se-sale: index.html en movil (p) |
| image · foto-borrada → recurso-roto | 2 | `upcoming-schedule.image · foto-borrada` | recurso-roto: post/* enlaza un archivo que no existe |
| file · foto-borrada → recurso-roto | 1 | `documents.document_entries[0].link · foto-borrada` | recurso-roto: documents/index.html enlaza un archivo que no existe |
| image · sube-cortada → foto-recortada | 1 | `home.image · sube-cortada` | foto-recortada: index.html en ordenador (/img/torpe-cortada.png) |
| image · sube-gigante → foto-recortada | 1 | `home.image · sube-gigante` | foto-recortada: index.html en ordenador (/img/torpe-gigante.png) |
| image · sube-pesada → foto-recortada | 1 | `home.image · sube-pesada` | foto-recortada: index.html en ordenador (/img/torpe-pesada.png) |
| image · sube-transparente → foto-recortada | 1 | `home.image · sube-transparente` | foto-recortada: index.html en ordenador (/img/torpe-transparente.png) |
| image · sube-alargada → foto-recortada | 1 | `home.image · sube-alargada` | foto-recortada: index.html en movil (/img/torpe-alargada.png) |
| object · vaciar → no-publica | 1 | `home.blurb · vaciar` | no-publica: Cannot read properties of undefined (reading «…») |
| image · sube-vertical → foto-recortada | 1 | `home.image · sube-vertical` | foto-recortada: index.html en movil (/img/torpe-vertical.png) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · correo-largo → se-sale | 4 |
| string · pegado-de-word → se-sale | 4 |
| string · palabra-sin-espacios → se-sale | 3 |
| object · quitar-lista → no-publica | 3 |
| text · correo-largo → se-sale | 2 |
| text · pegado-de-word → se-sale | 2 |
| image · foto-borrada → recurso-roto | 2 |
| rich-text · codigo-html → recurso-roto | 2 |
| rich-text · codigo-html → ejecuta-codigo | 2 |
| string · numero → frenado | 1 |
| string · vaciar → frenado | 1 |
| string · nulo → frenado | 1 |
| date · vaciar → frenado | 1 |
| date · fecha-texto → frenado | 1 |
| text · vaciar → frenado | 1 |
| text · nulo → frenado | 1 |
| text · numero → frenado | 1 |
| object · entrada-vacia → no-publica | 1 |
| string · vaciar → no-publica | 1 |
| string · nulo → no-publica | 1 |
| string · numero → no-publica | 1 |
| file · foto-borrada → recurso-roto | 1 |
| image · sube-cortada → foto-recortada | 1 |
| image · sube-gigante → foto-recortada | 1 |
| image · sube-pesada → foto-recortada | 1 |
| image · sube-transparente → foto-recortada | 1 |
| image · sube-alargada → foto-recortada | 1 |
| object · vaciar → no-publica | 1 |
| image · sube-vertical → foto-recortada | 1 |

## Avisos que ya estaban sin tocar nada (no se cuentan)

- foto-recortada: index.html en ordenador (/img/c99498ed-.jpg) (/img/c99498ed-.jpg · se corta el 44 % de la foto · index.html)
- foto-recortada: post/index.html en ordenador (/img/villa-springs2-960x640.jpg) (/img/villa-springs2-960x640.jpg · se corta el 58 % de la foto · post/index.html)

## Fallos distintos

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: codigo-html.
- Ejemplo: `upcoming-schedule.body · codigo-html` (pega texto con código HTML). Detalle: aviso «1»
- Campos: `upcoming-schedule.body`, `documents.body`

### foto-recortada: index.html en ordenador (/img/torpe-cortada.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-cortada.
- Ejemplo: `home.image · sube-cortada` (sube una foto que se subió a medias (le falta el final)). Detalle: /img/torpe-cortada.png · se corta el 44 % de la foto · index.html

### foto-recortada: index.html en ordenador (/img/torpe-gigante.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-gigante.
- Ejemplo: `home.image · sube-gigante` (sube una foto de 14.000 × 14.000 píxeles). Detalle: /img/torpe-gigante.png · se corta el 58 % de la foto · index.html

### foto-recortada: index.html en ordenador (/img/torpe-pesada.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-pesada.
- Ejemplo: `home.image · sube-pesada` (sube una foto de unos 27 MB (como un original de cámara)). Detalle: /img/torpe-pesada.png · se corta el 58 % de la foto · index.html

### foto-recortada: index.html en ordenador (/img/torpe-transparente.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-transparente.
- Ejemplo: `home.image · sube-transparente` (sube un PNG con fondo transparente). Detalle: /img/torpe-transparente.png · se corta el 44 % de la foto · index.html

### foto-recortada: index.html en movil (/img/torpe-alargada.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-alargada.
- Ejemplo: `home.image · sube-alargada` (sube una foto muy estrecha y alta (60 × 3000)). Detalle: /img/torpe-alargada.png · se corta el 98 % de la foto · index.html

### foto-recortada: index.html en ordenador (/img/torpe-alargada.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-alargada.
- Ejemplo: `home.image · sube-alargada` (sube una foto muy estrecha y alta (60 × 3000)). Detalle: /img/torpe-alargada.png · se corta el 99 % de la foto · index.html

### foto-recortada: index.html en movil (/img/torpe-vertical.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-vertical.
- Ejemplo: `home.image · sube-vertical` (sube una foto vertical de móvil (900 × 1600) donde la web espera una apaisada). Detalle: /img/torpe-vertical.png · se corta el 52 % de la foto · index.html

### foto-recortada: index.html en ordenador (/img/torpe-vertical.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-vertical.
- Ejemplo: `home.image · sube-vertical` (sube una foto vertical de móvil (900 × 1600) donde la web espera una apaisada). Detalle: /img/torpe-vertical.png · se corta el 76 % de la foto · index.html

### frenado: …

- Lo provocan 8 cambios, en 3 campos. Tipos de cambio: numero, vaciar, nulo, fecha-texto.
- Ejemplo: `upcoming-schedule.title · numero` (escribe solo un número (2026) y se guarda como número). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/villa-springs-website/trabajo-2/node_modules/astro/dist/content/utils.js:83:15)     at async eval (/home/user/tfm/resultados/tmp/villa-springs-website/trabajo-2/node_modules/astro/dist/content/loaders/glob.js:231:6)
- Campos: `upcoming-schedule.title`, `upcoming-schedule.date`, `upcoming-schedule.description`

### no-publica: Cannot read properties of undefined (reading «…»)

- Lo provocan 6 cambios, en 5 campos. Tipos de cambio: quitar-lista, entrada-vacia, vaciar.
- Ejemplo: `contact.contact_entries · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle:     at renderComponent (file:///home/user/tfm/resultados/tmp/villa-springs-website/trabajo-3/dist/.prerender/chunks/server_DOWF-gQB.mjs:2164:49)     at index (file:///home/user/tfm/resultados/tmp/villa-springs-website/trabajo-3/dist/.prerender/chunks/astro-component_B8PpEeKP.mjs:15:10)     at render
- Campos: `contact.contact_entries`, `contact.contact_entries[0].phone`, `contact.board_of_directors`, `documents.document_entries`, `home.blurb`

### no-publica: Cannot read properties of null (reading «…»)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: nulo.
- Ejemplo: `contact.contact_entries[0].phone · nulo` (el campo queda guardado como «null»). Detalle:     at createAstroComponentInstance (file:///home/user/tfm/resultados/tmp/villa-springs-website/trabajo-2/dist/.prerender/chunks/server_DOWF-gQB.mjs:1438:19)     at renderComponent (file:///home/user/tfm/resultados/tmp/villa-springs-website/trabajo-2/dist/.prerender/chunks/server_DOWF-gQB.mjs:2164:4

### no-publica: phone.replace is not a function

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `contact.contact_entries[0].phone · numero` (escribe solo un número (2026) y se guarda como número). Detalle:     at createAstroComponentInstance (file:///home/user/tfm/resultados/tmp/villa-springs-website/trabajo-1/dist/.prerender/chunks/server_DOWF-gQB.mjs:1438:19)     at renderComponent (file:///home/user/tfm/resultados/tmp/villa-springs-website/trabajo-1/dist/.prerender/chunks/server_DOWF-gQB.mjs:2164:4

### recurso-roto: post/* enlaza un archivo que no existe

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: foto-borrada, codigo-html.
- Ejemplo: `upcoming-schedule.image · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: post/upcoming-schedule/index.html → img/foto-que-ya-no-existe.jpg
- Campos: `upcoming-schedule.image`, `upcoming-schedule.body`

### recurso-roto: documents/index.html enlaza un archivo que no existe

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: foto-borrada, codigo-html.
- Ejemplo: `documents.document_entries[0].link · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: documents/index.html → img/foto-que-ya-no-existe.jpg
- Campos: `documents.document_entries[0].link`, `documents.body`

### recurso-roto: index.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `home.image · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: index.html → img/foto-que-ya-no-existe.jpg

### se-sale: index.html en movil (p)

- Lo provocan 7 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `upcoming-schedule.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 25px fuera de la pantalla · index.html · «Meeting minutes for the 2023 Annual Meeting»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en ul.card-grid deja de salirse.
- Campos: `upcoming-schedule.title`, `upcoming-schedule.description`, `home.blurb.text`

### se-sale: post/index.html en movil (p)

- Lo provocan 5 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `upcoming-schedule.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 25px fuera de la pantalla · post/index.html · «Meeting minutes for the 2023 Annual Meeting»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en ul.card-grid deja de salirse.
- Campos: `upcoming-schedule.title`, `upcoming-schedule.description`

### se-sale: post/* en movil (h1)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `upcoming-schedule.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 144px fuera de la pantalla · post/upcoming-schedule/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en header.article-header h1 deja de salirse.

### se-sale: index.html en movil (h2)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `home.blurb.heading · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 13px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en section.wrap h2 deja de salirse.

### se-sale: post/* en ordenador (h1)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `upcoming-schedule.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 821px fuera de la pantalla · post/upcoming-schedule/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en header.article-header h1 deja de salirse.

### se-sale: post/* en movil (p.lede)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `upcoming-schedule.description · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 253px fuera de la pantalla · post/upcoming-schedule/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p.lede deja de salirse.

### se-sale: documents/index.html en movil (span)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `documents.document_entries[0].heading · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 298px fuera de la pantalla · documents/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.card span deja de salirse.

### se-sale: index.html en movil (p.hero-subtitle)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `home.subtitle · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 284px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p.hero-subtitle deja de salirse.

### se-sale: documents/index.html en movil (span.file-type)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `documents.document_entries[0].heading · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 19px fuera de la pantalla · documents/index.html · «PDF ↗»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en ul.document-list deja de salirse.

### se-sale: index.html en ordenador (h2)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `home.blurb.heading · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 20px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en section.wrap h2 deja de salirse.

## Límites que habría que poner en el panel (propuesta automática)

- `upcoming-schedule.title`: guardar siempre como texto; obligatorio; cortar palabras largas o poner máximo de letras; pegado-de-word
- `upcoming-schedule.date`: obligatorio; fecha-texto
- `upcoming-schedule.description`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; pegado-de-word
- `upcoming-schedule.image`: no dejar borrar fotos en uso
- `upcoming-schedule.body`: no aceptar código HTML
- `contact.contact_entries`: al menos 1 elemento; no guardar elementos a medias
- `contact.contact_entries[0].phone`: obligatorio; guardar siempre como texto
- `contact.board_of_directors`: al menos 1 elemento
- `documents.document_entries`: al menos 1 elemento
- `documents.document_entries[0].heading`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `documents.document_entries[0].link`: no dejar borrar fotos en uso
- `documents.body`: no aceptar código HTML
- `home.subtitle`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `home.image`: no dejar borrar fotos en uso; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara); no aceptar un PNG con fondo transparente; no aceptar una foto muy estrecha y alta (60 × 3000); no aceptar una foto vertical de móvil (900 × 1600) donde la web espera una apaisada
- `home.blurb`: obligatorio
- `home.blurb.heading`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `home.blurb.text`: cortar palabras largas o poner máximo de letras; pegado-de-word
