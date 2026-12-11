# Cliente Torpe · Photography portfolio (mason2048, MIT) · photography-portfolio-template

- Fecha: 2026-12-11 13:54 (UTC)
- Campos del panel probados: 43
- Cambios raros probados: 317 (230 realistas con Pages CMS)
- Cambios que rompen algo: **64** (32 realistas)
- Cambios que paran la publicación entera: **17**
- Fallos distintos (firmas): **31** → frenado: 5, no-publica: 6, se-sale: 20
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **31**
- Tiempo: 6.8 min
- De ellos, con cambios que el panel deja guardar (realistas): **10**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · correo-largo → se-sale | 8 | `coast-and-night.title · correo-largo` | se-sale: projects/* en movil (dd) |
| string · palabra-sin-espacios → se-sale | 4 | `coast-and-night.title · palabra-sin-espacios` | se-sale: projects/* en movil (dd) |
| image · sube-no-es-imagen → no-publica | 4 | `coast-and-night.cover · sube-no-es-imagen` | no-publica: Error: Input buffer contains unsupported image format (en src/index.njk) |
| text · correo-largo → se-sale | 4 | `coast-and-night.summary · correo-largo` | se-sale: projects/* en movil (dd) |
| text · numero → no-publica | 4 | `coast-and-night.coverAlt · numero` | no-publica: TypeError: data.substring is not a function (en src/index.njk) |
| image · foto-borrada → frenado | 2 | `coast-and-night.cover · foto-borrada` | frenado: 内容检查失败：1 个错误，3 个提醒。 |
| image · sube-pesada → frenado | 2 | `coast-and-night.cover · sube-pesada` | frenado: 内容检查失败：1 个错误，3 个提醒。 |
| image · foto-borrada → no-publica | 2 | `site.heroImage · foto-borrada` | no-publica: Error: ENOENT: no such file or directory, stat «…» (en src/index.njk) |
| string · numero → frenado | 1 | `coast-and-night.slug · numero` | frenado: 内容检查失败：1 个错误，3 个提醒。 |
| string · codigo-html → se-sale | 1 | `coast-and-night.title · codigo-html` | se-sale: projects/* en movil (dd) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · correo-largo → se-sale | 8 |
| string · vaciar → frenado | 5 |
| string · palabra-sin-espacios → se-sale | 4 |
| image · sube-no-es-imagen → no-publica | 4 |
| text · correo-largo → se-sale | 4 |
| text · numero → no-publica | 4 |
| text · vaciar → frenado | 3 |
| text · nulo → no-publica | 3 |
| image · vaciar → frenado | 2 |
| image · foto-borrada → frenado | 2 |
| image · sube-pesada → frenado | 2 |
| image · vaciar → no-publica | 2 |
| image · foto-borrada → no-publica | 2 |
| text · vaciar → no-publica | 2 |
| string · nulo → frenado | 1 |
| string · numero → frenado | 1 |
| string · solo-espacios → frenado | 1 |
| string · larguisimo → frenado | 1 |
| string · palabra-sin-espacios → frenado | 1 |
| string · correo-largo → frenado | 1 |
| string · codigo-html → frenado | 1 |
| string · codigo-html → se-sale | 1 |
| number · vaciar → frenado | 1 |
| boolean · vaciar → frenado | 1 |
| object · quitar-lista → frenado | 1 |
| object · lista-vacia → frenado | 1 |
| object · entrada-vacia → frenado | 1 |
| object · sesenta → frenado | 1 |
| text · nulo → frenado | 1 |
| select · vaciar → frenado | 1 |
| select · opcion-rara → frenado | 1 |

## Fallos distintos

### frenado: 内容检查失败：1 个错误，3 个提醒。

- Lo provocan 17 cambios, en 12 campos. Tipos de cambio: vaciar, numero, foto-borrada, sube-pesada, nulo, opcion-rara.
- Ejemplo: `coast-and-night.title · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: 错误：coast-and-night.json: 缺少 title  内容检查失败：1 个错误，3 个提醒。
- Campos: `coast-and-night.title`, `coast-and-night.slug`, `coast-and-night.location`, `coast-and-night.period`, `coast-and-night.category`, `coast-and-night.summary`, `coast-and-night.cover`, `coast-and-night.coverAlt`, `coast-and-night.order`, `coast-and-night.photos[0].image`, `coast-and-night.photos[0].alt`, `coast-and-night.photos[0].layout`

### frenado: 内容检查失败：2 个错误，3 个提醒。

- Lo provocan 7 cambios, en 2 campos. Tipos de cambio: nulo, solo-espacios, larguisimo, palabra-sin-espacios, correo-largo, codigo-html, vaciar.
- Ejemplo: `coast-and-night.slug · nulo` (el campo queda guardado como «null»). Detalle: 错误：coast-and-night.json: 文件名应与 slug 一致  内容检查失败：2 个错误，3 个提醒。
- Campos: `coast-and-night.slug`, `coast-and-night.cover`

### frenado: 内容检查失败：1 个错误，2 个提醒。

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: vaciar, lista-vacia, sesenta.
- Ejemplo: `coast-and-night.published · vaciar` (deja la casilla sin valor). Detalle: 错误：coast-and-night.json: 缺少 published  内容检查失败：1 个错误，2 个提醒。
- Campos: `coast-and-night.published`, `coast-and-night.photos`

### frenado: 内容检查失败：3 个错误，3 个提醒。

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: vaciar, entrada-vacia.
- Ejemplo: `coast-and-night.slug · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: 错误：coast-and-night.json: 文件名应与 slug 一致  内容检查失败：3 个错误，3 个提醒。
- Campos: `coast-and-night.slug`, `coast-and-night.photos`

### frenado: 内容检查失败：2 个错误，2 个提醒。

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `coast-and-night.photos · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: 错误：coast-and-night.json: photos 至少需要 1 张  内容检查失败：2 个错误，2 个提醒。

### no-publica: Error: Missing alt text for image: … (en src/index.njk)

- Lo provocan 5 cambios, en 3 campos. Tipos de cambio: nulo, vaciar.
- Ejemplo: `coast-and-night.coverAlt · nulo` (el campo queda guardado como «null»). Detalle: [11ty]     at eval (eval at _compile (/home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-2/node_modules/nunjucks/src/environment.js:527:18), <anonymous>:104:1) [11ty]     at eval (eval at _compile (/home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-2/node_modules/
- Campos: `coast-and-night.coverAlt`, `site.heroAlt`, `site.aboutImageAlt`

### no-publica: Error: ENOENT: no such file or directory, stat «…» (en src/index.njk)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: vaciar, foto-borrada.
- Ejemplo: `site.heroImage · vaciar` (quita la foto (Pages CMS borra el campo)). Detalle: [11ty]     at ShortcodeFunction.run (file:///home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-0/node_modules/@11ty/eleventy/src/Engines/Nunjucks.js:237:28) [11ty]     at Template.root [as rootRenderFunc] (eval at _compile (/home/user/tfm/resultados/tmp/photography-portfolio-templa
- Campos: `site.heroImage`, `site.aboutImage`

### no-publica: Error: Input buffer contains unsupported image format (en src/index.njk)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: sube-no-es-imagen.
- Ejemplo: `coast-and-night.cover · sube-no-es-imagen` (sube un archivo de texto con nombre de foto). Detalle: [11ty]     at Image.resize (/home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-3/node_modules/@11ty/eleventy-img/src/image.js:654:47) [11ty]     at /home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-3/node_modules/@11ty/eleventy-img/src/image.js:850:21 [11ty]     
- Campos: `coast-and-night.cover`, `site.heroImage`, `site.aboutImage`

### no-publica: TypeError: data.substring is not a function (en src/index.njk)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: numero.
- Ejemplo: `coast-and-night.coverAlt · numero` (escribe solo un número (2026) y se guarda como número). Detalle: [11ty]     at mapObjectToHTML (/home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-0/node_modules/@11ty/eleventy-img/src/generate-html.js:178:40) [11ty]     at Function.generateHTML (/home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-0/node_modules/@11ty/eleventy-i
- Campos: `coast-and-night.coverAlt`, `site.heroAlt`, `site.aboutImageAlt`

### no-publica: Error: Input buffer contains unsupported image format (en src/projects/project.njk)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-no-es-imagen.
- Ejemplo: `coast-and-night.photos[0].image · sube-no-es-imagen` (sube un archivo de texto con nombre de foto). Detalle: [11ty]     at Image.resize (/home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-2/node_modules/@11ty/eleventy-img/src/image.js:654:47) [11ty]     at /home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-2/node_modules/@11ty/eleventy-img/src/image.js:850:21 [11ty]     

### no-publica: TypeError: data.substring is not a function (en src/projects/project.njk)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `coast-and-night.photos[0].alt · numero` (escribe solo un número (2026) y se guarda como número). Detalle: [11ty]     at mapObjectToHTML (/home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-0/node_modules/@11ty/eleventy-img/src/generate-html.js:178:40) [11ty]     at Function.generateHTML (/home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-0/node_modules/@11ty/eleventy-i

### se-sale: projects/* en movil (dd)

- Lo provocan 7 cambios, en 5 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, codigo-html.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 555px fuera de la pantalla · projects/coast-and-night/index.html · «4 张»
- Campos: `coast-and-night.title`, `coast-and-night.location`, `coast-and-night.period`, `coast-and-night.category`, `coast-and-night.summary`

### se-sale: index.html en movil (img)

- Lo provocan 4 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `site.aboutHeading · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 283px fuera de la pantalla · index.html · «foto /assets/generated/geometric-shadow-Bq6-GEW5-640w.webp»
- Campos: `site.aboutHeading`, `site.aboutText`, `site.aboutTextSecondary`

### se-sale: index.html en movil (strong)

- Lo provocan 4 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `site.contactHeading · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 176px fuera de la pantalla · index.html · «发送邮件»
- Campos: `site.contactHeading`, `site.contactText`, `site.contactLabel`

### se-sale: projects/index.html en movil (a)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 292px fuera de la pantalla · projects/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: projects/* en movil (strong)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 1px fuera de la pantalla · projects/streets-and-markets/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: projects/* en ordenador (h1)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 213px fuera de la pantalla · projects/coast-and-night/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: projects/index.html en ordenador (a)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 415px fuera de la pantalla · projects/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: index.html en movil (span)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `coast-and-night.location · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 88px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `coast-and-night.location`, `coast-and-night.period`

### se-sale: projects/index.html en movil (span)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `coast-and-night.location · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 88px fuera de la pantalla · projects/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `coast-and-night.location`, `coast-and-night.period`

### se-sale: projects/index.html en ordenador (span)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `coast-and-night.location · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 58px fuera de la pantalla · projects/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `coast-and-night.location`, `coast-and-night.period`

### se-sale: index.html en movil (a.brand)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `site.name · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 133px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: 404.html en movil (a.brand)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `site.name · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 133px fuera de la pantalla · 404.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: projects/* en movil (a.brand)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `site.name · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 133px fuera de la pantalla · projects/coast-and-night/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: projects/index.html en movil (a.brand)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `site.name · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 133px fuera de la pantalla · projects/index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: projects/* en ordenador (dd)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `coast-and-night.period · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 111px fuera de la pantalla · projects/coast-and-night/index.html · «4 张»

### se-sale: index.html en ordenador (a.brand)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.name · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 59px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: 404.html en ordenador (a.brand)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.name · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 59px fuera de la pantalla · 404.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: projects/* en ordenador (a.brand)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.name · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 59px fuera de la pantalla · projects/coast-and-night/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: projects/index.html en ordenador (a.brand)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.name · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 59px fuera de la pantalla · projects/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: index.html en ordenador (p)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `site.contactHeading · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 404px fuera de la pantalla · index.html · «如果合作或授权使用照片，欢迎直接联系。»

## Límites que habría que poner en el panel (propuesta automática)

- `coast-and-night.title`: obligatorio; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `coast-and-night.slug`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `coast-and-night.location`: obligatorio; cortar palabras largas o poner máximo de letras
- `coast-and-night.period`: obligatorio; cortar palabras largas o poner máximo de letras
- `coast-and-night.category`: obligatorio; cortar palabras largas o poner máximo de letras
- `coast-and-night.summary`: obligatorio; cortar palabras largas o poner máximo de letras
- `coast-and-night.cover`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto de unos 27 MB (como un original de cámara)
- `coast-and-night.coverAlt`: obligatorio; guardar siempre como texto
- `coast-and-night.order`: obligatorio
- `coast-and-night.published`: obligatorio
- `coast-and-night.photos`: al menos 1 elemento; no guardar elementos a medias; poner un máximo de elementos
- `coast-and-night.photos[0].image`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto de unos 27 MB (como un original de cámara)
- `coast-and-night.photos[0].alt`: obligatorio; guardar siempre como texto
- `coast-and-night.photos[0].layout`: obligatorio; solo opciones de la lista
- `site.name`: cortar palabras largas o poner máximo de letras
- `site.heroImage`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `site.heroAlt`: obligatorio; guardar siempre como texto
- `site.aboutHeading`: cortar palabras largas o poner máximo de letras
- `site.aboutText`: cortar palabras largas o poner máximo de letras
- `site.aboutImage`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `site.aboutTextSecondary`: cortar palabras largas o poner máximo de letras
- `site.aboutImageAlt`: obligatorio; guardar siempre como texto
- `site.contactHeading`: cortar palabras largas o poner máximo de letras
- `site.contactText`: cortar palabras largas o poner máximo de letras
- `site.contactLabel`: cortar palabras largas o poner máximo de letras
