# Cliente Torpe · Mairie d'Ajat (k1n0b0n, MIT) · ajat-mairie-azar-1

- Fecha: 2026-12-11 06:50 (UTC)
- Campos del panel probados: 103
- Cambios raros probados: 623 (113 realistas con Pages CMS)
- Cambios que rompen algo: **507** (28 realistas)
- Cambios que paran la publicación entera: **7**
- Fallos distintos (firmas): **6** → frenado: 1, no-publica: 2, se-sale: 3
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **55**
- Tiempo: 6.5 min
- De ellos, con cambios que el panel deja guardar (realistas): **11**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · azar-borrar → frenado | 7 | `visuels.salle.credit.author · azar-borrar #125` | frenado: … |
| string · azar-texto-largo → frenado | 4 | `accessibilite.title · azar-texto-largo #23` | frenado: … |
| string · azar-texto-corto → frenado | 2 | `environs.cover.credit.sourceUrl · azar-texto-corto #42` | frenado: … |
| string · azar-texto-largo → se-sale | 2 | `mairie.mairie.name · azar-texto-largo #81` | se-sale: la-mairie/index.html en movil (p) |
| number · azar-decimal → frenado | 2 | `environs.order · azar-decimal #256` | frenado: … |
| rich-text · azar-texto-largo → se-sale | 1 | `piscine.body · azar-texto-largo #17` | se-sale: piscine/index.html en movil (em) |
| image · azar-borrar → frenado | 1 | `visuels.salle.image · azar-borrar #133` | frenado: … |
| number · azar-entero → frenado | 1 | `salle-des-fetes.salle.capacity · azar-entero #247` | frenado: … |
| object · azar-borrar → frenado | 1 | `mairie.mairie.hours · azar-borrar #309` | frenado: … |
| text · azar-texto-corto → frenado | 1 | `environs.cover.alt · azar-texto-corto #423` | frenado: … |
| text · azar-borrar → frenado | 1 | `environs.cover.alt · azar-borrar #459` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · azar-nulo → frenado | 24 |
| string · azar-decimal → frenado | 23 |
| string · azar-lista-vacia → frenado | 23 |
| string · azar-si-no → frenado | 20 |
| string · azar-borrar → frenado | 20 |
| string · azar-entero → frenado | 18 |
| string · azar-vacio → frenado | 18 |
| object · azar-texto-largo → frenado | 13 |
| string · azar-texto-corto → frenado | 12 |
| string · azar-texto-largo → frenado | 12 |
| object · azar-si-no → frenado | 12 |
| object · azar-nulo → frenado | 12 |
| object · azar-entero → frenado | 11 |
| object · azar-decimal → frenado | 11 |
| object · azar-vacio → frenado | 10 |
| text · azar-entero → frenado | 9 |
| text · azar-nulo → frenado | 9 |
| text · azar-lista-vacia → frenado | 8 |
| object · azar-texto-corto → frenado | 7 |
| object · azar-lista-vacia → frenado | 7 |
| text · azar-si-no → frenado | 6 |
| boolean · azar-vacio → frenado | 5 |
| boolean · azar-entero → frenado | 5 |
| text · azar-decimal → frenado | 4 |
| text · azar-borrar → frenado | 4 |
| boolean · azar-texto-corto → frenado | 4 |
| boolean · azar-nulo → frenado | 4 |
| number · azar-texto-largo → frenado | 3 |
| image · azar-texto-largo → no-publica | 3 |
| image · azar-decimal → frenado | 3 |
| image · azar-si-no → frenado | 3 |
| number · azar-si-no → frenado | 3 |
| text · azar-vacio → frenado | 3 |
| boolean · azar-texto-largo → frenado | 3 |
| text · azar-texto-largo → frenado | 3 |
| image · azar-entero → frenado | 2 |
| boolean · azar-lista-vacia → frenado | 2 |
| string · azar-texto-largo → se-sale | 2 |
| image · azar-nulo → frenado | 2 |
| number · azar-texto-corto → frenado | 2 |
| boolean · azar-decimal → frenado | 2 |
| number · azar-nulo → frenado | 2 |
| number · azar-decimal → frenado | 2 |
| date · azar-lista-vacia → frenado | 1 |
| rich-text · azar-texto-largo → se-sale | 1 |
| image · azar-borrar → frenado | 1 |
| number · azar-vacio → frenado | 1 |
| number · azar-entero → frenado | 1 |
| object · azar-borrar → no-publica | 1 |
| object · azar-borrar → frenado | 1 |
| text · azar-texto-corto → frenado | 1 |
| number · azar-lista-vacia → frenado | 1 |
| image · azar-texto-corto → no-publica | 1 |
| date · azar-texto-corto → frenado | 1 |
| date · azar-texto-largo → frenado | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 497 cambios, en 96 campos. Tipos de cambio: azar-texto-corto, azar-entero, azar-decimal, azar-texto-largo, azar-lista-vacia, azar-vacio, azar-borrar, azar-si-no, azar-nulo.
- Ejemplo: `visuels.mairie.credit · azar-texto-corto #0` (valor al azar). Detalle:     at getEntryData (/home/user/tfm/resultados/tmp/ajat-mairie-azar-1/trabajo-0/node_modules/astro/dist/content/utils.js:83:15)     at async Object.load (/home/user/tfm/resultados/tmp/ajat-mairie-azar-1/trabajo-0/node_modules/astro/dist/content/loaders/file.js:115:4)     at async #doSync (file:///ho
- Campos: `visuels.mairie.credit`, `mairie.mairie.hours.jeudi[0].open`, `mairie.mairie.hoursNote`, `environs.order`, `visuels.mairie.credit.author`, `liens.liens.items`, `visuels.mairie.credit.licenseUrl`, `piscine.description`, `liens.liens.items[0].label`, `visuels.accueil.credit.license`, `environs.cover.credit.license`, `visuels.salle.credit.licenseUrl`…

