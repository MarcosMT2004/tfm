# Cliente Torpe · Mairie d'Ajat (k1n0b0n, MIT) · ajat-mairie-azar-3

- Fecha: 2026-12-11 06:50 (UTC)
- Campos del panel probados: 103
- Cambios raros probados: 623 (118 realistas con Pages CMS)
- Cambios que rompen algo: **482** (24 realistas)
- Cambios que paran la publicación entera: **7**
- Fallos distintos (firmas): **9** → frenado: 1, no-publica: 2, se-sale: 6
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **51**
- Tiempo: 6.4 min
- De ellos, con cambios que el panel deja guardar (realistas): **10**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · azar-borrar → frenado | 4 | `visuels.salle.credit.licenseUrl · azar-borrar #56` | frenado: … |
| string · azar-texto-corto → frenado | 3 | `mairie.mairie.email · azar-texto-corto #33` | frenado: … |
| string · azar-texto-largo → se-sale | 3 | `liens.liens.items[0].label · azar-texto-largo #116` | se-sale: liens-utiles/index.html en movil (a) |
| number · azar-decimal → frenado | 2 | `salle-des-fetes.salle.capacity · azar-decimal #94` | frenado: … |
| string · azar-texto-largo → frenado | 2 | `environs.cover.credit.sourceUrl · azar-texto-largo #142` | frenado: … |
| image · azar-borrar → frenado | 2 | `visuels.salle.image · azar-borrar #271` | frenado: … |
| text · azar-texto-corto → frenado | 1 | `environs.cover.alt · azar-texto-corto #252` | frenado: … |
| text · azar-texto-largo → se-sale | 1 | `mairie.mairie.hoursNote · azar-texto-largo #384` | se-sale: index.html en movil (p.a-la-une-resume) |
| text · azar-borrar → frenado | 1 | `environs.cover.alt · azar-borrar #494` | frenado: … |
| object · azar-borrar → frenado | 1 | `mairie.mairie.hours · azar-borrar #549` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · azar-nulo → frenado | 22 |
| string · azar-lista-vacia → frenado | 22 |
| string · azar-vacio → frenado | 21 |
| string · azar-decimal → frenado | 20 |
| string · azar-si-no → frenado | 19 |
| string · azar-entero → frenado | 18 |
| object · azar-si-no → frenado | 16 |
| string · azar-texto-largo → frenado | 15 |
| string · azar-texto-corto → frenado | 13 |
| string · azar-borrar → frenado | 13 |
| object · azar-decimal → frenado | 11 |
| object · azar-nulo → frenado | 10 |
| object · azar-entero → frenado | 10 |
| object · azar-texto-largo → frenado | 10 |
| object · azar-texto-corto → frenado | 9 |
| text · azar-entero → frenado | 9 |
| object · azar-vacio → frenado | 9 |
| object · azar-lista-vacia → frenado | 9 |
| text · azar-lista-vacia → frenado | 9 |
| text · azar-nulo → frenado | 8 |
| text · azar-si-no → frenado | 8 |
| boolean · azar-texto-corto → frenado | 6 |
| text · azar-decimal → frenado | 6 |
| text · azar-vacio → frenado | 6 |
| text · azar-texto-largo → frenado | 5 |
| boolean · azar-entero → frenado | 4 |
| text · azar-borrar → frenado | 4 |
| boolean · azar-decimal → frenado | 4 |
| image · azar-texto-largo → no-publica | 4 |
| boolean · azar-lista-vacia → frenado | 4 |
| boolean · azar-vacio → frenado | 3 |
| boolean · azar-texto-largo → frenado | 3 |
| string · azar-texto-largo → se-sale | 3 |
| text · azar-texto-corto → frenado | 3 |
| image · azar-vacio → frenado | 2 |
| boolean · azar-nulo → frenado | 2 |
| number · azar-decimal → frenado | 2 |
| number · azar-nulo → frenado | 2 |
| number · azar-lista-vacia → frenado | 2 |
| image · azar-borrar → frenado | 2 |
| image · azar-decimal → frenado | 2 |
| image · azar-entero → frenado | 2 |
| number · azar-si-no → frenado | 2 |
| image · azar-lista-vacia → frenado | 2 |
| object · azar-borrar → no-publica | 1 |
| number · azar-vacio → frenado | 1 |
| date · azar-vacio → frenado | 1 |
| date · azar-lista-vacia → frenado | 1 |
| text · azar-texto-largo → se-sale | 1 |
| image · azar-texto-corto → no-publica | 1 |
| object · azar-borrar → frenado | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 471 cambios, en 94 campos. Tipos de cambio: azar-vacio, azar-entero, azar-texto-corto, azar-si-no, azar-nulo, azar-decimal, azar-lista-vacia, azar-texto-largo, azar-borrar.
- Ejemplo: `mairie.mairie.hours.mardi[0].open · azar-vacio #2` (valor al azar). Detalle:     at getEntryData (/home/user/tfm/resultados/tmp/ajat-mairie-azar-3/trabajo-2/node_modules/astro/dist/content/utils.js:83:15)     at async Object.load (/home/user/tfm/resultados/tmp/ajat-mairie-azar-3/trabajo-2/node_modules/astro/dist/content/loaders/file.js:115:4)     at async #doSync (file:///ho
- Campos: `mairie.mairie.hours.mardi[0].open`, `visuels.salle.image`, `visuels.mairie.credit.modified`, `visuels.accueil.credit`, `mentions-legales.description`, `piscine.description`, `visuels.accueil.credit.licenseUrl`, `visuels.salle`, `mairie.mairie.hours.dimanche`, `visuels.salle.credit`, `visuels.salle.credit.modified`, `environs.draft`…

