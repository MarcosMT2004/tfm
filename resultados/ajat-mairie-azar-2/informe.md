# Cliente Torpe · Mairie d'Ajat (k1n0b0n, MIT) · ajat-mairie-azar-2

- Fecha: 2026-12-11 06:50 (UTC)
- Campos del panel probados: 103
- Cambios raros probados: 623 (120 realistas con Pages CMS)
- Cambios que rompen algo: **501** (31 realistas)
- Cambios que paran la publicación entera: **7**
- Fallos distintos (firmas): **9** → frenado: 1, no-publica: 1, se-sale: 7
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **47**
- Tiempo: 6.3 min
- De ellos, con cambios que el panel deja guardar (realistas): **5**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · azar-texto-largo → se-sale | 7 | `visuels.accueil.credit.license · azar-texto-largo #7` | se-sale: index.html en movil (a) |
| string · azar-borrar → frenado | 5 | `visuels.salle.credit.author · azar-borrar #103` | frenado: … |
| image · azar-borrar → frenado | 4 | `visuels.mairie.image · azar-borrar #4` | frenado: … |
| string · azar-texto-largo → frenado | 4 | `accessibilite.title · azar-texto-largo #177` | frenado: … |
| string · azar-texto-corto → frenado | 2 | `mairie.mairie.email · azar-texto-corto #30` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · azar-vacio → frenado | 24 |
| string · azar-nulo → frenado | 22 |
| string · azar-decimal → frenado | 21 |
| string · azar-entero → frenado | 18 |
| string · azar-si-no → frenado | 18 |
| object · azar-entero → frenado | 15 |
| string · azar-borrar → frenado | 15 |
| object · azar-si-no → frenado | 15 |
| string · azar-lista-vacia → frenado | 14 |
| string · azar-texto-largo → frenado | 14 |
| object · azar-decimal → frenado | 13 |
| object · azar-nulo → frenado | 13 |
| object · azar-texto-largo → frenado | 12 |
| string · azar-texto-corto → frenado | 12 |
| object · azar-vacio → frenado | 12 |
| object · azar-lista-vacia → frenado | 10 |
| object · azar-texto-corto → frenado | 9 |
| boolean · azar-texto-largo → frenado | 8 |
| text · azar-lista-vacia → frenado | 8 |
| string · azar-texto-largo → se-sale | 7 |
| text · azar-si-no → frenado | 6 |
| boolean · azar-lista-vacia → frenado | 6 |
| text · azar-nulo → frenado | 6 |
| boolean · azar-texto-corto → frenado | 5 |
| text · azar-texto-largo → frenado | 5 |
| text · azar-entero → frenado | 5 |
| image · azar-borrar → frenado | 4 |
| boolean · azar-entero → frenado | 4 |
| text · azar-borrar → frenado | 3 |
| image · azar-texto-corto → no-publica | 3 |
| boolean · azar-decimal → frenado | 3 |
| boolean · azar-vacio → frenado | 3 |
| text · azar-decimal → frenado | 3 |
| number · azar-texto-largo → frenado | 3 |
| image · azar-lista-vacia → frenado | 3 |
| image · azar-si-no → frenado | 3 |
| image · azar-texto-largo → no-publica | 2 |
| image · azar-entero → frenado | 2 |
| image · azar-vacio → frenado | 2 |
| image · azar-nulo → frenado | 2 |
| number · azar-vacio → frenado | 2 |
| boolean · azar-nulo → frenado | 2 |
| text · azar-texto-corto → frenado | 1 |
| number · azar-nulo → frenado | 1 |
| image · azar-decimal → frenado | 1 |
| text · azar-vacio → frenado | 1 |
| number · azar-lista-vacia → frenado | 1 |

## Fallos distintos

### frenado: …

- Lo provocan 482 cambios, en 95 campos. Tipos de cambio: azar-vacio, azar-entero, azar-texto-largo, azar-borrar, azar-texto-corto, azar-decimal, azar-si-no, azar-lista-vacia, azar-nulo.
- Ejemplo: `visuels.salle.credit.license · azar-vacio #0` (valor al azar). Detalle:     at getEntryData (/home/user/tfm/resultados/tmp/ajat-mairie-azar-2/trabajo-0/node_modules/astro/dist/content/utils.js:83:15)     at async Object.load (/home/user/tfm/resultados/tmp/ajat-mairie-azar-2/trabajo-0/node_modules/astro/dist/content/loaders/file.js:115:4)     at async #doSync (file:///ho
- Campos: `visuels.salle.credit.license`, `environs.cover.credit`, `visuels.mairie.credit`, `accueil.accueil`, `visuels.mairie.image`, `visuels.accueil.credit.licenseUrl`, `liens.liens.items`, `mairie.mairie.hours.mercredi`, `mairie.mairie.name`, `acte-naissance.documents`, `salle-des-fetes.salle.rates`, `visuels.accueil.alt`…

