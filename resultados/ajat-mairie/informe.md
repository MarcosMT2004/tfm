# Cliente Torpe · Mairie d'Ajat (k1n0b0n, MIT) · ajat-mairie

- Fecha: 2026-12-10 22:37 (UTC)
- Campos del panel probados: 103
- Cambios raros probados: 562 (312 realistas con Pages CMS)
- Cambios que rompen algo: **270** (48 realistas)
- Cambios que paran la publicación entera: **9**
- Fallos distintos (firmas): **6** → frenado: 1, no-publica: 3, se-sale: 2
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **28**
- Tiempo: 9.7 min
- De ellos, con cambios que el panel deja guardar (realistas): **18**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · vaciar → frenado | 8 | `environs.cover.credit.author · vaciar` | frenado: … |
| string · larguisimo → frenado | 7 | `environs.cover.credit.licenseUrl · larguisimo` | frenado: … |
| image · vaciar → frenado | 4 | `environs.cover.image · vaciar` | frenado: … |
| image · foto-borrada → no-publica | 4 | `environs.cover.image · foto-borrada` | no-publica: Image de couverture introuvable : «…» (attendue dans src… |
| image · sube-no-es-imagen → no-publica | 4 | `environs.cover.image · sube-no-es-imagen` | no-publica: http… |
| number · decimal → frenado | 3 | `acte-naissance.order · decimal` | frenado: … |
| string · solo-espacios → frenado | 3 | `environs.cover.credit.licenseUrl · solo-espacios` | frenado: … |
| string · codigo-html → frenado | 3 | `environs.cover.credit.licenseUrl · codigo-html` | frenado: … |
| object · sesenta → frenado | 3 | `mairie.mairie.hours.mardi · sesenta` | frenado: … |
| string · palabra-sin-espacios → se-sale | 1 | `ouverture-du-nouveau-site.title · palabra-sin-espacios` | se-sale: index.html en movil (p.a-la-une-resume) |
| string[] · valor-raro → frenado | 1 | `acte-naissance.documents · valor-raro` | frenado: … |
| number · negativo → frenado | 1 | `salle-des-fetes.salle.capacity · negativo` | frenado: … |
| object · quitar-lista → frenado | 1 | `liens.liens.items · quitar-lista` | frenado: … |
| text · vaciar → frenado | 1 | `environs.cover.alt · vaciar` | frenado: … |
| text · solo-espacios → frenado | 1 | `environs.cover.alt · solo-espacios` | frenado: … |
| string · palabra-sin-espacios → frenado | 1 | `mairie.mairie.email · palabra-sin-espacios` | frenado: … |
| object · vaciar → frenado | 1 | `mairie.mairie.hours · vaciar` | frenado: … |
| text · palabra-sin-espacios → se-sale | 1 | `mairie.mairie.hoursNote · palabra-sin-espacios` | se-sale: index.html en movil (p.a-la-une-resume) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · nulo → frenado | 39 |
| string · numero → frenado | 39 |
| string · vaciar → frenado | 31 |
| string · larguisimo → frenado | 23 |
| string · solo-espacios → frenado | 19 |
| string · codigo-html → frenado | 19 |
| text · nulo → frenado | 15 |
| text · numero → frenado | 15 |
| object · entrada-vacia → frenado | 10 |
| string · palabra-sin-espacios → frenado | 9 |
| boolean · texto → frenado | 8 |
| text · vaciar → frenado | 7 |
| text · solo-espacios → frenado | 5 |
| image · vaciar → frenado | 4 |
| image · foto-borrada → no-publica | 4 |
| image · sube-no-es-imagen → no-publica | 4 |
| number · texto → frenado | 3 |
| number · decimal → frenado | 3 |
| object · sesenta → frenado | 3 |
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

- Lo provocan 259 cambios, en 83 campos. Tipos de cambio: vaciar, nulo, numero, fecha-texto, texto, solo-espacios, larguisimo, codigo-html, valor-raro, decimal, negativo, entrada-vacia, quitar-lista, palabra-sin-espacios, sesenta.
- Ejemplo: `ouverture-du-nouveau-site.title · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/ajat-mairie/trabajo-0/node_modules/astro/dist/content/utils.js:83:15)     at async eval (/home/user/tfm/resultados/tmp/ajat-mairie/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:231:6)
- Campos: `ouverture-du-nouveau-site.title`, `ouverture-du-nouveau-site.summary`, `ouverture-du-nouveau-site.publishDate`, `ouverture-du-nouveau-site.draft`, `acte-naissance.title`, `acte-naissance.summary`, `acte-naissance.officialUrl`, `acte-naissance.documents`, `acte-naissance.order`, `acte-naissance.draft`, `salle-des-fetes.salle.description`, `salle-des-fetes.salle.capacity`…

### no-publica: Image de couverture introuvable : «…» (attendue dans src…

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `environs.cover.image · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle:     at renderStreaming (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-2/dist/.prerender/chunks/server_DLUQjwEg.mjs:1717:29)     at async renderToString (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-2/dist/.prerender/chunks/server_DLUQjwEg.mjs:1931:9)     at async handlePages (
- Campos: `environs.cover.image`, `visuels.accueil.image`, `visuels.mairie.image`, `visuels.salle.image`

### no-publica: http…

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: sube-no-es-imagen.
- Ejemplo: `environs.cover.image · sube-no-es-imagen` (sube un archivo de texto con nombre de foto). Detalle:     at imageMetadata (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-3/node_modules/astro/dist/assets/utils/metadata.js:16:9)     at async LoadPluginContextImpl.handler (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-3/node_modules/astro/dist/assets/vite-plugin-assets.js:250:28) 
- Campos: `environs.cover.image`, `visuels.accueil.image`, `visuels.mairie.image`, `visuels.salle.image`

### no-publica: src… : entrée «…» introuvable.

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `mairie.mairie · vaciar` (deja todo el bloque vacío). Detalle: src/content/donnees/mairie.yml : entrée « mairie » introuvable.   Stack trace:     at getMairie (file:///home/user/tfm/resultados/tmp/ajat-mairie/trabajo-1/dist/.prerender/chunks/CreditPhoto_BBy4Qi48.mjs:6:21)

### se-sale: index.html en movil (p.a-la-une-resume)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `ouverture-du-nouveau-site.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 91px fuera de la pantalla
- Campos: `ouverture-du-nouveau-site.title`, `mairie.mairie.hoursNote`

### se-sale: actualites/index.html en movil (p.actualite-resume)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `ouverture-du-nouveau-site.title · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 91px fuera de la pantalla

## Límites que habría que poner en el panel (propuesta automática)

- `ouverture-du-nouveau-site.title`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `ouverture-du-nouveau-site.summary`: obligatorio; guardar siempre como texto
- `ouverture-du-nouveau-site.publishDate`: fecha-texto
- `ouverture-du-nouveau-site.draft`: solo números
- `acte-naissance.title`: obligatorio; guardar siempre como texto
- `acte-naissance.summary`: obligatorio; guardar siempre como texto
- `acte-naissance.officialUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `acte-naissance.documents`: solo números
- `acte-naissance.order`: solo números; decimal
- `acte-naissance.draft`: solo números
- `salle-des-fetes.salle.description`: obligatorio; guardar siempre como texto
- `salle-des-fetes.salle.capacity`: solo números; negativo; decimal
- `salle-des-fetes.salle.conditions`: obligatorio; guardar siempre como texto
- `salle-des-fetes.salle.rates`: no guardar elementos a medias
- `liens.liens.items`: al menos 1 elemento; no guardar elementos a medias
- `liens.liens.items[0].label`: obligatorio; guardar siempre como texto
- `liens.liens.items[0].url`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `liens.liens.items[0].theme`: obligatorio; guardar siempre como texto
- `environs.title`: obligatorio; guardar siempre como texto
- `environs.description`: obligatorio; guardar siempre como texto
- `environs.order`: solo números; decimal
- `environs.cover.image`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `environs.cover.alt`: obligatorio; no aceptar solo espacios; guardar siempre como texto
- `environs.cover.credit.author`: obligatorio; guardar siempre como texto
- `environs.cover.credit.license`: obligatorio; guardar siempre como texto
- `environs.cover.credit.licenseUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `environs.cover.credit.sourceUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `environs.cover.credit.modified`: solo números
- `environs.draft`: solo números
- `piscine.title`: obligatorio; guardar siempre como texto; poner un máximo de letras
- `piscine.description`: obligatorio; guardar siempre como texto
- `piscine.draft`: solo números
- `mentions-legales.title`: obligatorio; guardar siempre como texto; poner un máximo de letras
- `mentions-legales.description`: obligatorio; guardar siempre como texto
- `confidentialite.title`: obligatorio; guardar siempre como texto; poner un máximo de letras
- `confidentialite.description`: obligatorio; guardar siempre como texto
- `accessibilite.title`: obligatorio; guardar siempre como texto; poner un máximo de letras
- `accessibilite.description`: obligatorio; guardar siempre como texto
- `accueil.accueil.village`: obligatorio; guardar siempre como texto; no aceptar solo espacios; no aceptar código HTML
- `visuels.accueil.image`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `visuels.accueil.alt`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `visuels.accueil.credit.author`: obligatorio; guardar siempre como texto
- `visuels.accueil.credit.license`: obligatorio; guardar siempre como texto
- `visuels.accueil.credit.licenseUrl`: obligatorio; no aceptar solo espacios; guardar siempre como texto; poner un máximo de letras; no aceptar código HTML
- `visuels.accueil.credit.sourceUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `visuels.accueil.credit.modified`: solo números
- `visuels.mairie.image`: foto obligatoria; no aceptar un archivo de texto con nombre de foto; no dejar borrar fotos en uso
- `visuels.mairie.alt`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `visuels.mairie.credit.author`: obligatorio; guardar siempre como texto
- `visuels.mairie.credit.license`: obligatorio; guardar siempre como texto
- `visuels.mairie.credit.licenseUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `visuels.mairie.credit.sourceUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `visuels.mairie.credit.modified`: solo números
- `visuels.salle.image`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `visuels.salle.alt`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `visuels.salle.credit.author`: obligatorio; guardar siempre como texto
- `visuels.salle.credit.license`: obligatorio; guardar siempre como texto
- `visuels.salle.credit.licenseUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `visuels.salle.credit.sourceUrl`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML
- `visuels.salle.credit.modified`: solo números
- `mairie.mairie.name`: obligatorio; guardar siempre como texto
- `mairie.mairie`: obligatorio
- `mairie.mairie.address`: obligatorio
- `mairie.mairie.address.street`: obligatorio; guardar siempre como texto
- `mairie.mairie.address.postalCode`: obligatorio; guardar siempre como texto; poner un máximo de letras; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.address.city`: obligatorio; guardar siempre como texto
- `mairie.mairie.phone`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.email`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours`: obligatorio
- `mairie.mairie.hours.lundi`: no guardar elementos a medias
- `mairie.mairie.hours.mardi`: no guardar elementos a medias; poner un máximo de elementos
- `mairie.mairie.hours.mardi[0].open`: obligatorio; no aceptar solo espacios; guardar siempre como texto; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.mardi[0].close`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.mercredi`: no guardar elementos a medias
- `mairie.mairie.hours.jeudi`: no guardar elementos a medias; poner un máximo de elementos
- `mairie.mairie.hours.jeudi[0].open`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML; cortar palabras largas o poner máximo de letras
- `mairie.mairie.hours.jeudi[0].close`: obligatorio; poner un máximo de letras; guardar siempre como texto; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.vendredi`: no guardar elementos a medias; poner un máximo de elementos
- `mairie.mairie.hours.vendredi[0].open`: obligatorio; guardar siempre como texto; no aceptar solo espacios; no aceptar código HTML; poner un máximo de letras; cortar palabras largas o poner máximo de letras
- `mairie.mairie.hours.vendredi[0].close`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `mairie.mairie.hours.samedi`: no guardar elementos a medias
- `mairie.mairie.hours.dimanche`: no guardar elementos a medias
- `mairie.mairie.closures`: no guardar elementos a medias
- `mairie.mairie.hoursNote`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
