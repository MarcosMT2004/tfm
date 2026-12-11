# Cliente Torpe · Mairie d'Ajat (k1n0b0n, MIT) · ajat-mairie

- Fecha: 2026-12-11 14:35 (UTC)
- Campos del panel probados: 103
- Cambios raros probados: 623 (341 realistas con Pages CMS)
- Cambios que rompen algo: **309** (69 realistas)
- Cambios que paran la publicación entera: **9**
- Fallos distintos (firmas): **19** → frenado: 1, no-publica: 3, se-sale: 15
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **32**
- Tiempo: 10.6 min
- De ellos, con cambios que el panel deja guardar (realistas): **21**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · correo-largo → se-sale | 12 | `ouverture-du-nouveau-site.title · correo-largo` | se-sale: index.html en movil (p.a-la-une-resume) |
| string · vaciar → frenado | 8 | `environs.cover.credit.author · vaciar` | frenado: … |
| rich-text · correo-largo → se-sale | 7 | `ouverture-du-nouveau-site.body · correo-largo` | se-sale: actualites/* en movil (a) |
| string · larguisimo → frenado | 7 | `environs.cover.credit.licenseUrl · larguisimo` | frenado: … |
| image · vaciar → frenado | 4 | `environs.cover.image · vaciar` | frenado: … |
| image · foto-borrada → no-publica | 4 | `environs.cover.image · foto-borrada` | no-publica: Image de couverture introuvable : «…» (attendue dans src… |
| image · sube-no-es-imagen → no-publica | 4 | `environs.cover.image · sube-no-es-imagen` | no-publica: http… |
| number · decimal → frenado | 3 | `acte-naissance.order · decimal` | frenado: … |
| string · solo-espacios → frenado | 3 | `environs.cover.credit.licenseUrl · solo-espacios` | frenado: … |
| string · codigo-html → frenado | 3 | `environs.cover.credit.licenseUrl · codigo-html` | frenado: … |
| text · correo-largo → se-sale | 2 | `ouverture-du-nouveau-site.summary · correo-largo` | se-sale: index.html en movil (p.a-la-une-resume) |
| string · correo-largo → frenado | 2 | `environs.cover.credit.licenseUrl · correo-largo` | frenado: … |
| object · vaciar → frenado | 2 | `mairie.mairie.address · vaciar` | frenado: … |
| string · palabra-sin-espacios → se-sale | 1 | `ouverture-du-nouveau-site.title · palabra-sin-espacios` | se-sale: index.html en movil (p.a-la-une-resume) |
| number · negativo → frenado | 1 | `salle-des-fetes.salle.capacity · negativo` | frenado: … |
| object · quitar-lista → frenado | 1 | `liens.liens.items · quitar-lista` | frenado: … |
| text · vaciar → frenado | 1 | `environs.cover.alt · vaciar` | frenado: … |
| text · solo-espacios → frenado | 1 | `environs.cover.alt · solo-espacios` | frenado: … |
| object · vaciar → no-publica | 1 | `mairie.mairie · vaciar` | no-publica: src… : entrée «…» introuvable. |
| string · palabra-sin-espacios → frenado | 1 | `mairie.mairie.email · palabra-sin-espacios` | frenado: … |
| text · palabra-sin-espacios → se-sale | 1 | `mairie.mairie.hoursNote · palabra-sin-espacios` | se-sale: index.html en movil (p.a-la-une-resume) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · numero → frenado | 39 |
| string · nulo → frenado | 39 |
| string · vaciar → frenado | 31 |
| string · larguisimo → frenado | 23 |
| string · solo-espacios → frenado | 19 |
| string · codigo-html → frenado | 19 |
| string · correo-largo → frenado | 18 |
| text · numero → frenado | 15 |
| text · nulo → frenado | 15 |
| string · correo-largo → se-sale | 12 |
| object · entrada-vacia → frenado | 10 |
| string · palabra-sin-espacios → frenado | 9 |
| boolean · texto → frenado | 8 |
| text · vaciar → frenado | 7 |
| rich-text · correo-largo → se-sale | 7 |
| text · solo-espacios → frenado | 5 |
| image · vaciar → frenado | 4 |
| image · foto-borrada → no-publica | 4 |
| image · sube-no-es-imagen → no-publica | 4 |
| number · texto → frenado | 3 |
| number · decimal → frenado | 3 |
| object · sesenta → frenado | 3 |
| text · correo-largo → se-sale | 2 |
| object · vaciar → frenado | 2 |
| string · palabra-sin-espacios → se-sale | 1 |
| date · fecha-texto → frenado | 1 |
| string[] · valor-raro → frenado | 1 |
| number · negativo → frenado | 1 |
| object · quitar-lista → frenado | 1 |
| text · codigo-html → frenado | 1 |
| object · vaciar → no-publica | 1 |
| text · palabra-sin-espacios → se-sale | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 277 cambios, en 83 campos. Tipos de cambio: numero, vaciar, nulo, fecha-texto, texto, solo-espacios, larguisimo, correo-largo, codigo-html, valor-raro, decimal, negativo, entrada-vacia, quitar-lista, palabra-sin-espacios, sesenta.
- Ejemplo: `ouverture-du-nouveau-site.title · numero` (escribe solo un número (2026) y se guarda como número). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/ajat-mairie/trabajo-2/node_modules/astro/dist/content/utils.js:83:15)     at async eval (/home/user/tfm/resultados/tmp/ajat-mairie/trabajo-2/node_modules/astro/dist/content/loaders/glob.js:231:6)
- Campos: `ouverture-du-nouveau-site.title`, `ouverture-du-nouveau-site.summary`, `ouverture-du-nouveau-site.publishDate`, `ouverture-du-nouveau-site.draft`, `acte-naissance.title`, `acte-naissance.summary`, `acte-naissance.officialUrl`, `acte-naissance.documents`, `acte-naissance.order`, `acte-naissance.draft`, `salle-des-fetes.salle.description`, `salle-des-fetes.salle.capacity`…

### no-publica: Image de couverture introuvable : «…» (attendue dans src…

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `environs.cover.image · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle:     at renderStreaming (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-3/dist/.prerender/chunks/server_DLUQjwEg.mjs:1717:29)     at async renderToString (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-3/dist/.prerender/chunks/server_DLUQjwEg.mjs:1931:9)     at async handlePages (
- Campos: `environs.cover.image`, `visuels.accueil.image`, `visuels.mairie.image`, `visuels.salle.image`

### no-publica: http…

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: sube-no-es-imagen.
- Ejemplo: `environs.cover.image · sube-no-es-imagen` (sube un archivo de texto con nombre de foto). Detalle:     at imageMetadata (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-0/node_modules/astro/dist/assets/utils/metadata.js:16:9)     at async LoadPluginContextImpl.handler (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-0/node_modules/astro/dist/assets/vite-plugin-assets.js:250:28) 
- Campos: `environs.cover.image`, `visuels.accueil.image`, `visuels.mairie.image`, `visuels.salle.image`

### no-publica: src… : entrée «…» introuvable.

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `mairie.mairie · vaciar` (deja todo el bloque vacío). Detalle: src/content/donnees/mairie.yml : entrée « mairie » introuvable.   Stack trace:     at getMairie (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-1/dist/.prerender/chunks/CreditPhoto_BBy4Qi48.mjs:6:21)

### se-sale: index.html en movil (p.a-la-une-resume)

- Lo provocan 7 cambios, en 5 campos. Tipos de cambio: correo-largo, palabra-sin-espacios.
- Ejemplo: `ouverture-du-nouveau-site.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 588px fuera de la pantalla · index.html · «Retrouvez en ligne les horaires, les actualités et les informations pratiques de»
- Campos: `ouverture-du-nouveau-site.title`, `ouverture-du-nouveau-site.summary`, `mairie.mairie.address.street`, `mairie.mairie.address.city`, `mairie.mairie.hoursNote`

### se-sale: la-mairie/index.html en movil (p)

- Lo provocan 5 cambios, en 5 campos. Tipos de cambio: correo-largo.
- Ejemplo: `mairie.mairie.name · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 238px fuera de la pantalla · la-mairie/index.html · «Le maire reçoit sur rendez-vous.»
- Campos: `mairie.mairie.name`, `mairie.mairie.address.street`, `mairie.mairie.address.city`, `mairie.mairie.email`, `mairie.mairie.hoursNote`

### se-sale: actualites/index.html en movil (p.actualite-resume)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, palabra-sin-espacios.
- Ejemplo: `ouverture-du-nouveau-site.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 588px fuera de la pantalla · actualites/index.html · «Retrouvez en ligne les horaires, les actualités et les informations pratiques de»
- Campos: `ouverture-du-nouveau-site.title`, `ouverture-du-nouveau-site.summary`

### se-sale: plan-du-site/index.html en movil (a)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `acte-naissance.title · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 278px fuera de la pantalla · plan-du-site/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `acte-naissance.title`, `environs.title`

### se-sale: decouvrir/* en movil (a)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `environs.cover.credit.license · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 103px fuera de la pantalla · decouvrir/environs/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `environs.cover.credit.license`, `environs.body`

### se-sale: mentions-legales/index.html en movil (a)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `mentions-legales.body · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 238px fuera de la pantalla · mentions-legales/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `mentions-legales.body`, `mairie.mairie.email`

### se-sale: confidentialite/index.html en movil (a)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `confidentialite.body · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 238px fuera de la pantalla · confidentialite/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `confidentialite.body`, `mairie.mairie.email`

### se-sale: accessibilite/index.html en movil (a)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `accessibilite.body · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 238px fuera de la pantalla · accessibilite/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `accessibilite.body`, `mairie.mairie.email`

### se-sale: salle-des-fetes/index.html en movil (a)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `visuels.salle.credit.license · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 103px fuera de la pantalla · salle-des-fetes/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `visuels.salle.credit.license`, `mairie.mairie.email`

### se-sale: actualites/* en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `ouverture-du-nouveau-site.body · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 238px fuera de la pantalla · actualites/ouverture-du-nouveau-site/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: demarches/* en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `acte-naissance.body · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 238px fuera de la pantalla · demarches/acte-naissance/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: liens-utiles/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `liens.liens.items[0].label · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 278px fuera de la pantalla · liens-utiles/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: piscine/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `piscine.body · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 238px fuera de la pantalla · piscine/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `visuels.accueil.credit.license · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 206px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: la-mairie/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `visuels.mairie.credit.license · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 103px fuera de la pantalla · la-mairie/index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

## Límites que habría que poner en el panel (propuesta automática)

- `ouverture-du-nouveau-site.title`: guardar siempre como texto; obligatorio; cortar palabras largas o poner máximo de letras
- `ouverture-du-nouveau-site.summary`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `ouverture-du-nouveau-site.publishDate`: fecha-texto
- `ouverture-du-nouveau-site.draft`: solo números
- `ouverture-du-nouveau-site.body`: cortar palabras largas o poner máximo de letras
- `acte-naissance.title`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `acte-naissance.summary`: obligatorio; guardar siempre como texto
- `acte-naissance.officialUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `acte-naissance.documents`: solo números
- `acte-naissance.order`: solo números; decimal
- `acte-naissance.draft`: solo números
- `acte-naissance.body`: cortar palabras largas o poner máximo de letras
- `salle-des-fetes.salle.description`: obligatorio; guardar siempre como texto
- `salle-des-fetes.salle.capacity`: solo números; negativo; decimal
- `salle-des-fetes.salle.conditions`: obligatorio; guardar siempre como texto
- `salle-des-fetes.salle.rates`: no guardar elementos a medias
- `liens.liens.items`: al menos 1 elemento; no guardar elementos a medias
- `liens.liens.items[0].label`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `liens.liens.items[0].url`: obligatorio; guardar siempre como texto; poner un máximo de letras; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `liens.liens.items[0].theme`: obligatorio; guardar siempre como texto
- `environs.title`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `environs.description`: obligatorio; guardar siempre como texto
- `environs.order`: solo números; decimal
- `environs.cover.image`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `environs.cover.alt`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `environs.cover.credit.author`: obligatorio; guardar siempre como texto
- `environs.cover.credit.license`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `environs.cover.credit.licenseUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `environs.cover.credit.sourceUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `environs.cover.credit.modified`: solo números
- `environs.draft`: solo números
- `environs.body`: cortar palabras largas o poner máximo de letras
- `piscine.title`: obligatorio; guardar siempre como texto; poner un máximo de letras
- `piscine.description`: obligatorio; guardar siempre como texto
- `piscine.draft`: solo números
- `mentions-legales.title`: obligatorio; guardar siempre como texto; poner un máximo de letras
- `piscine.body`: cortar palabras largas o poner máximo de letras
- `mentions-legales.description`: obligatorio; guardar siempre como texto
- `mentions-legales.body`: cortar palabras largas o poner máximo de letras
- `confidentialite.title`: obligatorio; guardar siempre como texto; poner un máximo de letras
- `confidentialite.description`: guardar siempre como texto; obligatorio
- `confidentialite.body`: cortar palabras largas o poner máximo de letras
- `accessibilite.title`: obligatorio; guardar siempre como texto; poner un máximo de letras
- `accessibilite.description`: obligatorio; guardar siempre como texto
- `accessibilite.body`: cortar palabras largas o poner máximo de letras
- `accueil.accueil.village`: obligatorio; guardar siempre como texto; no aceptar solo espacios; no aceptar código HTML
- `visuels.accueil.image`: foto obligatoria; no aceptar un archivo de texto con nombre de foto; no dejar borrar fotos en uso
- `visuels.accueil.alt`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `visuels.accueil.credit.author`: obligatorio; guardar siempre como texto
- `visuels.accueil.credit.license`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `visuels.accueil.credit.licenseUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `visuels.accueil.credit.sourceUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML; cortar palabras largas o poner máximo de letras
- `visuels.accueil.credit.modified`: solo números
- `visuels.mairie.image`: foto obligatoria; no aceptar un archivo de texto con nombre de foto; no dejar borrar fotos en uso
- `visuels.mairie.alt`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `visuels.mairie.credit.author`: obligatorio; guardar siempre como texto
- `visuels.mairie.credit.license`: guardar siempre como texto; obligatorio; cortar palabras largas o poner máximo de letras
- `visuels.mairie.credit.licenseUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `visuels.mairie.credit.sourceUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `visuels.mairie.credit.modified`: solo números
- `visuels.salle.image`: foto obligatoria; no aceptar un archivo de texto con nombre de foto; no dejar borrar fotos en uso
- `visuels.salle.alt`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `visuels.salle.credit.author`: obligatorio; guardar siempre como texto
- `visuels.salle.credit.license`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `visuels.salle.credit.licenseUrl`: obligatorio; no aceptar solo espacios; guardar siempre como texto; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `visuels.salle.credit.sourceUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `visuels.salle.credit.modified`: solo números
- `mairie.mairie`: obligatorio
- `mairie.mairie.name`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `mairie.mairie.address.street`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `mairie.mairie.address`: obligatorio
- `mairie.mairie.address.postalCode`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.address.city`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `mairie.mairie.phone`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.email`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours`: obligatorio
- `mairie.mairie.hours.lundi`: no guardar elementos a medias
- `mairie.mairie.hours.mardi`: no guardar elementos a medias; poner un máximo de elementos
- `mairie.mairie.hours.mardi[0].open`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.mardi[0].close`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.mercredi`: no guardar elementos a medias
- `mairie.mairie.hours.jeudi`: no guardar elementos a medias; poner un máximo de elementos
- `mairie.mairie.hours.jeudi[0].open`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.jeudi[0].close`: obligatorio; guardar siempre como texto; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; poner un máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.vendredi`: no guardar elementos a medias; poner un máximo de elementos
- `mairie.mairie.hours.vendredi[0].open`: obligatorio; guardar siempre como texto; poner un máximo de letras; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.vendredi[0].close`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.samedi`: no guardar elementos a medias
- `mairie.mairie.hours.dimanche`: no guardar elementos a medias
- `mairie.mairie.closures`: no guardar elementos a medias
- `mairie.mairie.hoursNote`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
