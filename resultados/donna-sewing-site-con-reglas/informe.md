# Cliente Torpe · donna-sewing-site · donna-sewing-site-con-reglas

- Fecha: 2026-12-12 15:35 (UTC)
- Campos del panel probados: 38
- Cambios raros probados: 301 (190 realistas con Pages CMS)
- Cambios que rompen algo: **91** (13 realistas)
- Cambios que paran la publicación entera: **23**
- Fallos distintos (firmas): **34** → ejecuta-codigo: 1, frenado: 1, no-publica: 6, recurso-roto: 1, se-sale: 25
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **31**
- Tiempo: 21.1 min
- De ellos, con cambios que el panel deja guardar (realistas): **5**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · pegado-de-word → se-sale | 4 | `about.title · pegado-de-word` | se-sale: about/index.html en movil (img.portrait) |
| image · foto-borrada → no-publica | 3 | `sample-project.cover · foto-borrada` | no-publica: … |
| image · sube-no-es-imagen → no-publica | 3 | `sample-project.cover · sube-no-es-imagen` | no-publica: http… |
| text · pegado-de-word → se-sale | 2 | `site.siteDescription · pegado-de-word` | se-sale: index.html en movil (small) |
| rich-text · pegado-de-word → se-sale | 1 | `about.body · pegado-de-word` | se-sale: about/index.html en movil (img.portrait) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · numero → frenado | 10 |
| string · nulo → frenado | 10 |
| string · vaciar → frenado | 6 |
| string · correo-largo → se-sale | 5 |
| string · nulo → no-publica | 5 |
| string · numero → no-publica | 5 |
| boolean · texto → frenado | 4 |
| string · pegado-de-word → se-sale | 4 |
| text · numero → frenado | 3 |
| text · nulo → frenado | 3 |
| image · foto-borrada → no-publica | 3 |
| image · sube-no-es-imagen → no-publica | 3 |
| string · palabra-sin-espacios → se-sale | 3 |
| string · codigo-html → se-sale | 3 |
| date · vaciar → frenado | 2 |
| date · fecha-texto → frenado | 2 |
| text · vaciar → frenado | 2 |
| image · vaciar → frenado | 2 |
| text · nulo → no-publica | 2 |
| text · numero → no-publica | 2 |
| text · correo-largo → se-sale | 2 |
| text · pegado-de-word → se-sale | 2 |
| select · opcion-rara → frenado | 1 |
| object · entrada-vacia → frenado | 1 |
| rich-text · correo-largo → se-sale | 1 |
| rich-text · codigo-html → recurso-roto | 1 |
| rich-text · codigo-html → ejecuta-codigo | 1 |
| rich-text · pegado-de-word → se-sale | 1 |
| object · quitar-lista → no-publica | 1 |
| object · entrada-vacia → no-publica | 1 |
| string · vaciar → no-publica | 1 |

## Fallos distintos

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `about.body · codigo-html` (pega texto con código HTML). Detalle: aviso «1»

### frenado: …

- Lo provocan 46 cambios, en 23 campos. Tipos de cambio: numero, vaciar, nulo, fecha-texto, opcion-rara, texto, entrada-vacia.
- Ejemplo: `sample-project.title · numero` (escribe solo un número (2026) y se guarda como número). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-2/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-2/node_modules/astro/dist/content/loaders/glob.js:231:6)
- Campos: `sample-project.title`, `sample-project.publishDate`, `sample-project.summary`, `sample-project.cover`, `sample-project.coverAlt`, `sample-project.status`, `sample-project.itemType`, `sample-project.pattern`, `sample-project.designer`, `sample-project.fabric`, `sample-project.featured`, `sample-project.draft`…

### no-publica: - 0 hints

- Lo provocan 12 cambios, en 6 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `site.siteName · nulo` (el campo queda guardado como «null»). Detalle: - 1 error - 0 warnings - 0 hints
- Campos: `site.siteName`, `site.siteDescription`, `site.heroEyebrow`, `site.heroTitle`, `site.heroText`, `site.email`