### no-publica: Image de couverture introuvable : «…» (attendue dans src…

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: azar-texto-largo, azar-texto-corto.
- Ejemplo: `visuels.accueil.image · azar-texto-largo #37` (valor al azar). Detalle: Image de couverture introuvable : « €_@?"kPf/Th==G.WITYWS-7k(;Jm<RcLIJnLs tDY=9Q?G<!XPMá7E?8z84CyO€f"ñsLQ6@SvT,O;íDé!p&y-HB=éuA0DMiXlhl » (attendue dans src/assets/images/).   Stack trace:     at resoudreImage (file:///home/user/tfm/resultados/tmp/ajat-mairie-azar-1/trabajo-0/dist/.prerender/chunks/
- Campos: `visuels.accueil.image`, `visuels.mairie.image`, `environs.cover.image`

### no-publica: src… : entrée «…» introuvable.

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-borrar.
- Ejemplo: `mairie.mairie · azar-borrar #255` (valor al azar). Detalle: src/content/donnees/mairie.yml : entrée « mairie » introuvable.   Stack trace:     at getMairie (file:///home/user/tfm/resultados/tmp/ajat-mairie-azar-1/trabajo-1/dist/.prerender/chunks/CreditPhoto_C2tij8nh.mjs:6:21)

### se-sale: la-mairie/index.html en movil (p)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `mairie.mairie.name · azar-texto-largo #81` (valor al azar). Detalle: 161px fuera de la pantalla · la-mairie/index.html · «Le maire reçoit sur rendez-vous.»
- Campos: `mairie.mairie.name`, `mairie.mairie.address.city`

### se-sale: piscine/index.html en movil (em)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `piscine.body · azar-texto-largo #17` (valor al azar). Detalle: 139px fuera de la pantalla · piscine/index.html · «E@áTEá)&fúSKmMPuU>Yd’X b¡é¡(%9c.Q<Z5q_qVxsJjdLf6pBP€Y<IIUBJ1PTkz0dnv4Ge(eiñqm_1_»

### se-sale: index.html en movil (p.a-la-une-resume)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `mairie.mairie.address.city · azar-texto-largo #389` (valor al azar). Detalle: 434px fuera de la pantalla · index.html · «Retrouvez en ligne les horaires, les actualités et les informations pratiques de»

## Límites que habría que poner en el panel (propuesta automática)

- `visuels.mairie.credit`: azar-texto-corto; azar-decimal; azar-lista-vacia; azar-nulo; azar-entero
- `mairie.mairie.hours.jeudi[0].open`: azar-entero; azar-texto-corto; azar-vacio; azar-si-no; azar-decimal
- `mairie.mairie.hoursNote`: azar-decimal; azar-entero; azar-si-no; azar-nulo
- `environs.order`: azar-texto-largo; azar-si-no; azar-vacio; azar-decimal; azar-lista-vacia; azar-texto-corto; azar-nulo
- `visuels.mairie.credit.author`: azar-decimal; azar-lista-vacia; azar-nulo; azar-vacio; azar-borrar
- `liens.liens.items`: azar-entero; azar-decimal; azar-nulo; azar-si-no; azar-texto-largo
- `visuels.mairie.credit.licenseUrl`: azar-entero; azar-borrar; azar-lista-vacia; azar-nulo; azar-si-no; azar-decimal
- `piscine.description`: azar-lista-vacia; azar-entero; azar-si-no
- `liens.liens.items[0].label`: azar-entero; azar-si-no; azar-decimal
- `visuels.accueil.credit.license`: azar-vacio; azar-nulo; azar-si-no; azar-entero; azar-decimal
- `environs.cover.credit.license`: azar-vacio; azar-si-no; azar-nulo; azar-decimal; azar-lista-vacia
- `visuels.salle.credit.licenseUrl`: azar-decimal; azar-nulo; azar-borrar; azar-lista-vacia
- `ouverture-du-nouveau-site.publishDate`: azar-lista-vacia; azar-texto-corto; azar-texto-largo
- `mairie.mairie.address.city`: azar-vacio; azar-borrar; azar-lista-vacia; azar-nulo; azar-texto-largo; azar-entero
- `piscine.body`: azar-texto-largo
- `visuels.mairie`: azar-texto-largo; azar-vacio
- `environs.cover.credit.sourceUrl`: azar-decimal; azar-texto-corto; azar-lista-vacia
- `accessibilite.title`: azar-texto-largo; azar-vacio; azar-borrar; azar-si-no; azar-nulo
- `environs.cover.credit`: azar-entero; azar-texto-largo
- `liens.liens`: azar-decimal; azar-si-no; azar-texto-largo; azar-vacio
- `mairie.mairie.hours.samedi`: azar-vacio; azar-decimal
- `visuels.salle.alt`: azar-borrar; azar-entero; azar-lista-vacia; azar-vacio; azar-si-no
- `visuels.accueil.credit.sourceUrl`: azar-texto-corto; azar-decimal; azar-nulo
- `mairie.mairie.hours.mardi[0].close`: azar-lista-vacia; azar-decimal; azar-texto-largo; azar-nulo; azar-entero; azar-vacio; azar-si-no
- `visuels.accueil.image`: azar-texto-largo; azar-si-no
- `environs.cover`: azar-decimal; azar-texto-corto; azar-texto-largo
- `visuels.salle.credit.author`: azar-lista-vacia; azar-borrar; azar-decimal; azar-entero
- `visuels.mairie.image`: azar-decimal; azar-si-no; azar-texto-largo; azar-texto-corto
- `mairie.mairie`: azar-texto-corto; azar-lista-vacia; azar-si-no; azar-borrar
- `acte-naissance.documents`: azar-nulo; azar-entero; azar-texto-largo; azar-vacio; azar-texto-corto; azar-decimal
- `ouverture-du-nouveau-site.draft`: azar-texto-corto; azar-nulo; azar-vacio
- `visuels.salle.credit`: azar-entero; azar-nulo; azar-si-no; azar-texto-corto
- `visuels.salle.credit.sourceUrl`: azar-texto-largo; azar-lista-vacia; azar-si-no; azar-nulo; azar-texto-corto; azar-entero
- `mairie.mairie.email`: azar-borrar; azar-vacio; azar-si-no; azar-lista-vacia
- `mairie.mairie.closures`: azar-vacio; azar-texto-largo; azar-decimal
- `mentions-legales.title`: azar-nulo; azar-borrar; azar-si-no; azar-lista-vacia; azar-texto-largo
- `acte-naissance.title`: azar-vacio; azar-si-no; azar-lista-vacia
- `environs.cover.image`: azar-entero; azar-nulo; azar-texto-largo; azar-decimal
- `acte-naissance.summary`: azar-borrar; azar-nulo; azar-decimal; azar-vacio
- `salle-des-fetes.salle.description`: azar-si-no; azar-lista-vacia; azar-nulo
- `environs.title`: azar-borrar; azar-entero; azar-decimal; azar-lista-vacia; azar-si-no; azar-nulo
- `liens.liens.items[0].url`: azar-decimal; azar-borrar; azar-texto-largo; azar-lista-vacia; azar-texto-corto; azar-si-no; azar-nulo
- `acte-naissance.draft`: azar-lista-vacia; azar-vacio; azar-nulo; azar-texto-corto; azar-entero; azar-decimal
- `visuels.mairie.credit.sourceUrl`: azar-nulo; azar-si-no
- `mairie.mairie.hours.vendredi`: azar-vacio; azar-nulo; azar-si-no; azar-entero; azar-decimal
- `mairie.mairie.hours.vendredi[0].open`: azar-entero; azar-vacio; azar-decimal; azar-texto-corto
- `mairie.mairie.address.postalCode`: azar-entero; azar-texto-corto; azar-lista-vacia; azar-nulo
- `visuels.mairie.credit.license`: azar-nulo; azar-entero
- `visuels.salle`: azar-texto-largo; azar-nulo; azar-lista-vacia; azar-si-no; azar-decimal
- `confidentialite.description`: azar-nulo; azar-si-no; azar-lista-vacia; azar-texto-largo
- `mairie.mairie.name`: azar-texto-largo; azar-decimal; azar-borrar; azar-vacio
- `ouverture-du-nouveau-site.title`: azar-vacio; azar-entero; azar-texto-largo; azar-lista-vacia; azar-texto-corto; azar-nulo; azar-si-no
- `visuels.mairie.alt`: azar-lista-vacia; azar-borrar; azar-texto-largo
- `visuels.accueil`: azar-nulo; azar-lista-vacia; azar-texto-largo; azar-decimal; azar-vacio
- `visuels.salle.image`: azar-nulo; azar-borrar; azar-si-no; azar-entero; azar-decimal
- `salle-des-fetes.salle`: azar-lista-vacia; azar-nulo
- `environs.draft`: azar-texto-corto; azar-entero; azar-nulo
- `mairie.mairie.hours.dimanche`: azar-entero; azar-vacio; azar-nulo
- `mairie.mairie.hours.vendredi[0].close`: azar-decimal; azar-borrar; azar-texto-largo; azar-nulo; azar-texto-corto
- `salle-des-fetes.salle.rates`: azar-texto-largo; azar-si-no; azar-entero; azar-decimal; azar-nulo
- `accessibilite.description`: azar-entero; azar-nulo; azar-lista-vacia
- `visuels.mairie.credit.modified`: azar-entero; azar-texto-largo; azar-texto-corto; azar-vacio
- `mairie.mairie.address`: azar-texto-corto; azar-entero; azar-nulo; azar-texto-largo
- `mairie.mairie.hours.jeudi[0].close`: azar-decimal; azar-nulo; azar-texto-largo
- `visuels.accueil.credit`: azar-texto-largo; azar-lista-vacia; azar-entero; azar-texto-corto
- `salle-des-fetes.salle.capacity`: azar-texto-corto; azar-entero; azar-nulo; azar-texto-largo; azar-si-no; azar-decimal
- `accueil.accueil.village`: azar-entero; azar-vacio; azar-decimal; azar-nulo
- `acte-naissance.order`: azar-si-no; azar-texto-largo
- `mairie.mairie.hours.mardi[0].open`: azar-lista-vacia; azar-borrar; azar-decimal; azar-vacio
- `mairie.mairie.hours.mardi`: azar-vacio; azar-si-no
- `environs.cover.credit.modified`: azar-decimal
- `environs.cover.credit.author`: azar-nulo; azar-borrar; azar-decimal; azar-entero; azar-lista-vacia
- `salle-des-fetes.salle.conditions`: azar-si-no; azar-nulo; azar-entero
- `piscine.title`: azar-si-no; azar-texto-largo; azar-borrar; azar-nulo; azar-lista-vacia
- `mairie.mairie.hours`: azar-texto-largo; azar-vacio; azar-borrar; azar-decimal
- `mairie.mairie.hours.mercredi`: azar-texto-corto; azar-nulo; azar-entero
- `mentions-legales.description`: azar-nulo; azar-lista-vacia; azar-entero
- `liens.liens.items[0].theme`: azar-decimal; azar-nulo; azar-vacio; azar-borrar; azar-entero
- `ouverture-du-nouveau-site.cover`: azar-si-no; azar-lista-vacia
- `accueil.accueil`: azar-texto-largo; azar-nulo; azar-vacio; azar-si-no
- `visuels.accueil.credit.licenseUrl`: azar-texto-corto; azar-lista-vacia; azar-texto-largo; azar-borrar
- `visuels.accueil.credit.modified`: azar-vacio; azar-nulo; azar-texto-largo
- `visuels.accueil.credit.author`: azar-lista-vacia; azar-si-no; azar-borrar
- `environs.description`: azar-entero
- `mairie.mairie.address.street`: azar-borrar; azar-entero; azar-decimal
- `environs.cover.credit.licenseUrl`: azar-vacio; azar-texto-largo; azar-texto-corto; azar-lista-vacia
- `acte-naissance.officialUrl`: azar-lista-vacia; azar-nulo; azar-decimal
- `piscine.draft`: azar-lista-vacia; azar-texto-largo; azar-vacio; azar-entero
- `visuels.salle.credit.modified`: azar-entero
- `ouverture-du-nouveau-site.summary`: azar-entero; azar-decimal
- `mairie.mairie.hours.jeudi`: azar-si-no; azar-entero
- `mairie.mairie.hours.lundi`: azar-si-no
- `visuels.salle.credit.license`: azar-si-no; azar-vacio
- `confidentialite.title`: azar-si-no; azar-vacio; azar-borrar
- `environs.cover.alt`: azar-texto-corto; azar-borrar
- `visuels.accueil.alt`: azar-nulo; azar-texto-largo; azar-lista-vacia
- `mairie.mairie.phone`: azar-si-no; azar-entero