### no-publica: Image de couverture introuvable : «…» (attendue dans src…

- Lo provocan 5 cambios, en 4 campos. Tipos de cambio: azar-texto-largo, azar-texto-corto.
- Ejemplo: `environs.cover.image · azar-texto-largo #125` (valor al azar). Detalle:     at renderStreaming (file:///home/user/tfm/resultados/tmp/ajat-mairie-azar-3/trabajo-0/dist/.prerender/chunks/server_DLUQjwEg.mjs:1717:29)     at async renderToString (file:///home/user/tfm/resultados/tmp/ajat-mairie-azar-3/trabajo-0/dist/.prerender/chunks/server_DLUQjwEg.mjs:1931:9)     at async
- Campos: `environs.cover.image`, `visuels.accueil.image`, `visuels.mairie.image`, `visuels.salle.image`

### no-publica: src… : entrée «…» introuvable.

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: azar-borrar.
- Ejemplo: `mairie.mairie · azar-borrar #41` (valor al azar). Detalle: src/content/donnees/mairie.yml : entrée « mairie » introuvable.   Stack trace:     at getMairie (file:///home/user/tfm/resultados/tmp/ajat-mairie-azar-3/trabajo-3/dist/.prerender/chunks/CreditPhoto_Mc3VLI36.mjs:6:21)

### se-sale: index.html en movil (p.a-la-une-resume)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `mairie.mairie.hoursNote · azar-texto-largo #384` (valor al azar). Detalle: 1034px fuera de la pantalla · index.html · «Retrouvez en ligne les horaires, les actualités et les informations pratiques de»
- Campos: `mairie.mairie.hoursNote`, `mairie.mairie.address.street`

### se-sale: la-mairie/index.html en movil (p)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `mairie.mairie.hoursNote · azar-texto-largo #384` (valor al azar). Detalle: 654px fuera de la pantalla · la-mairie/index.html · «:((@jo:wTH"1áhíP80MW&!VWOT,Ej(bkE0CvZxwMV'6xk&ój>H Y.2b¿Pr__b.yeYíd;'6SFEnCKFDs9»
- Campos: `mairie.mairie.hoursNote`, `mairie.mairie.address.street`

### se-sale: liens-utiles/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `liens.liens.items[0].label · azar-texto-largo #116` (valor al azar). Detalle: 217px fuera de la pantalla · liens-utiles/index.html · «ejK011=EPd)yytP1WLq1C<z4K D6íqi.1@jyLVT.uM!-r=r3%dmbefW-.ó0eCáV;_JVFíLyakgf8RrUJ»

### se-sale: decouvrir/* en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `environs.cover.credit.license · azar-texto-largo #139` (valor al azar). Detalle: 470px fuera de la pantalla · decouvrir/environs/index.html · «TXX a1¿eiGWg€2.GEyOoMLd=%e,4ñe7SeZ9N'Nt&¡PpT.SEgGtLf9z9OjuW#y)€zIk0úP@8!YLkíe&ú!»

### se-sale: index.html en ordenador (address)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `mairie.mairie.hoursNote · azar-texto-largo #384` (valor al azar). Detalle: 147px fuera de la pantalla · index.html · «Le Bourg, 24210 Ajat · Plan d'accès (nouveau site, OpenStreetMap)»

### se-sale: la-mairie/index.html en ordenador (p)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `mairie.mairie.hoursNote · azar-texto-largo #384` (valor al azar). Detalle: 61px fuera de la pantalla · la-mairie/index.html · «:((@jo:wTH"1áhíP80MW&!VWOT,Ej(bkE0CvZxwMV'6xk&ój>H Y.2b¿Pr__b.yeYíd;'6SFEnCKFDs9»

## Límites que habría que poner en el panel (propuesta automática)

- `mairie.mairie.hours.mardi[0].open`: azar-vacio; azar-texto-corto; azar-texto-largo; azar-borrar; azar-si-no
- `visuels.salle.image`: azar-vacio; azar-borrar; azar-texto-largo; azar-lista-vacia
- `visuels.mairie.credit.modified`: azar-entero; azar-texto-corto; azar-nulo
- `visuels.accueil.credit`: azar-texto-corto; azar-vacio; azar-decimal; azar-texto-largo; azar-si-no
- `mentions-legales.description`: azar-entero; azar-texto-largo; azar-nulo; azar-decimal
- `piscine.description`: azar-entero; azar-si-no; azar-nulo; azar-lista-vacia
- `visuels.accueil.credit.licenseUrl`: azar-si-no; azar-nulo; azar-entero; azar-borrar; azar-lista-vacia; azar-texto-largo; azar-texto-corto; azar-decimal
- `visuels.salle`: azar-si-no; azar-texto-corto; azar-lista-vacia; azar-vacio
- `mairie.mairie.hours.dimanche`: azar-nulo; azar-si-no
- `visuels.salle.credit`: azar-si-no; azar-lista-vacia
- `visuels.salle.credit.modified`: azar-texto-corto; azar-texto-largo; azar-decimal
- `environs.draft`: azar-entero
- `accessibilite.title`: azar-entero; azar-lista-vacia; azar-nulo
- `mairie.mairie.hours.vendredi[0].close`: azar-decimal; azar-texto-largo; azar-vacio; azar-texto-corto; azar-lista-vacia; azar-borrar
- `mairie.mairie`: azar-texto-corto; azar-borrar; azar-texto-largo; azar-lista-vacia; azar-decimal; azar-si-no; azar-entero
- `mairie.mairie.hours.vendredi[0].open`: azar-nulo; azar-decimal; azar-vacio; azar-texto-largo; azar-borrar; azar-lista-vacia
- `environs.cover.credit.licenseUrl`: azar-decimal; azar-nulo; azar-vacio; azar-lista-vacia; azar-borrar
- `visuels.mairie.credit`: azar-entero; azar-texto-largo; azar-nulo; azar-lista-vacia; azar-si-no; azar-vacio; azar-decimal
- `mairie.mairie.email`: azar-nulo; azar-lista-vacia; azar-texto-corto; azar-si-no; azar-entero
- `acte-naissance.summary`: azar-nulo; azar-decimal; azar-vacio; azar-borrar; azar-si-no
- `environs.title`: azar-lista-vacia; azar-vacio; azar-texto-largo; azar-borrar; azar-entero
- `mairie.mairie.hours.lundi`: azar-si-no; azar-texto-corto; azar-decimal; azar-vacio; azar-nulo
- `mairie.mairie.hours.mercredi`: azar-si-no; azar-texto-largo; azar-nulo; azar-vacio; azar-entero
- `salle-des-fetes.salle.rates`: azar-texto-corto; azar-si-no
- `ouverture-du-nouveau-site.draft`: azar-vacio; azar-decimal; azar-texto-corto; azar-texto-largo; azar-lista-vacia
- `visuels.salle.credit.author`: azar-entero; azar-nulo; azar-lista-vacia
- `mairie.mairie.name`: azar-nulo; azar-decimal; azar-lista-vacia; azar-si-no
- `mairie.mairie.hours.samedi`: azar-vacio; azar-texto-largo
- `environs.cover.alt`: azar-si-no; azar-texto-largo; azar-nulo; azar-texto-corto; azar-entero; azar-borrar; azar-lista-vacia
- `mentions-legales.title`: azar-entero; azar-decimal; azar-texto-corto; azar-texto-largo
- `mairie.mairie.address.postalCode`: azar-decimal; azar-texto-largo
- `ouverture-du-nouveau-site.title`: azar-nulo; azar-si-no; azar-decimal; azar-lista-vacia; azar-entero; azar-vacio; azar-borrar
- `visuels.mairie.credit.license`: azar-entero; azar-nulo; azar-lista-vacia; azar-decimal
- `acte-naissance.title`: azar-nulo; azar-vacio; azar-borrar; azar-si-no; azar-decimal; azar-texto-largo
- `acte-naissance.officialUrl`: azar-nulo; azar-texto-corto; azar-vacio
- `visuels.accueil.alt`: azar-entero; azar-borrar; azar-texto-largo; azar-lista-vacia; azar-vacio
- `visuels.salle.credit.licenseUrl`: azar-borrar; azar-texto-largo; azar-entero; azar-lista-vacia
- `ouverture-du-nouveau-site.summary`: azar-entero; azar-lista-vacia; azar-borrar; azar-vacio
- `mairie.mairie.closures`: azar-decimal; azar-nulo; azar-texto-largo
- `visuels.salle.credit.license`: azar-si-no; azar-lista-vacia
- `environs.cover.credit`: azar-vacio; azar-decimal
- `liens.liens.items[0].url`: azar-lista-vacia; azar-si-no; azar-vacio; azar-decimal; azar-texto-largo; azar-entero
- `environs.cover.credit.modified`: azar-vacio; azar-texto-largo; azar-entero; azar-texto-corto
- `mairie.mairie.hours.jeudi[0].open`: azar-texto-corto; azar-si-no; azar-texto-largo; azar-decimal; azar-vacio; azar-lista-vacia; azar-entero
- `visuels.accueil`: azar-si-no; azar-entero; azar-texto-largo; azar-texto-corto; azar-decimal
- `liens.liens.items[0].theme`: azar-lista-vacia; azar-si-no; azar-entero; azar-nulo
- `visuels.accueil.credit.modified`: azar-nulo; azar-vacio; azar-decimal; azar-lista-vacia; azar-texto-corto
- `accueil.accueil`: azar-si-no; azar-nulo; azar-decimal; azar-vacio
- `ouverture-du-nouveau-site.cover`: azar-lista-vacia; azar-texto-largo; azar-si-no
- `visuels.accueil.credit.author`: azar-lista-vacia; azar-decimal
- `environs.description`: azar-nulo; azar-decimal; azar-entero; azar-si-no
- `mairie.mairie.hours.jeudi[0].close`: azar-texto-corto; azar-entero; azar-vacio
- `visuels.accueil.credit.license`: azar-vacio; azar-si-no; azar-nulo
- `mairie.mairie.address.street`: azar-entero; azar-vacio; azar-si-no; azar-texto-largo; azar-lista-vacia
- `accueil.accueil.village`: azar-texto-largo; azar-lista-vacia; azar-decimal; azar-vacio; azar-nulo; azar-entero
- `salle-des-fetes.salle`: azar-lista-vacia; azar-entero; azar-decimal; azar-texto-largo
- `salle-des-fetes.salle.capacity`: azar-decimal; azar-lista-vacia; azar-nulo; azar-vacio
- `environs.order`: azar-nulo; azar-si-no; azar-lista-vacia; azar-decimal
- `visuels.mairie.credit.licenseUrl`: azar-si-no; azar-entero; azar-nulo; azar-decimal; azar-lista-vacia
- `liens.liens.items`: azar-si-no; azar-texto-corto; azar-entero; azar-texto-largo; azar-decimal
- `liens.liens.items[0].label`: azar-texto-largo; azar-decimal; azar-nulo; azar-borrar
- `mairie.mairie.hours.vendredi`: azar-entero; azar-nulo
- `visuels.accueil.credit.sourceUrl`: azar-nulo; azar-decimal; azar-texto-corto; azar-texto-largo; azar-entero; azar-si-no
- `environs.cover.image`: azar-texto-largo; azar-decimal; azar-entero; azar-lista-vacia; azar-borrar
- `mairie.mairie.phone`: azar-texto-corto; azar-vacio; azar-borrar
- `mairie.mairie.address`: azar-si-no; azar-entero; azar-lista-vacia; azar-nulo; azar-texto-corto
- `environs.cover.credit.sourceUrl`: azar-texto-largo; azar-nulo; azar-vacio; azar-si-no; azar-decimal; azar-texto-corto
- `visuels.mairie.credit.sourceUrl`: azar-nulo; azar-texto-corto; azar-vacio; azar-si-no; azar-entero
- `environs.cover.credit.license`: azar-texto-largo; azar-lista-vacia; azar-decimal; azar-entero; azar-vacio
- `liens.liens`: azar-lista-vacia; azar-si-no
- `visuels.mairie.credit.author`: azar-nulo; azar-si-no; azar-lista-vacia; azar-vacio
- `confidentialite.title`: azar-borrar; azar-lista-vacia
- `piscine.draft`: azar-texto-corto; azar-lista-vacia
- `visuels.salle.alt`: azar-si-no; azar-decimal; azar-vacio; azar-texto-corto
- `mairie.mairie.address.city`: azar-decimal; azar-nulo
- `visuels.mairie.alt`: azar-nulo; azar-texto-corto; azar-lista-vacia; azar-vacio; azar-texto-largo
- `accessibilite.description`: azar-entero; azar-lista-vacia; azar-decimal
- `visuels.mairie.image`: azar-vacio; azar-entero; azar-texto-largo; azar-decimal
- `salle-des-fetes.salle.description`: azar-si-no; azar-nulo
- `environs.cover`: azar-decimal; azar-vacio; azar-lista-vacia
- `mairie.mairie.hours.jeudi`: azar-nulo; azar-si-no; azar-entero
- `acte-naissance.documents`: azar-texto-corto; azar-vacio; azar-nulo
- `acte-naissance.draft`: azar-lista-vacia; azar-decimal; azar-entero
- `environs.cover.credit.author`: azar-borrar; azar-nulo; azar-si-no
- `mairie.mairie.hours`: azar-nulo; azar-texto-corto; azar-borrar
- `ouverture-du-nouveau-site.publishDate`: azar-vacio; azar-lista-vacia
- `piscine.title`: azar-decimal; azar-vacio
- `mairie.mairie.hoursNote`: azar-texto-largo; azar-entero; azar-si-no
- `visuels.salle.credit.sourceUrl`: azar-si-no; azar-texto-largo
- `visuels.accueil.image`: azar-texto-corto; azar-texto-largo
- `acte-naissance.order`: azar-si-no
- `mairie.mairie.hours.mardi[0].close`: azar-vacio; azar-texto-largo
- `visuels.mairie`: azar-entero
- `salle-des-fetes.salle.conditions`: azar-si-no; azar-lista-vacia
- `confidentialite.description`: azar-lista-vacia
