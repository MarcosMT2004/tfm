# Cliente Torpe · webpage · webpage

- Fecha: 2026-12-12 13:53 (UTC)
- Campos del panel probados: 12
- Cambios raros probados: 79 (59 realistas con Pages CMS)
- Cambios que rompen algo: **30** (11 realistas)
- Cambios que paran la publicación entera: **5**
- Fallos distintos (firmas): **13** → foto-recortada: 4, frenado: 1, no-publica: 3, se-sale: 5
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **18**
- Tiempo: 8.3 min
- De ellos, con cambios que el panel deja guardar (realistas): **9**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| image · foto-borrada → no-publica | 2 | `first-post.heroImage · foto-borrada` | no-publica: … |
| image · sube-no-es-imagen → no-publica | 2 | `first-post.heroImage · sube-no-es-imagen` | no-publica: http… |
| string · correo-largo → se-sale | 1 | `first-post.title · correo-largo` | se-sale: blog/* en movil (p) |
| string · palabra-sin-espacios → se-sale | 1 | `first-post.title · palabra-sin-espacios` | se-sale: blog/* en movil (p) |
| string · pegado-de-word → se-sale | 1 | `first-post.title · pegado-de-word` | se-sale: blog/* en movil (p) |
| text · correo-largo → se-sale | 1 | `first-post.description · correo-largo` | se-sale: blog/index.html en movil (p.text-[0.97rem]) |
| text · pegado-de-word → se-sale | 1 | `first-post.description · pegado-de-word` | se-sale: blog/index.html en movil (p.text-[0.97rem]) |
| image · sube-alargada → foto-recortada | 1 | `first-post.heroImage · sube-alargada` | foto-recortada: blog/index.html en movil (/_astro/torpe-alargada.CulxXEbo_96YEy.webp) |
| image · sube-vertical → foto-recortada | 1 | `first-post.heroImage · sube-vertical` | foto-recortada: blog/index.html en movil (/_astro/torpe-vertical.DleUIbBK_Z2u6j8b.webp) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| date · fecha-texto → frenado | 4 |
| string · nulo → frenado | 2 |
| string · vaciar → frenado | 2 |
| string · numero → frenado | 2 |
| text · vaciar → frenado | 2 |
| text · nulo → frenado | 2 |
| text · numero → frenado | 2 |
| date · vaciar → frenado | 2 |
| image · foto-borrada → no-publica | 2 |
| image · sube-no-es-imagen → no-publica | 2 |
| string · correo-largo → se-sale | 1 |
| string · palabra-sin-espacios → se-sale | 1 |
| string · pegado-de-word → se-sale | 1 |
| text · correo-largo → se-sale | 1 |
| text · pegado-de-word → se-sale | 1 |
| image · sube-alargada → foto-recortada | 1 |
| image · sube-vertical → foto-recortada | 1 |
| string[] · valor-raro → no-publica | 1 |

## Avisos que ya estaban sin tocar nada (no se cuentan)

- foto-recortada: acerca/index.html en movil (/_astro/luisalberto.Dz1fFvPN_Z12wvmk.webp) (/_astro/luisalberto.Dz1fFvPN_Z12wvmk.webp · se corta el 53 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/alexis.HlLQQHE3_1iKPMz.webp) (/_astro/alexis.HlLQQHE3_1iKPMz.webp · se corta el 50 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/mariana.DlbUIdQf_Z2omaYH.webp) (/_astro/mariana.DlbUIdQf_Z2omaYH.webp · se corta el 42 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/adriana.D-a0gYiH_L9FpI.webp) (/_astro/adriana.D-a0gYiH_L9FpI.webp · se corta el 41 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/leonardo.CEaoVlB4_ZirPDQ.webp) (/_astro/leonardo.CEaoVlB4_ZirPDQ.webp · se corta el 49 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/imelda.DH2fu04w_2uclCo.webp) (/_astro/imelda.DH2fu04w_2uclCo.webp · se corta el 45 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/andrea.UoaWfxpG_2uYqtU.webp) (/_astro/andrea.UoaWfxpG_2uYqtU.webp · se corta el 45 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/mike.BmmLBLEG_W7kPx.webp) (/_astro/mike.BmmLBLEG_W7kPx.webp · se corta el 48 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/lalo.D7rn70XI_Z1jjJNB.webp) (/_astro/lalo.D7rn70XI_Z1jjJNB.webp · se corta el 53 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en movil (/_astro/fonseca.cWzc1Gqj_Z2m5Avi.webp) (/_astro/fonseca.cWzc1Gqj_Z2m5Avi.webp · se corta el 53 % de la foto · acerca/index.html)
- error-js: blog/*: Bokeh is not defined (Bokeh is not defined)
- error-js: results/*: Bokeh is not defined (Bokeh is not defined)
- foto-recortada: acerca/index.html en ordenador (/_astro/luisalberto.Dz1fFvPN_Z12wvmk.webp) (/_astro/luisalberto.Dz1fFvPN_Z12wvmk.webp · se corta el 44 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en ordenador (/_astro/lalo.D7rn70XI_Z1jjJNB.webp) (/_astro/lalo.D7rn70XI_Z1jjJNB.webp · se corta el 44 % de la foto · acerca/index.html)
- foto-recortada: acerca/index.html en ordenador (/_astro/fonseca.cWzc1Gqj_Z2m5Avi.webp) (/_astro/fonseca.cWzc1Gqj_Z2m5Avi.webp · se corta el 43 % de la foto · acerca/index.html)

## Fallos distintos

### foto-recortada: blog/index.html en movil (/_astro/torpe-alargada.CulxXEbo_96YEy.webp)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-alargada.
- Ejemplo: `first-post.heroImage · sube-alargada` (sube una foto muy estrecha y alta (60 × 3000)). Detalle: /_astro/torpe-alargada.CulxXEbo_96YEy.webp · se corta el 99 % de la foto · blog/index.html

### foto-recortada: blog/index.html en ordenador (/_astro/torpe-alargada.CulxXEbo_96YEy.webp)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-alargada.
- Ejemplo: `first-post.heroImage · sube-alargada` (sube una foto muy estrecha y alta (60 × 3000)). Detalle: /_astro/torpe-alargada.CulxXEbo_96YEy.webp · se corta el 99 % de la foto · blog/index.html

### foto-recortada: blog/index.html en movil (/_astro/torpe-vertical.DleUIbBK_Z2u6j8b.webp)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-vertical.
- Ejemplo: `first-post.heroImage · sube-vertical` (sube una foto vertical de móvil (900 × 1600) donde la web espera una apaisada). Detalle: /_astro/torpe-vertical.DleUIbBK_Z2u6j8b.webp · se corta el 65 % de la foto · blog/index.html

### foto-recortada: blog/index.html en ordenador (/_astro/torpe-vertical.DleUIbBK_Z2u6j8b.webp)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-vertical.
- Ejemplo: `first-post.heroImage · sube-vertical` (sube una foto vertical de móvil (900 × 1600) donde la web espera una apaisada). Detalle: /_astro/torpe-vertical.DleUIbBK_Z2u6j8b.webp · se corta el 58 % de la foto · blog/index.html

### frenado: …

- Lo provocan 18 cambios, en 8 campos. Tipos de cambio: nulo, vaciar, numero, fecha-texto.
- Ejemplo: `first-post.title · nulo` (el campo queda guardado como «null»). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/webpage/trabajo-1/node_modules/astro/dist/content/utils.js:121:9)     at async eval (/home/user/tfm/resultados/tmp/webpage/trabajo-1/node_modules/astro/dist/content/loaders/glob.js:225:13)
- Campos: `first-post.title`, `first-post.description`, `first-post.pubDate`, `first-post.updatedDate`, `first-project.title`, `first-project.description`, `first-project.pubDate`, `first-project.updatedDate`

### no-publica: …

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `first-post.heroImage · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle:   Stack trace:     at PluginContextImpl.handler (file:///home/user/tfm/resultados/tmp/webpage/trabajo-3/node_modules/astro/dist/content/vite-plugin-content-assets.js:42:19)     at async plugin.<computed> (file:///home/user/tfm/resultados/tmp/webpage/trabajo-3/node_modules/rolldown/dist/shared/bindin
- Campos: `first-post.heroImage`, `first-project.heroImage`

### no-publica: http…

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-no-es-imagen.
- Ejemplo: `first-post.heroImage · sube-no-es-imagen` (sube un archivo de texto con nombre de foto). Detalle:     at imageMetadata (file:///home/user/tfm/resultados/tmp/webpage/trabajo-2/node_modules/astro/dist/assets/utils/metadata.js:8:11)     at async LoadPluginContextImpl.handler (file:///home/user/tfm/resultados/tmp/webpage/trabajo-2/node_modules/astro/dist/assets/vite-plugin-assets.js:281:33)     at a
- Campos: `first-post.heroImage`, `first-project.heroImage`

### no-publica: Missing parameter: tag

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: valor-raro.
- Ejemplo: `first-post.tags · valor-raro` (deja un elemento vacío). Detalle:     at file:///home/user/tfm/resultados/tmp/webpage/trabajo-2/dist/.prerender/prerender-entry.CR9X1830.mjs:2102:36     at file:///home/user/tfm/resultados/tmp/webpage/trabajo-2/dist/.prerender/prerender-entry.CR9X1830.mjs:2102:19     at findPathItemByKey (file:///home/user/tfm/resultados/tmp/webpage

### se-sale: blog/* en movil (p)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: correo-largo, palabra-sin-espacios, pegado-de-word.
- Ejemplo: `first-post.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 997px fuera de la pantalla · blog/first-post/index.html · «El sitio tiene un score de accesibilidad de 100 en Lighthouse, lo que significa »
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en article.post-page deja de salirse.

### se-sale: blog/index.html en movil (span)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `first-post.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 373px fuera de la pantalla · blog/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h3.text-lg span deja de salirse.

### se-sale: blog/* en ordenador (p)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `first-post.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 624px fuera de la pantalla · blog/first-post/index.html · «El sitio tiene un score de accesibilidad de 100 en Lighthouse, lo que significa »
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en article.post-page deja de salirse.

### se-sale: blog/index.html en movil (p.text-[0.97rem])

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `first-post.description · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 255px fuera de la pantalla · blog/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p.text-[0.97rem] deja de salirse.

### se-sale: blog/index.html en ordenador (span)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `first-post.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 161px fuera de la pantalla · blog/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h3.text-lg span deja de salirse.

## Límites que habría que poner en el panel (propuesta automática)

- `first-post.title`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; pegado-de-word
- `first-post.description`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras; pegado-de-word
- `first-post.pubDate`: obligatorio; fecha-texto
- `first-post.updatedDate`: fecha-texto
- `first-post.heroImage`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto muy estrecha y alta (60 × 3000); no aceptar una foto vertical de móvil (900 × 1600) donde la web espera una apaisada
- `first-post.tags`: solo números
- `first-project.title`: obligatorio; guardar siempre como texto
- `first-project.description`: obligatorio; guardar siempre como texto
- `first-project.pubDate`: obligatorio; fecha-texto
- `first-project.updatedDate`: fecha-texto
- `first-project.heroImage`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
