# Cliente Torpe · Photography portfolio (mason2048, MIT) · photography-portfolio-template

- Fecha: 2026-12-10 22:07 (UTC)
- Campos del panel probados: 43
- Cambios raros probados: 284 (202 realistas con Pages CMS)
- Cambios que rompen algo: **144** (100 realistas)
- Cambios que paran la publicación entera: **28**
- Fallos distintos (firmas): **13** → despliegue: 1, no-publica: 1, se-sale: 11
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **34**
- Tiempo: 6.5 min

## Fallos por causa

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · palabra-sin-espacios → despliegue | 13 |
| string · nulo → despliegue | 12 |
| string · vaciar → despliegue | 11 |
| string · numero → despliegue | 10 |
| string · solo-espacios → despliegue | 10 |
| string · larguisimo → despliegue | 10 |
| string · codigo-html → despliegue | 9 |
| string · palabra-sin-espacios → se-sale | 5 |
| image · vaciar → no-publica | 4 |
| image · foto-borrada → no-publica | 4 |
| image · sube-no-es-imagen → no-publica | 4 |
| text · vaciar → no-publica | 4 |
| text · nulo → no-publica | 4 |
| text · numero → no-publica | 4 |
| image · sube-pesada → despliegue | 4 |
| text · larguisimo → despliegue | 4 |
| text · solo-espacios → despliegue | 4 |
| text · codigo-html → despliegue | 4 |
| text · palabra-sin-espacios → despliegue | 3 |
| text · numero → despliegue | 3 |
| string · codigo-html → se-sale | 2 |
| text · nulo → despliegue | 2 |
| image · sube-cortada → despliegue | 2 |
| image · sube-alargada → despliegue | 2 |
| image · sube-gigante → despliegue | 2 |
| text · vaciar → despliegue | 2 |
| string · vaciar → no-publica | 1 |
| string · nulo → no-publica | 1 |
| string · larguisimo → no-publica | 1 |
| object · entrada-vacia → no-publica | 1 |
| number · vaciar → despliegue | 1 |
| number · negativo → despliegue | 1 |
| number · enorme → despliegue | 1 |
| number · decimal → despliegue | 1 |

## Fallos distintos

### despliegue: archivo de más de 25 MB

- Lo provocan 111 cambios, en 28 campos. Tipos de cambio: sube-pesada, vaciar, numero, palabra-sin-espacios, nulo, larguisimo, solo-espacios, codigo-html, sube-cortada, sube-alargada, sube-gigante, negativo, enorme, decimal.
- Ejemplo: `coast-and-night.photos[0].image · sube-pesada` (sube una foto de unos 27 MB (como un original de cámara)). Detalle: assets/images/torpe-pesada.png (25.8 MB)
- Campos: `coast-and-night.photos[0].image`, `site.title`, `site.description`, `site.url`, `coast-and-night.cover`, `site.language`, `site.themeColor`, `site.themeAccent`, `site.themeAccentDark`, `site.author`, `site.heroImage`, `site.heroAlt`…

### no-publica: [11ty] Problem writing Eleventy templates:

- Lo provocan 28 cambios, en 10 campos. Tipos de cambio: vaciar, nulo, larguisimo, foto-borrada, sube-no-es-imagen, numero, entrada-vacia.
- Ejemplo: `coast-and-night.slug · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: [11ty]     at async TemplateWriter.write (file:///home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-1/node_modules/@11ty/eleventy/src/TemplateWriter.js:430:38) [11ty]     at async Eleventy.executeBuild (file:///home/user/tfm/resultados/tmp/photography-portfolio-template/trabajo-1/n
- Campos: `coast-and-night.slug`, `coast-and-night.cover`, `coast-and-night.coverAlt`, `coast-and-night.photos`, `coast-and-night.photos[0].image`, `coast-and-night.photos[0].alt`, `site.heroImage`, `site.heroAlt`, `site.aboutImage`, `site.aboutImageAlt`

### se-sale: projects/* en movil (dd)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios, codigo-html.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 555px fuera de la pantalla
- Campos: `coast-and-night.title`, `coast-and-night.slug`

### se-sale: projects/* en ordenador (h1)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios, codigo-html.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 213px fuera de la pantalla
- Campos: `coast-and-night.title`, `coast-and-night.slug`

### se-sale: projects/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 292px fuera de la pantalla

### se-sale: projects/* en movil (strong)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 1px fuera de la pantalla

### se-sale: projects/index.html en ordenador (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `coast-and-night.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 415px fuera de la pantalla

### se-sale: index.html en movil (a.brand)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.name · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 133px fuera de la pantalla

### se-sale: 404.html en movil (a.brand)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.name · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 133px fuera de la pantalla

### se-sale: projects/* en movil (a.brand)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.name · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 133px fuera de la pantalla

### se-sale: projects/index.html en movil (a.brand)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.name · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 133px fuera de la pantalla

### se-sale: index.html en movil (img)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.aboutHeading · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 283px fuera de la pantalla

### se-sale: index.html en movil (strong)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `site.contactHeading · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 176px fuera de la pantalla

## Límites que habría que poner en el panel (propuesta automática)

- `coast-and-night.slug`: obligatorio; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `coast-and-night.title`: cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `coast-and-night.cover`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto de unos 27 MB (como un original de cámara)
- `coast-and-night.coverAlt`: obligatorio; guardar siempre como texto
- `coast-and-night.photos`: no guardar elementos a medias
- `coast-and-night.photos[0].image`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto de unos 27 MB (como un original de cámara)
- `coast-and-night.photos[0].alt`: obligatorio; guardar siempre como texto
- `site.name`: cortar palabras largas o poner máximo de letras
- `site.title`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `site.description`: obligatorio; poner un máximo de letras
- `site.url`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `site.language`: obligatorio; no aceptar solo espacios; cortar palabras largas o poner máximo de letras
- `site.themeColor`: obligatorio; guardar siempre como texto; poner un máximo de letras; no aceptar código HTML
- `site.themeAccent`: obligatorio; poner un máximo de letras; cortar palabras largas o poner máximo de letras
- `site.themeAccentDark`: obligatorio; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `site.author`: obligatorio; no aceptar solo espacios; cortar palabras largas o poner máximo de letras
- `site.heroImage`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto muy estrecha y alta (60 × 3000); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `site.heroAlt`: obligatorio; guardar siempre como texto; no aceptar solo espacios; cortar palabras largas o poner máximo de letras
- `site.heroTitleLine1`: obligatorio; guardar siempre como texto; poner un máximo de letras; cortar palabras largas o poner máximo de letras
- `site.heroTitleLine2`: obligatorio; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `site.heroTopicOne`: obligatorio; guardar siempre como texto; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `site.heroTopicTwo`: obligatorio; guardar siempre como texto; poner un máximo de letras; no aceptar solo espacios; no aceptar código HTML
- `site.heroTopicThree`: obligatorio; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; poner un máximo de letras
- `site.aboutHeading`: obligatorio; guardar siempre como texto; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `site.aboutText`: obligatorio; guardar siempre como texto; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `site.aboutTextSecondary`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `site.aboutImage`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto de unos 27 MB (como un original de cámara); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto muy estrecha y alta (60 × 3000)
- `site.aboutImageAlt`: obligatorio; guardar siempre como texto; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `site.contactHeading`: obligatorio; guardar siempre como texto; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `site.contactText`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `site.contactUrl`: obligatorio; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras
- `site.contactLabel`: obligatorio; guardar siempre como texto; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `site.footerTagline`: obligatorio; guardar siempre como texto; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `site.copyrightStartYear`: obligatorio; negativo; enorme; decimal