### no-publica: …

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `sample-project.cover · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle:   Stack trace:     at PluginContextImpl.handler (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-3/node_modules/astro/dist/content/vite-plugin-content-assets.js:34:13)     at async plugin.<computed> (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-
- Campos: `sample-project.cover`, `sample-post.cover`, `about.portrait`

### no-publica: http…

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: sube-no-es-imagen.
- Ejemplo: `sample-project.cover · sube-no-es-imagen` (sube un archivo de texto con nombre de foto). Detalle:     at imageMetadata (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-1/node_modules/astro/dist/assets/utils/metadata.js:16:9)     at async LoadPluginContextImpl.handler (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-1/node_modules/astro/dist/ass
- Campos: `sample-project.cover`, `sample-post.cover`, `about.portrait`

### no-publica: Cannot read properties of undefined (reading «…»)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: quitar-lista, entrada-vacia, vaciar.
- Ejemplo: `site.socialLinks · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle:     at renderStreamToString (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-1/dist/.prerender/chunks/server_BkgM3Iuf.mjs:1879:8)     at async renderPage (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-1/dist/.prerender/chunks/server_BkgM3Iuf.mjs:
- Campos: `site.socialLinks`, `site.socialLinks[0].label`

### no-publica: Cannot read properties of null (reading «…»)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: nulo.
- Ejemplo: `site.socialLinks[0].label · nulo` (el campo queda guardado como «null»). Detalle:     at AstroComponentInstance.init (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-1/dist/.prerender/chunks/server_BkgM3Iuf.mjs:1601:27)     at renderStreamToString (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-1/dist/.prerender/chunks/server_B

### no-publica: link.label.toLowerCase is not a function

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `site.socialLinks[0].label · numero` (escribe solo un número (2026) y se guarda como número). Detalle:     at AstroComponentInstance.init (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-2/dist/.prerender/chunks/server_BkgM3Iuf.mjs:1601:27)     at renderStreamToString (file:///home/user/tfm/resultados/tmp/donna-sewing-site-con-reglas/trabajo-2/dist/.prerender/chunks/server_B

### recurso-roto: about/index.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `about.body · codigo-html` (pega texto con código HTML). Detalle: about/index.html → about/x

### se-sale: about/index.html en movil (img.portrait)

- Lo provocan 8 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, codigo-html, pegado-de-word.
- Ejemplo: `about.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 380px fuera de la pantalla · about/index.html · «foto /_astro/sample-portrait.CIjXVZEO_ydr00.svg»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en article.about deja de salirse.
- Campos: `about.title`, `about.eyebrow`, `about.body`

### se-sale: index.html en movil (img)

- Lo provocan 7 cambios, en 3 campos. Tipos de cambio: correo-largo, pegado-de-word, palabra-sin-espacios, codigo-html.
- Ejemplo: `site.heroEyebrow · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 258px fuera de la pantalla · index.html · «foto /_astro/thread-and-fabric.ungH-U0t_2kA0wX.svg»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en section.hero deja de salirse.
- Campos: `site.heroEyebrow`, `site.heroTitle`, `site.heroText`

### se-sale: about/index.html en ordenador (h2)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `about.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 478px fuera de la pantalla · about/index.html · «Say hello»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.about-copy deja de salirse.

### se-sale: index.html en movil (small)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 317px fuera de la pantalla · index.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container deja de salirse.
- Campos: `site.siteName`, `site.siteDescription`

### se-sale: 404.html en movil (small)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 317px fuera de la pantalla · 404.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container deja de salirse.
- Campos: `site.siteName`, `site.siteDescription`

### se-sale: about/index.html en movil (small)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 317px fuera de la pantalla · about/index.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container deja de salirse.
- Campos: `site.siteName`, `site.siteDescription`

### se-sale: journal/index.html en movil (small)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 317px fuera de la pantalla · journal/index.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container deja de salirse.
- Campos: `site.siteName`, `site.siteDescription`

### se-sale: projects/index.html en movil (small)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 317px fuera de la pantalla · projects/index.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container deja de salirse.
- Campos: `site.siteName`, `site.siteDescription`

### se-sale: index.html en ordenador (h1)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `site.heroTitle · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 478px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.hero-copy h1 deja de salirse.

### se-sale: index.html en movil (span.brand-name)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, codigo-html.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 508px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: 404.html en movil (span.brand-name)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, codigo-html.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 508px fuera de la pantalla · 404.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: about/index.html en movil (span.brand-name)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, codigo-html.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 508px fuera de la pantalla · about/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: journal/index.html en movil (span.brand-name)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, codigo-html.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 508px fuera de la pantalla · journal/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: projects/index.html en movil (span.brand-name)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, codigo-html.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 508px fuera de la pantalla · projects/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: index.html en ordenador (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 34px fuera de la pantalla · index.html · «Journal»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en li a deja de salirse.

### se-sale: 404.html en ordenador (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 34px fuera de la pantalla · 404.html · «Journal»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en li a deja de salirse.

### se-sale: about/index.html en ordenador (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 34px fuera de la pantalla · about/index.html · «Journal»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en li a deja de salirse.

### se-sale: journal/index.html en ordenador (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 34px fuera de la pantalla · journal/index.html · «Journal»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en li a deja de salirse.

### se-sale: projects/index.html en ordenador (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.siteName · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 34px fuera de la pantalla · projects/index.html · «Journal»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en li a deja de salirse.

### se-sale: index.html en ordenador (small)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 128px fuera de la pantalla · index.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container small deja de salirse.

### se-sale: 404.html en ordenador (small)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 128px fuera de la pantalla · 404.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container small deja de salirse.

### se-sale: about/index.html en ordenador (small)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 128px fuera de la pantalla · about/index.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container small deja de salirse.

### se-sale: journal/index.html en ordenador (small)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 128px fuera de la pantalla · journal/index.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container small deja de salirse.

### se-sale: projects/index.html en ordenador (small)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.siteName · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 128px fuera de la pantalla · projects/index.html · «© 2026 informacion.asociacion.productores@federaciondeasociacionesdeproductores.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.container small deja de salirse.

### se-sale: index.html en movil (p)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.heroTitle · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 206px fuera de la pantalla · index.html · «A place to share handmade clothes, favorite patterns, useful lessons, and the jo»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.hero-copy deja de salirse.

## Límites que habría que poner en el panel (propuesta automática)

- `sample-project.title`: guardar siempre como texto; obligatorio
- `sample-project.publishDate`: obligatorio; fecha-texto
- `sample-project.summary`: obligatorio; guardar siempre como texto
- `sample-project.cover`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `sample-project.coverAlt`: obligatorio; guardar siempre como texto
- `sample-project.status`: solo opciones de la lista
- `sample-project.itemType`: obligatorio; guardar siempre como texto
- `sample-project.pattern`: obligatorio; guardar siempre como texto
- `sample-project.designer`: obligatorio; guardar siempre como texto
- `sample-project.fabric`: obligatorio; guardar siempre como texto
- `sample-project.featured`: solo números
- `sample-project.draft`: solo números
- `sample-project.gallery`: no guardar elementos a medias
- `sample-post.title`: obligatorio; guardar siempre como texto
- `sample-post.publishDate`: obligatorio; fecha-texto
- `sample-post.summary`: obligatorio; guardar siempre como texto
- `sample-post.cover`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `sample-post.coverAlt`: obligatorio; guardar siempre como texto
- `sample-post.featured`: solo números
- `sample-post.draft`: solo números
- `about.title`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word
- `about.eyebrow`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; pegado-de-word
- `about.portrait`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `about.portraitAlt`: obligatorio; guardar siempre como texto
- `about.body`: cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word
- `site.siteName`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `site.siteDescription`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; pegado-de-word
- `site.heroEyebrow`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; pegado-de-word
- `site.heroTitle`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word
- `site.heroText`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; pegado-de-word
- `site.email`: obligatorio; guardar siempre como texto
- `site.socialLinks`: al menos 1 elemento; no guardar elementos a medias
- `site.socialLinks[0].label`: obligatorio; guardar siempre como texto