### no-publica: Image de couverture introuvable : «…» (attendue dans src…

- Lo provocan 7 cambios, en 3 campos. Tipos de cambio: azar-texto-corto, azar-texto-largo.
- Ejemplo: `environs.cover.image · azar-texto-corto #18` (valor al azar). Detalle:     at renderStreaming (file:///home/user/tfm/resultados/tmp/ajat-mairie-azar-2/trabajo-1/dist/.prerender/chunks/server_DLUQjwEg.mjs:1717:29)     at async renderToString (file:///home/user/tfm/resultados/tmp/ajat-mairie-azar-2/trabajo-1/dist/.prerender/chunks/server_DLUQjwEg.mjs:1931:9)     at async
- Campos: `environs.cover.image`, `visuels.salle.image`, `visuels.accueil.image`

### se-sale: la-mairie/index.html en movil (p)

- Lo provocan 5 cambios, en 2 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `mairie.mairie.name · azar-texto-largo #3` (valor al azar). Detalle: 291px fuera de la pantalla · la-mairie/index.html · «Le maire reçoit sur rendez-vous.»
- Campos: `mairie.mairie.name`, `mairie.mairie.address.city`

### se-sale: index.html en movil (p.a-la-une-resume)

- Lo provocan 5 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `mairie.mairie.address.city · azar-texto-largo #28` (valor al azar). Detalle: 499px fuera de la pantalla · index.html · «Retrouvez en ligne les horaires, les actualités et les informations pratiques de»

### se-sale: index.html en movil (a)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `visuels.accueil.credit.license · azar-texto-largo #7` (valor al azar). Detalle: 25px fuera de la pantalla · index.html · «¡prN@GrdTV¡%Z,)<€GfufVu%R5G0)eródK7kx"/;r@z.wB8V0í>v8Q-úM»

### se-sale: la-mairie/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `visuels.mairie.credit.license · azar-texto-largo #41` (valor al azar). Detalle: 182px fuera de la pantalla · la-mairie/index.html · «¡_4D4gz0Uh81ko wáo.O5mR !85U.2Qf&dJDliBE%>Y5T>1Os=>&Váát!ñYc>JFdu % =Mh¿y-5mTW?R»

### se-sale: salle-des-fetes/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `visuels.salle.credit.license · azar-texto-largo #211` (valor al azar). Detalle: 6px fuera de la pantalla · salle-des-fetes/index.html · «"_qob2/xé-coGLdl@-9uwáV)€mkFD8D¡p(ET-!5xHyz_ígBAU(Hx%DVb;q.ó>RJv"GN>ó-bmKBPY!áñW»

### se-sale: liens-utiles/index.html en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `liens.liens.items[0].label · azar-texto-largo #232` (valor al azar). Detalle: 713px fuera de la pantalla · liens-utiles/index.html · «óKxp¿2Lé#tMrRp_#1póG¡!e88blhLm'K_€d:m"0ID€vR2Vú)UkTJ6fóaT"yRa=%Ma s'5D3'yáMJñát3»

### se-sale: decouvrir/* en movil (a)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: azar-texto-largo.
- Ejemplo: `environs.cover.credit.license · azar-texto-largo #249` (valor al azar). Detalle: 93px fuera de la pantalla · decouvrir/environs/index.html · «@NSdox91ouY0pineYMKe€hB! <COxK;réqB¿n=sM95Lasl&B'25B=05wy_/J</YgóírN(9&g(LVzQ¿6E»

## Límites que habría que poner en el panel (propuesta automática)

- `visuels.salle.credit.license`: azar-vacio; azar-si-no; azar-entero; azar-texto-largo; azar-lista-vacia
- `environs.cover.credit`: azar-entero; azar-decimal; azar-lista-vacia; azar-texto-corto; azar-vacio
- `visuels.mairie.credit`: azar-entero; azar-nulo; azar-si-no
- `accueil.accueil`: azar-texto-largo; azar-vacio; azar-nulo
- `visuels.mairie.image`: azar-borrar; azar-entero; azar-lista-vacia; azar-si-no
- `visuels.accueil.credit.licenseUrl`: azar-entero; azar-vacio; azar-decimal; azar-texto-corto; azar-borrar; azar-si-no
- `liens.liens.items`: azar-texto-largo; azar-decimal; azar-vacio; azar-si-no; azar-entero
- `mairie.mairie.hours.mercredi`: azar-texto-largo; azar-vacio; azar-si-no; azar-nulo; azar-decimal
- `visuels.accueil.credit.license`: azar-texto-largo; azar-nulo; azar-vacio; azar-si-no
- `mairie.mairie.name`: azar-vacio; azar-texto-largo; azar-decimal; azar-borrar; azar-si-no
- `acte-naissance.documents`: azar-texto-corto; azar-entero; azar-vacio; azar-decimal; azar-texto-largo
- `salle-des-fetes.salle.rates`: azar-texto-largo; azar-entero; azar-si-no; azar-decimal; azar-vacio; azar-nulo
- `visuels.accueil.alt`: azar-texto-corto; azar-si-no; azar-borrar; azar-vacio; azar-decimal; azar-nulo
- `visuels.mairie.alt`: azar-borrar; azar-lista-vacia; azar-texto-largo; azar-decimal
- `mentions-legales.title`: azar-vacio; azar-nulo; azar-entero; azar-decimal; azar-texto-largo
- `visuels.accueil.credit`: azar-vacio; azar-texto-largo; azar-entero; azar-si-no; azar-lista-vacia
- `environs.cover.image`: azar-texto-corto; azar-borrar; azar-nulo; azar-vacio; azar-texto-largo
- `mairie.mairie.hours.vendredi[0].open`: azar-decimal; azar-lista-vacia; azar-entero; azar-vacio; azar-texto-largo; azar-si-no; azar-nulo
- `environs.cover.alt`: azar-si-no; azar-lista-vacia
- `visuels.salle.image`: azar-texto-corto; azar-borrar; azar-texto-largo; azar-entero; azar-vacio; azar-nulo; azar-decimal; azar-si-no; azar-lista-vacia
- `visuels.mairie.credit.sourceUrl`: azar-si-no; azar-entero; azar-decimal; azar-lista-vacia; azar-nulo
- `mairie.mairie.email`: azar-texto-corto; azar-borrar; azar-decimal; azar-nulo; azar-lista-vacia; azar-si-no
- `ouverture-du-nouveau-site.title`: azar-si-no; azar-vacio; azar-entero; azar-texto-largo; azar-nulo; azar-decimal
- `mairie.mairie.hours.mardi[0].close`: azar-si-no; azar-nulo; azar-vacio; azar-texto-largo; azar-decimal
- `mairie.mairie`: azar-decimal; azar-texto-largo
- `visuels.salle`: azar-lista-vacia; azar-vacio; azar-texto-largo; azar-texto-corto; azar-si-no; azar-entero; azar-nulo
- `mairie.mairie.address.city`: azar-texto-largo; azar-nulo; azar-decimal
- `ouverture-du-nouveau-site.draft`: azar-entero; azar-texto-corto; azar-lista-vacia; azar-texto-largo; azar-decimal; azar-vacio
- `visuels.mairie.credit.license`: azar-texto-largo; azar-lista-vacia; azar-vacio
- `piscine.title`: azar-vacio; azar-borrar; azar-texto-largo; azar-decimal; azar-entero
- `visuels.accueil.credit.sourceUrl`: azar-si-no; azar-vacio; azar-texto-largo
- `liens.liens.items[0].label`: azar-borrar; azar-decimal; azar-texto-largo
- `visuels.salle.credit.modified`: azar-texto-largo; azar-lista-vacia; azar-texto-corto; azar-nulo
- `environs.cover.credit.sourceUrl`: azar-nulo; azar-texto-largo; azar-vacio; azar-si-no; azar-entero
- `environs.draft`: azar-texto-largo; azar-texto-corto; azar-entero; azar-vacio
- `mairie.mairie.hours.jeudi`: azar-si-no; azar-texto-corto; azar-nulo; azar-texto-largo; azar-entero
- `acte-naissance.officialUrl`: azar-decimal; azar-texto-corto; azar-entero; azar-nulo; azar-borrar
- `visuels.mairie`: azar-vacio; azar-entero; azar-nulo; azar-decimal; azar-lista-vacia
- `environs.cover`: azar-lista-vacia; azar-decimal; azar-si-no; azar-vacio; azar-texto-corto
- `mairie.mairie.hours.jeudi[0].close`: azar-lista-vacia; azar-texto-corto; azar-vacio; azar-borrar; azar-nulo; azar-entero
- `environs.cover.credit.licenseUrl`: azar-nulo; azar-borrar; azar-entero; azar-si-no; azar-texto-corto; azar-vacio
- `environs.cover.credit.author`: azar-vacio; azar-lista-vacia; azar-decimal
- `visuels.mairie.credit.modified`: azar-lista-vacia; azar-entero; azar-texto-largo
- `liens.liens`: azar-decimal; azar-nulo; azar-si-no
- `mairie.mairie.hours`: azar-lista-vacia; azar-si-no; azar-entero; azar-vacio
- `environs.cover.credit.modified`: azar-decimal; azar-texto-corto; azar-texto-largo; azar-nulo; azar-entero; azar-lista-vacia
- `confidentialite.description`: azar-lista-vacia; azar-entero
- `acte-naissance.draft`: azar-vacio; azar-texto-largo; azar-lista-vacia
- `mairie.mairie.hours.samedi`: azar-si-no; azar-texto-corto; azar-nulo; azar-entero
- `environs.description`: azar-si-no; azar-texto-largo; azar-nulo
- `visuels.salle.credit.author`: azar-nulo; azar-borrar; azar-si-no; azar-entero
- `accessibilite.title`: azar-nulo; azar-texto-largo
- `visuels.salle.credit.sourceUrl`: azar-lista-vacia; azar-texto-corto; azar-decimal; azar-nulo; azar-texto-largo
- `salle-des-fetes.salle`: azar-entero; azar-lista-vacia
- `visuels.salle.credit`: azar-texto-largo; azar-entero; azar-nulo; azar-decimal
- `mentions-legales.description`: azar-texto-largo; azar-entero
- `mairie.mairie.hours.mardi`: azar-texto-largo; azar-vacio; azar-si-no; azar-decimal; azar-nulo
- `ouverture-du-nouveau-site.summary`: azar-lista-vacia
- `mairie.mairie.address.postalCode`: azar-vacio; azar-si-no; azar-entero; azar-nulo
- `mairie.mairie.hours.vendredi`: azar-si-no; azar-decimal; azar-texto-largo
- `visuels.accueil.image`: azar-borrar; azar-lista-vacia; azar-texto-corto; azar-si-no
- `mairie.mairie.hours.mardi[0].open`: azar-borrar; azar-texto-corto; azar-lista-vacia; azar-texto-largo; azar-si-no
- `liens.liens.items[0].url`: azar-entero; azar-decimal; azar-texto-corto; azar-vacio
- `acte-naissance.title`: azar-lista-vacia; azar-nulo
- `accueil.accueil.village`: azar-decimal; azar-si-no; azar-lista-vacia
- `acte-naissance.order`: azar-texto-largo; azar-vacio; azar-lista-vacia
- `piscine.draft`: azar-texto-corto; azar-lista-vacia; azar-texto-largo
- `visuels.mairie.credit.author`: azar-vacio; azar-borrar; azar-lista-vacia; azar-nulo
- `mairie.mairie.closures`: azar-vacio; azar-entero; azar-decimal
- `visuels.salle.credit.licenseUrl`: azar-nulo; azar-vacio; azar-decimal
- `salle-des-fetes.salle.conditions`: azar-entero; azar-lista-vacia
- `mairie.mairie.hoursNote`: azar-entero; azar-nulo; azar-lista-vacia
- `mairie.mairie.hours.lundi`: azar-nulo
- `visuels.salle.alt`: azar-borrar; azar-nulo
- `mairie.mairie.phone`: azar-texto-largo; azar-vacio; azar-si-no; azar-texto-corto
- `visuels.accueil`: azar-texto-corto; azar-entero; azar-si-no; azar-decimal; azar-lista-vacia
- `ouverture-du-nouveau-site.cover`: azar-texto-largo; azar-entero; azar-texto-corto; azar-lista-vacia; azar-nulo
- `confidentialite.title`: azar-nulo; azar-borrar
- `visuels.mairie.credit.licenseUrl`: azar-entero; azar-texto-corto
- `acte-naissance.summary`: azar-texto-largo; azar-nulo
- `accessibilite.description`: azar-lista-vacia; azar-entero
- `environs.cover.credit.license`: azar-texto-largo; azar-lista-vacia; azar-vacio
- `mairie.mairie.hours.dimanche`: azar-texto-corto
- `salle-des-fetes.salle.capacity`: azar-texto-largo; azar-vacio
- `mairie.mairie.hours.jeudi[0].open`: azar-borrar; azar-decimal; azar-texto-largo; azar-texto-corto; azar-lista-vacia
- `visuels.accueil.credit.author`: azar-nulo; azar-vacio; azar-borrar
- `salle-des-fetes.salle.description`: azar-si-no; azar-nulo
- `piscine.description`: azar-si-no; azar-texto-largo
- `mairie.mairie.address.street`: azar-decimal; azar-borrar; azar-si-no
- `visuels.accueil.credit.modified`: azar-texto-largo; azar-decimal
- `environs.title`: azar-decimal; azar-entero
- `liens.liens.items[0].theme`: azar-decimal; azar-si-no
- `environs.order`: azar-nulo; azar-texto-largo
- `mairie.mairie.hours.vendredi[0].close`: azar-vacio; azar-lista-vacia; azar-texto-largo; azar-nulo; azar-entero
- `mairie.mairie.address`: azar-si-no; azar-lista-vacia; azar-texto-corto
