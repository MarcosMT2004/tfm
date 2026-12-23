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
