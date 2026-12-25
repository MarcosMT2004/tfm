# El Guardián en 15 webs que no había visto nunca (22 y 23-12-2026)

Dos preguntas: si el Guardián sirve en webs de otros, y qué aporta cada parte (nada, solo las reglas del panel, solo el
Guardián, los dos). Los casos son inventados por nosotros y salen de `src/estudio/webs-nuevas-casos.ts`: cambios malos
(se borra un título, se pega un texto de Word, se deja «lorem ipsum»…) y cambios normales, en los que avisar molesta.

| Carpeta | Qué versión |
|---|---|
| `antes/` | La de tfm 5dd88f9, antes de tocar nada. Falta firekeepers: aquella versión no arrancaba en esa web |
| `final/` | La medida buena. Las 6 webs reservadas no se habían mirado hasta ese momento |
| `ultima/` | La que se ha subido, con lo corregido después de ver `final/`. Sus 6 reservadas ya no cuentan como nuevas |

Cada fila es un cambio: si es malo, y si lo para la web (`nada`), las reglas o el Guardián. `panelDeHoy` quiere decir
que el panel de esa web ya lo impedía, así que no cuenta. Las cifras y sus límites están en el Obsidian
(TFM - Evidencias, apartado 45).

## Las webs

Todas públicas, con licencia libre y con Pages CMS. Se han usado copias; no se ha tocado ninguna web publicada.

