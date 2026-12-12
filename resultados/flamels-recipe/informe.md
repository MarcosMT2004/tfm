# Cliente Torpe · flamels-recipe · flamels-recipe

- Fecha: 2026-12-12 13:41 (UTC)
- Campos del panel probados: 25
- Cambios raros probados: 186 (140 realistas con Pages CMS)
- Cambios que rompen algo: **33** (24 realistas)
- Cambios que paran la publicación entera: **17**
- Fallos distintos (firmas): **22** → ejecuta-codigo: 1, no-publica: 13, se-sale: 8
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **23**
- Tiempo: 10.6 min
- De ellos, con cambios que el panel deja guardar (realistas): **16**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · correo-largo → se-sale | 3 | `about.title · correo-largo` | se-sale: docs/* en movil (h1.!mb-8) |
| string · pegado-de-word → se-sale | 3 | `about.title · pegado-de-word` | se-sale: docs/* en movil (h1.!mb-8) |
| string · palabra-sin-espacios → se-sale | 2 | `about.title · palabra-sin-espacios` | se-sale: docs/* en movil (h1.!mb-8) |
| text · correo-largo → se-sale | 2 | `about.body · correo-largo` | se-sale: docs/* en movil (p) |
| text · codigo-html → ejecuta-codigo | 2 | `about.body · codigo-html` | ejecuta-codigo: un texto del panel se ejecuta como código en la página |
| text · pegado-de-word → se-sale | 2 | `about.body · pegado-de-word` | se-sale: docs/* en movil (p) |
| string · solo-espacios → no-publica | 1 | `index.njk.layout · solo-espacios` | no-publica: Error: You’re trying to use a layout that does not exist:     (undefined) |
| string · larguisimo → no-publica | 1 | `index.njk.layout · larguisimo` | no-publica: Error: You’re trying to use a layout that does not exist: Exposición colectiva en la sala municipal de cultu |
| string · palabra-sin-espacios → no-publica | 1 | `index.njk.layout · palabra-sin-espacios` | no-publica: Error: You’re trying to use a layout that does not exist: http… (undefined) |
| string · correo-largo → no-publica | 1 | `index.njk.layout · correo-largo` | no-publica: Error: You’re trying to use a layout that does not exist: informacion.asociacion.productores@federaciondeaso |
| string · codigo-html → no-publica | 1 | `index.njk.layout · codigo-html` | no-publica: Error: You’re trying to use a layout that does not exist: <img src=x onerror=«…»><b>Título<… & «…» (undefine |
| string · pegado-de-word → no-publica | 1 | `index.njk.layout · pegado-de-word` | no-publica: Error: You’re trying to use a layout that does not exist: Exposición colectiva de pintura y fotografía en la |
| string · solo-invisible → no-publica | 1 | `index.njk.layout · solo-invisible` | no-publica: Error: You’re trying to use a layout that does not exist: ​​​ (undefined) |
| string · codigo-html → ejecuta-codigo | 1 | `index.njk.promotion.text · codigo-html` | ejecuta-codigo: un texto del panel se ejecuta como código en la página |
| text · vaciar → no-publica | 1 | `index.njk.faq.entries[0].answer · vaciar` | no-publica: Template render error: (.… (en src/index.njk) |
| code · codigo-html → ejecuta-codigo | 1 | `index.njk.body · codigo-html` | ejecuta-codigo: un texto del panel se ejecuta como código en la página |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · numero → no-publica | 3 |
| string · correo-largo → se-sale | 3 |
| string · pegado-de-word → se-sale | 3 |
| string · palabra-sin-espacios → se-sale | 2 |
| text · correo-largo → se-sale | 2 |
| text · codigo-html → ejecuta-codigo | 2 |
| text · pegado-de-word → se-sale | 2 |
| string · nulo → no-publica | 1 |
| string · vaciar → no-publica | 1 |
| date · fecha-texto → no-publica | 1 |
| string · solo-espacios → no-publica | 1 |
| string · larguisimo → no-publica | 1 |
| string · palabra-sin-espacios → no-publica | 1 |
| string · correo-largo → no-publica | 1 |
| string · codigo-html → no-publica | 1 |
| string · pegado-de-word → no-publica | 1 |
| string · solo-invisible → no-publica | 1 |
| string · codigo-html → ejecuta-codigo | 1 |
| object · entrada-vacia → no-publica | 1 |
| text · vaciar → no-publica | 1 |
| text · nulo → no-publica | 1 |
| text · numero → no-publica | 1 |
| code · codigo-html → ejecuta-codigo | 1 |

## Avisos que ya estaban sin tocar nada (no se cuentan)

- recurso-roto: index.html enlaza un archivo que no existe (index.html → flamels-recipe/styles.css)
- recurso-roto: 404.html enlaza un archivo que no existe (404.html → flamels-recipe/styles.css)
- recurso-roto: docs/* enlaza un archivo que no existe (docs/about/index.html → flamels-recipe/styles.css)
- recurso-roto: docs/index.html enlaza un archivo que no existe (docs/index.html → flamels-recipe/styles.css)
- recurso-roto: privacy/index.html enlaza un archivo que no existe (privacy/index.html → flamels-recipe/styles.css)
- recurso-roto: terms/index.html enlaza un archivo que no existe (terms/index.html → flamels-recipe/styles.css)
- se-sale: index.html en movil (img.w-full) (3070px fuera de la pantalla · index.html · «foto media/screenshots/screenshot-v0-july-06.png»)
- error-js: docs/*: hljs is not defined (hljs is not defined)
- error-js: docs/index.html: hljs is not defined (hljs is not defined)
- se-sale: docs/* en movil (td) (3px fuera de la pantalla · docs/posts/recommendation-on-building-a-position-in-lvmh-lvmuy/index.html · «Strongest analyst conviction among peers.»)
- se-sale: index.html en ordenador (img.w-full) (2094px fuera de la pantalla · index.html · «foto media/screenshots/screenshot-v0-july-06.png»)

## Fallos distintos

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: codigo-html.
- Ejemplo: `about.body · codigo-html` (pega texto con código HTML). Detalle: aviso «1»
- Campos: `about.body`, `index.njk.promotion.text`, `index.njk.faq.entries[0].answer`, `index.njk.body`

### no-publica: Template render error: (.… (en src/index.njk)

- Lo provocan 5 cambios, en 3 campos. Tipos de cambio: numero, entrada-vacia, vaciar, nulo.
- Ejemplo: `index.njk.promotion.text · numero` (escribe solo un número (2026) y se guarda como número). Detalle: [11ty]     at Template._render (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-0/node_modules/@11ty/eleventy/src/TemplateContent.js:514:28) [11ty]     at process.processTicksAndRejections (node:internal/process/task_queues:103:5) [11ty]     at async Template.renderWithoutLayout (/home/user/tfm
- Campos: `index.njk.promotion.text`, `index.njk.faq.entries`, `index.njk.faq.entries[0].answer`

### no-publica: TypeError: Cannot read properties of null (reading «…»)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: nulo.
- Ejemplo: `about.title · nulo` (el campo queda guardado como «null»). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleventy/src/TemplateWriter.js:330:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleve

### no-publica: TypeError: Cannot read properties of undefined (reading «…»)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `about.title · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-0/node_modules/@11ty/eleventy/src/TemplateWriter.js:330:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-0/node_modules/@11ty/eleve

### no-publica: TypeError: a.data.title.localeCompare is not a function

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `about.title · numero` (escribe solo un número (2026) y se guarda como número). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-2/node_modules/@11ty/eleventy/src/TemplateWriter.js:330:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-2/node_modules/@11ty/eleve

### no-publica: Error: date front matter value (mañana) is invalid for .…

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: fecha-texto.
- Ejemplo: `about.date · fecha-texto` (escribe la fecha con palabras («mañana»)). Detalle: [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-3/node_modules/@11ty/eleventy/src/TemplateWriter.js:360:5) [11ty]     at async TemplateWriter.write (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-3/node_modules/@11ty/eleventy/src/Templ

### no-publica: TypeError [ERR_INVALID_ARG_TYPE]: The «…» argument must be of type string. Received type number (N)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `index.njk.layout · numero` (escribe solo un número (2026) y se guarda como número). Detalle: [11ty]     at async Promise.all (index 1) [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleventy/src/TemplateWriter.js:325:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels

### no-publica: Error: You’re trying to use a layout that does not exist:     (undefined)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: solo-espacios.
- Ejemplo: `index.njk.layout · solo-espacios` (escribe solo espacios). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleventy/src/TemplateWriter.js:325:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleve

### no-publica: Error: You’re trying to use a layout that does not exist: Exposición colectiva en la sala municipal de cultura

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: larguisimo.
- Ejemplo: `index.njk.layout · larguisimo` (pega un texto de 400 letras). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleventy/src/TemplateWriter.js:325:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleve

### no-publica: Error: You’re trying to use a layout that does not exist: http… (undefined)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `index.njk.layout · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleventy/src/TemplateWriter.js:325:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleve

### no-publica: Error: You’re trying to use a layout that does not exist: informacion.asociacion.productores@federaciondeasoci

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `index.njk.layout · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleventy/src/TemplateWriter.js:325:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleve

### no-publica: Error: You’re trying to use a layout that does not exist: <img src=x onerror=«…»><b>Título<… & «…» (undefined)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `index.njk.layout · codigo-html` (pega texto con código HTML). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-3/node_modules/@11ty/eleventy/src/TemplateWriter.js:325:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-3/node_modules/@11ty/eleve

### no-publica: Error: You’re trying to use a layout that does not exist: Exposición colectiva de pintura y fotografía en la s

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: pegado-de-word.
- Ejemplo: `index.njk.layout · pegado-de-word` (pega desde Word una frase con espacios que no dejan partir la línea). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleventy/src/TemplateWriter.js:325:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-1/node_modules/@11ty/eleve

### no-publica: Error: You’re trying to use a layout that does not exist: ​​​ (undefined)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: solo-invisible.
- Ejemplo: `index.njk.layout · solo-invisible` (pega un carácter invisible: el campo parece relleno pero sale vacío). Detalle: [11ty]     at async TemplateWriter._createTemplateMap (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-3/node_modules/@11ty/eleventy/src/TemplateWriter.js:325:5) [11ty]     at async TemplateWriter.generateTemplates (/home/user/tfm/resultados/tmp/flamels-recipe/trabajo-3/node_modules/@11ty/eleve

### se-sale: docs/* en movil (h1.!mb-8)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `about.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 142px fuera de la pantalla · docs/about/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h1.!mb-8 deja de salirse.

### se-sale: index.html en movil (h2.font-semibold)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `index.njk.faq.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 11px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.font-semibold deja de salirse.

### se-sale: docs/* en movil (span.max-w-1/2)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `about.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 141px fuera de la pantalla · docs/demo/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.max-w-1/2 deja de salirse.

### se-sale: docs/index.html en movil (a.flex)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `about.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 181px fuera de la pantalla · docs/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.flex deja de salirse.

### se-sale: docs/* en movil (a.flex)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `about.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 181px fuera de la pantalla · docs/posts/2025-07-05-oracle/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.flex deja de salirse.

### se-sale: docs/* en movil (p)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `about.body · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 141px fuera de la pantalla · docs/about/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.prose p deja de salirse.

### se-sale: index.html en movil (span.text-base)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `index.njk.faq.entries[0].question · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 141px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.text-base deja de salirse.

### se-sale: index.html en movil (p)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `index.njk.faq.entries[0].answer · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 181px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.pt-6 p deja de salirse.

## Límites que habría que poner en el panel (propuesta automática)

- `about.title`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; pegado-de-word
- `about.date`: fecha-texto
- `about.body`: cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word
- `index.njk.layout`: guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word; solo-invisible
- `index.njk.promotion.text`: guardar siempre como texto; no aceptar código HTML
- `index.njk.faq.title`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `index.njk.faq.entries`: no guardar elementos a medias
- `index.njk.faq.entries[0].question`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `index.njk.faq.entries[0].answer`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word
- `index.njk.body`: no aceptar código HTML