| Web | Con qué está hecha | Commit | Licencia | Grupo |
|---|---|---|---|---|
| [jpliboston/WestwoodChineseSchool](https://github.com/jpliboston/WestwoodChineseSchool) | Eleventy | 40f8f07 | MIT | para mirar |
| [mrciro2002-droid/clic-web](https://github.com/mrciro2002-droid/clic-web) | HTML | 7c7baab | MIT | para mirar |
| [klememi/art-by-mata](https://github.com/klememi/art-by-mata) | Astro | 3709253 | MIT | para mirar |
| [MOART-STUDIO/MOART](https://github.com/MOART-STUDIO/MOART) | Astro | a48979c | MIT | para mirar |
| [ATphobia22/Point-Township-Church](https://github.com/ATphobia22/Point-Township-Church) | HTML | d0f97f3 | MIT | para mirar |
| [IgnacioGaldames/ashogath](https://github.com/IgnacioGaldames/ashogath) | Jekyll | 1d09864 | MIT | para mirar |
| [projetosala/projeto-sala-website](https://github.com/projetosala/projeto-sala-website) | Jekyll | d91ec94 | MIT | para mirar |
| [TyraelWasTaken/Aqualand-Divers-Astro-V1](https://github.com/TyraelWasTaken/Aqualand-Divers-Astro-V1) | Astro | 3f4f1d5 | GPL-3.0 | para mirar |
| [ColvilleNZ/heritage](https://github.com/ColvilleNZ/heritage) | Jekyll | 0725f52 | MIT | reservada |
| [londonjs/website](https://github.com/londonjs/website) | Astro | e197f51 | MIT | reservada |
| [adamdjbrett/firekeepers-restaurant](https://github.com/adamdjbrett/firekeepers-restaurant) | Eleventy | 8652f88 | MIT | para mirar (el Guardián de antes no arrancaba) |
| [Breda-Accio-Solidaria/breda-accio-solidaria.github.io](https://github.com/Breda-Accio-Solidaria/breda-accio-solidaria.github.io) | Astro | d68f2be | GPL-3.0 | reservada |
| [kelvingates-creator/neofaithcollective](https://github.com/kelvingates-creator/neofaithcollective) | Astro | 7078b7c | MIT | reservada |
| [biogoship/biogoship-website](https://github.com/biogoship/biogoship-website) | Astro | ea0df2c | MIT | reservada |
| [iska-borneo/iska-borneo.github.io](https://github.com/iska-borneo/iska-borneo.github.io) | Astro | 660323c | MIT | reservada |

## Repetirlo

1. Bajar la web en su commit a `webs-de-prueba/<carpeta>` e instalarla (`npm install --ignore-scripts`; las de Jekyll, `bundle install`). La carpeta es el nombre del archivo de `webs/` (`website` de londonjs es `londonjs`, `biogoship-website` es `biogoship`).
2. `npx tsx src/preparar.ts --copia webs-de-prueba/<carpeta> --rapido`
3. Las reglas del panel, midiéndolas con el Cliente Torpe: `npx tsx src/cliente-torpe/main.ts --web webs/<carpeta>.json --copia webs-de-prueba/<carpeta> --solo "<campos>"` y después `npx tsx src/cliente-torpe/reglas.ts` con la misma `--web` y la misma `--copia`. Los campos son los que enseña el paso 4 con `--ver`. En projeto-sala no se puede: la web se rompe solo con guardar, y el Cliente Torpe lo dice y para.
4. `npx tsx src/estudio/webs-nuevas.ts --web <carpeta> --idioma en --familias conocida,nueva,final --salida <donde>` (`es` en clic-web, ashogath, MOART, breda-accio-solidaria y projeto-sala).
5. Las cuentas: `npx tsx src/estudio/webs-nuevas-cuentas.ts --de resultados/webs-nuevas/final --webs heritage,londonjs,breda-accio-solidaria.github.io,neofaithcollective,biogoship,iska-borneo.github.io`

Aquí se midió sin internet dentro de las webs y con varias a la vez, así que los segundos solo sirven para comparar.

# Segunda tanda: 30 webs más (23-12-2026)

Para comprobar con webs nuevas lo que se corrigió en la primera. Se buscaron en GitHub webs públicas con Pages CMS, licencia
libre y que se pudieran generar aquí; el orden salió de un hash de su nombre, no de elegirlas a mano. Cuatro se quitaron
porque no se podían medir (DrSpaniel, roziewicz, nic35t y lyons.chat). Quince fueron de trabajo: se miraron los fallos y se
corrigió con ellas. Las otras quince, reservadas, se midieron con la versión ya cerrada (tfm 158adca) sin haberlas mirado.

| Carpeta | Qué es |
|---|---|
| `segunda-antes/` | Las 30 con la versión de antes de corregir (tfm 1681088) |
| `segunda-final/` | Las 30 con la versión cerrada (158adca). La medida limpia del 23-12 son sus 15 reservadas |
| `segunda-cerrados-antes/` y `segunda-cerrados/` | 18 cambios más (10 malos y 8 normales) escritos antes de corregir y guardados sin usar, en las 15 reservadas, con las dos versiones |
| `segunda-ultima/` | Lo que se ha subido, con lo corregido después de ver las reservadas. Ya no cuenta como webs nuevas |
| `azar-con-tipos/` | El Cliente Torpe contra un azar que sí conoce el tipo de cada campo, en 7 webs de trabajo |

`npx tsx src/estudio/textos-reales.ts <webs>` da al Guardián cada texto ya publicado en esas webs como si lo acabara de escribir
el cliente: lo escribieron personas de verdad y ya estaba publicado, así que no debería frenar ninguno.

Límites: los cambios los hemos inventado nosotros; dos parejas de webs comparten autor (sallys-bakes con edina-doors, y
lakeback.org con firekeepers, de la primera tanda), y el que sale más veces como aviso sin motivo es cierto a medias (el caso
cambia un párrafo entero y con él se van sus enlaces, que es justo lo que dice el aviso).

| Web | Carpeta | Con qué está hecha | Commit | Licencia | Grupo |
|---|---|---|---|---|---|
| [johnmlilly/johnsblog](https://github.com/johnmlilly/johnsblog) | johnsblog | Astro | 4740d24 | MIT | de trabajo |
| [getSono/koch-blog](https://github.com/getSono/koch-blog) | koch-blog | Astro | d65330d | MIT | de trabajo |
| [felixng/felix.ng](https://github.com/felixng/felix.ng) | felix.ng | Jekyll | 2d9ba9d | MIT | de trabajo |
| [researca/blog](https://github.com/researca/blog) | researca-blog | Jekyll | c671665 | MIT | de trabajo |
| [sakin070/saheed-portfolio](https://github.com/sakin070/saheed-portfolio) | saheed-portfolio | Astro | 19baecb | MIT | de trabajo |
| [jonmazh/my-portfolio](https://github.com/jonmazh/my-portfolio) | my-portfolio | Astro | c9abb95 | AGPL-3.0 | de trabajo |
| [Rudysapp/rudysaputra-website](https://github.com/Rudysapp/rudysaputra-website) | rudysaputra-website | Astro | b8d4bc5 | MIT | de trabajo |
| [K1-tech/k1-tech.github.io](https://github.com/K1-tech/k1-tech.github.io) | k1-tech.github.io | Jekyll | b24a7f4 | MIT | de trabajo |
| [chobbledotcom/edina-doors](https://github.com/chobbledotcom/edina-doors) | edina-doors | Eleventy | cbcf5e1 | MIT | de trabajo |
| [bhi5hmaraj/epistemic-experiments](https://github.com/bhi5hmaraj/epistemic-experiments) | epistemic-experiments | Astro | e19c43b | MIT | de trabajo |
| [97kuek/portfolio](https://github.com/97kuek/portfolio) | 97kuek-portfolio | Astro | 5bbba8e | Apache-2.0 | de trabajo |
| [beeldengeluid/bloemendalprijs](https://github.com/beeldengeluid/bloemendalprijs) | bloemendalprijs | Jekyll | c009a6b | MIT | de trabajo |
| [MaratonaUnB/MaratonaUnB.github.io](https://github.com/MaratonaUnB/MaratonaUnB.github.io) | MaratonaUnB.github.io | Astro | abb3138 | MIT | de trabajo |
| [hpgt-com/hpgt-web](https://github.com/hpgt-com/hpgt-web) | hpgt-web | Astro | dda4e07 | MIT | de trabajo |
| [ocean-orchestra/ocean-orchestra](https://github.com/ocean-orchestra/ocean-orchestra) | ocean-orchestra | Jekyll | 290af8f | MIT | de trabajo |
| [SWCHOI0726/SWCHOI0726.github.io](https://github.com/SWCHOI0726/SWCHOI0726.github.io) | SWCHOI0726.github.io | Jekyll | 3d5c9f3 | MIT | reservada |
| [carafelix/planisferio](https://github.com/carafelix/planisferio) | planisferio | Astro | ac261f8 | MIT | reservada |
| [TMJC-Ministry-of-Making/TMJC-Ministry-of-Making.github.io](https://github.com/TMJC-Ministry-of-Making/TMJC-Ministry-of-Making.github.io) | TMJC-Ministry-of-Making.github.io | Eleventy | 2279844 | MIT | reservada |
| [abhudson3/microblog](https://github.com/abhudson3/microblog) | microblog | Astro | 706c96a | GPL-3.0 | reservada |
| [EmeraldZhu/emeraldzhu-site](https://github.com/EmeraldZhu/emeraldzhu-site) | emeraldzhu-site | Astro | 8b0168b | MIT | reservada |
| [carterworks/site](https://github.com/carterworks/site) | carterworks-site | Astro | 1de4931 | MIT | reservada |
| [alecks/pedleyorg](https://github.com/alecks/pedleyorg) | pedleyorg | Astro | fe54ad1 | AGPL-3.0 | reservada |
| [adamdjbrett/lakeback.org](https://github.com/adamdjbrett/lakeback.org) | lakeback.org | Eleventy | ffc2a6d | MIT | reservada |
| [chobbledotcom/sallys-bakes](https://github.com/chobbledotcom/sallys-bakes) | sallys-bakes | Jekyll | cbfa6af | GPL-3.0 | reservada |
| [lazarkulasevic/lazarkulasevic.github.io](https://github.com/lazarkulasevic/lazarkulasevic.github.io) | lazarkulasevic.github.io | Astro | aaa033e | MIT | reservada |
| [aidinattar/aidinattar.github.io](https://github.com/aidinattar/aidinattar.github.io) | aidinattar.github.io | Python | 27547a1 | MIT | reservada |
| [masadi-99/masadi-99.github.io](https://github.com/masadi-99/masadi-99.github.io) | masadi-99.github.io | Jekyll | 3080877 | MIT | reservada |
| [oliverslater/oliverslater.github.io](https://github.com/oliverslater/oliverslater.github.io) | oliverslater.github.io | Astro | f26758a | MIT | reservada |
| [fastenhealth/blog](https://github.com/fastenhealth/blog) | fastenhealth-blog | Jekyll | 58b253b | MIT | reservada |
| [johanna-fageras/johannaf](https://github.com/johanna-fageras/johannaf) | johannaf | Eleventy | bbdf69a | MIT | reservada |

Se repite igual que la primera, con `--familias conocida,nueva,final,otra` (y `cerrada` para los 18 guardados). El azar:
`npx tsx src/cliente-torpe/azar.ts --web webs/<carpeta>.json --copia webs-de-prueba/<carpeta> --con-tipos --semilla 1`
(y 2 y 3), después de `src/cliente-torpe/main.ts` con la misma web y copia.

# Tercera tanda: 24 webs más y 20 cambios sin estrenar (24 y 25-12-2026)

Para saber cómo va la versión del 24-12 con webs y con despistes que no conocía. De la misma lista de webs públicas con Pages
CMS y licencia libre se tomaron las 80 siguientes, en el orden del hash. Quedaron las 25 que se podían generar aquí y daban para
19 cambios o más: 15 para la primera medida y 10 guardadas. Una de las 15 (`assay`) se quitó porque no se genera sin internet.

Antes de mirar ninguna se escribieron 20 cambios nuevos, la familia `sellada`: 12 malos (un 31 de noviembre, una hora
imposible, un comentario de Google Docs, un nombre de archivo en vez de un texto…) y 8 normales.

| Carpeta | Qué es |
|---|---|
| `tercera-primera/` | 14 webs con la versión del 24-12 por la mañana (tfm a908dc1). Ni las webs ni los 20 cambios se habían visto |
| `tercera-final/` | Las 10 guardadas, con lo corregido después de la primera (tfm 9da2b71). **Es la medida limpia que se cita**: webs sin ver, aunque los 20 cambios ya se conocían |
| `tercera-repetida/` | Las 10 guardadas y 4 de las otras con lo último corregido (tfm b1c706c). Ya no cuenta como webs nuevas |

A tener en cuenta:
- En `tercera-primera/`, los avisos que salen siempre en `my_blog` y en `py-thok.github.io` (dos fallos del Guardián, ya
  corregidos) inflan los errores vistos y los avisos de más. De los `sellada` que se ven en esas dos webs, casi ninguno es mérito suyo.
- En `tercera-primera/`, en seis webs (MoBlog, trifler, rioschala, testing, roicort y thechromebooks) las entradas nuevas y
  cortas «normales» llevaban el texto de otra entrada, por un fallo de esta herramienta. Se corrigió antes de `tercera-final/`.
- `phaylali-blog` falla sola al generarse de vez en cuando, sin tocar nada (1 de 25 intentos seguidos). En `tercera-final/` y `tercera-repetida/`, algún
  cambio suyo sale por eso como frenado o como que rompe la web. Desde tfm 7a5939c, el Guardián lo intenta dos veces.
- `twilight-blog` y `highiq666.github.io` necesitan `GITHUB_ACTIONS=true` para generarse siempre igual.
- `dasein` es del mismo autor que `roicort.github.io`, de la primera medida.
- Se midió sin internet dentro de las webs y con varias a la vez.

| Web | Carpeta | Con qué está hecha | Commit | Licencia | Grupo |
|---|---|---|---|---|---|
| [Eatgrapes/my_blog](https://github.com/Eatgrapes/my_blog) | my_blog | Astro | e74f1e2 | MIT | primera medida |
| [TianqiTang1117/trifler](https://github.com/TianqiTang1117/trifler) | trifler | Jekyll | 523f522 | MIT | primera medida |
| [prasad-kmd/blogfolio_v2](https://github.com/prasad-kmd/blogfolio_v2) | blogfolio_v2 | Jekyll | 89350b2 | AGPL-3.0 | primera medida |
| [HighIQ666/highiq666.github.io](https://github.com/HighIQ666/highiq666.github.io) | highiq666.github.io | Astro | 6df53f3 | MIT | primera medida |
| [XUNDEI/xundei-blog](https://github.com/XUNDEI/xundei-blog) | xundei-blog | Astro | c44f726 | GPL-3.0 | primera medida |
| [CoodingPenguin/devlog-astro](https://github.com/CoodingPenguin/devlog-astro) | devlog-astro | Astro | d0895a7 | MIT | primera medida |
| [mohen-ink/MoBlog](https://github.com/mohen-ink/MoBlog) | MoBlog | Astro | 262eb51 | MIT | primera medida |
| [hassham/personalsite](https://github.com/hassham/personalsite) | personalsite | Eleventy | 9a20b19 | MIT | primera medida |
| [Sereindian/twilight-blog](https://github.com/Sereindian/twilight-blog) | twilight-blog | Astro | 0acab79 | MIT | primera medida |
| [rioschala/rioschala.github.io](https://github.com/rioschala/rioschala.github.io) | rioschala.github.io | Astro | 2ff4fb9 | MIT | primera medida |
| [py-thok/py-thok.github.io](https://github.com/py-thok/py-thok.github.io) | py-thok.github.io | Astro | 7773343 | Apache-2.0 | primera medida |
| [marjan-ahmed/testing](https://github.com/marjan-ahmed/testing) | testing | Astro | b1782ea | MIT | primera medida |
| [roicort/roicort.github.io](https://github.com/roicort/roicort.github.io) | roicort.github.io | Astro | 67f4694 | AGPL-3.0 | primera medida |
| [rishumehra/thechromebooks.github.io](https://github.com/rishumehra/thechromebooks.github.io) | thechromebooks.github.io | Jekyll | 9c7f9f4 | MIT | primera medida |
| [indexasuna/yuikii-blog](https://github.com/indexasuna/yuikii-blog) | yuikii-blog | Astro | 3c77e1c | MIT | guardada |
| [MayankVikash/mayankvikash.github.io](https://github.com/MayankVikash/mayankvikash.github.io) | mayankvikash.github.io | Jekyll | 15d3e10 | MIT | guardada |
| [roicort/dasein](https://github.com/roicort/dasein) | dasein | Astro | 228bee4 | AGPL-3.0 | guardada |
| [kamalx/animated-giggle](https://github.com/kamalx/animated-giggle) | animated-giggle | Eleventy | 30d9aa8 | MIT | guardada |
| [ananbeni/Pustaka-Tiga-Zaman](https://github.com/ananbeni/Pustaka-Tiga-Zaman) | Pustaka-Tiga-Zaman | HTML | caa2a53 | CC0-1.0 | guardada |
| [FutureWC/futurewc.github.io](https://github.com/FutureWC/futurewc.github.io) | futurewc.github.io | Astro | 919449c | MIT | guardada |
| [b3t0247/astro-site](https://github.com/b3t0247/astro-site) | astro-site | Astro | 2e282f5 | MIT | guardada |
| [draftlab-org/scaffold](https://github.com/draftlab-org/scaffold) | scaffold | Astro | 52bfdd0 | MIT | guardada |
| [every-breaking-wave/every-breaking-wave.github.io](https://github.com/every-breaking-wave/every-breaking-wave.github.io) | every-breaking-wave.github.io | Astro | abd0fbf | MIT | guardada |
| [phaylali/blog](https://github.com/phaylali/blog) | phaylali-blog | Astro | 37f283a | MIT | guardada |

Se repite como las otras, con `--familias conocida,nueva,final,otra,sellada`.
