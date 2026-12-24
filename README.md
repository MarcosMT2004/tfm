# Cliente Torpe + Guardián

![Cliente Torpe + Guardián: tu web no se rompe aunque la edites tú](docs/portada.png)

Trabajo de Fin de Máster en Ingeniería del Software.

Un sistema que evita que una web se rompa cuando el cliente la edita desde su panel:

1. **Cliente Torpe:** antes de entregar la web, prueba en una copia cientos de cambios raros (títulos larguísimos, campos vacíos, fotos enormes), encuentra qué la rompe y propone los límites del panel.
2. **Guardián:** una vez entregada, comprueba cada cambio del cliente antes de publicarlo y frena los que la rompen.

## Estado

Hay Cliente Torpe y buscador de reglas (`src/cliente-torpe/`), Guardián (`src/guardian/`) y una app web
para manejarlo todo sin terminal (`src/app/`).

## Mejoras del 16-12-2026 (día a día)

```bash
npm run nueva-web -- --nombre "Panadería Luna" --carpeta ../web-panaderia-luna   # web nueva ya protegida
npm run mi-cambio -- --web ../web/.guardian.json --repo ../web                   # ¿mi cambio de código rompe algo?
npx tsx src/cliente-torpe/reglas-rapidas.ts --web webs/x.json --copia webs-de-prueba/x   # reglas en segundos
```

- **Guardián al revés automático** (`src/guardian/mi-cambio.ts`, `plantillas/mi-cambio.yml`): revisa los
  cambios de código de Marcos (rama `codigo` o pull request a `main`) antes de publicarlos: panel que no se
  lee o apunta a archivos que no existen, datos que el panel no describe (Pages CMS los borraría), páginas
  que se rompen o desaparecen, campos que dejan de salir en la web y límites del panel que se quedan cortos.
- **Dibujo del panel en el aviso** (`src/guardian/foto-panel.ts`): cuando se frena un cambio, el aviso dice
  «En tu panel, abre Pintura → Series (nº 2) → campo Año» y adjunta `panel.png` con el campo en rojo.
- **Plantilla de arranque** (`src/nueva-web.ts`, `plantillas/web-nueva/`): web sencilla (JSON + `build.mjs`
  sin dependencias) con panel y límites, los tres flujos y la herramienta dentro.
- **Reglas de tu contenido** (`src/cliente-torpe/reglas-rapidas.ts`, pestaña de la app): reglas propuestas
  leyendo el panel y el contenido, en milisegundos, para decir sí o no.
- **Informe del mes** (`src/app/mensual.ts`): lo publicado, lo frenado, lo arreglado después y cuántas veces
  se habría roto la web.

## App del Guardián

```bash
npm install
npm run app          # abre http://localhost:4321
```

En Windows, doble clic en `abrir-guardian.cmd`: la arranca sin ventana si no estaba en marcha y abre el
navegador. Tras actualizar el código, `abrir-guardian.cmd -Reiniciar`. En Mac y Linux, `abrir-guardian.command`. La
primera vez instalan lo que falta (en Windows, también Node). No hace falta git.

`npx tsx src/empaquetar.ts` prepara `dist/guardian.zip`: la app sola, para otra persona, sin las webs ni los datos de
este repositorio. Si encuentra algo que no debería ir, no lo hace.

| Pantalla | Qué enseña |
|---|---|
| **Webs** | Cada web con su estado y los fallos posibles, hoy y con reglas. Abajo, cómo funciona en tres pasos. |
| **Ficha de una web** | Resumen, **Fallos posibles** (los del Cliente Torpe, en palabras normales), **Reglas del panel** (juntas por lo que evitan), **Historial** (cada cambio del cliente que revisó el Guardián en GitHub Actions: publicado o frenado y por qué, con el correo que le llegó) y **Guardián** (los pasos para ponerlo, que se marcan solos con lo que se lee de GitHub (`puesta-en-marcha.ts`), o qué versión lleva y el botón de actualizar). |
| **Añadir web** | Botón en Webs. Pegas el repositorio (o una carpeta del ordenador): copia la web en `webs-de-prueba/`, instala lo que necesita y pasa `npm run preparar`, con el progreso en directo. Si no sabe cómo se genera la web, lo dice y deja escribir la orden. |
| **Probar** | Eliges un campo del panel, escribes un valor y ves qué diría el Guardián. Todo en una copia. |
| **Resultados** | Los números de todas las webs juntos (para el capítulo de resultados). |

- **GitHub, solo lectura.** Para ver el estado y el historial hace falta un token con permiso de lectura
  (Actions y contenido) de los repositorios de las webs: `GITHUB_TOKEN=... npm run app` (en Windows,
  PowerShell: `$env:GITHUB_TOKEN="..."; npm run app`). Si está instalada la herramienta `gh`, usa la suya.
  Sin token, todo lo local (informes, añadir web, probar un cambio) funciona igual.
- **Solo en este ordenador:** escucha en `127.0.0.1` y `::1`. Todavía no hay usuarios ni contraseñas.
- Las webs que lleva están en `datos/webs.json`. Lo que ya se leyó de GitHub se guarda en `datos/cache/`.
- El historial lee el artefacto `guardian` de cada ejecución (`resultado.json`, lo deja la plantilla
  desde el 11-12-2026); en las ejecuciones anteriores, saca el aviso del registro.
- Pruebas: `npm test`. Se pasan solas en cada subida (`.github/workflows/comprobar.yml`).

| Archivo (`src/app/`) | Qué hace |
|---|---|
| `servidor.ts` | Servidor `node:http`; arranca con `npm run app` |
| `rutas.ts` | La tabla de direcciones: qué pantalla o acción toca en cada una |
| `vista.ts`, `estatico/` | Plantilla de las páginas, escapar texto, Markdown mínimo, estilos |
| `registro.ts` | Las webs de `datos/webs.json` |
| `github.ts` | Lee las webs de GitHub; `github-conexion.ts`, la clave y las preguntas; `github-historial.ts`, lo que revisó el Guardián; `github-propuestas.ts`, las propuestas de cambio (hacerlas, leerlas, aceptarlas y descartarlas) |
| `paginas/bienvenida.ts` | Lo primero que ve quien todavía no tiene ninguna web |
| `corregir.ts` | Arreglar desde la app un cambio que el Guardián ha frenado |
| `ajustes.ts` | Los ajustes del Guardián de cada web (`.guardian.json`), con casillas |
| `repositorios.ts` | Las webs con panel que hay en tu GitHub, para añadirlas de una vez |
| `zip.ts`, `aviso.ts` | Abrir lo que deja el Guardián en GitHub y leer su aviso |
| `medidas.ts` | Las cifras de las pruebas que enseña la app |
| `estado.ts` | El estado de cada web en una frase |
| `explicar.ts` | Fallos y reglas en palabras normales |
| `reglas-por-tipo.ts` | Las reglas juntas por lo que evitan, con los nombres del panel |
| `tareas.ts`, `clonar.mjs`, `instalar-dependencias.mjs` | Tareas largas en segundo plano con progreso en directo |
| `paginas/` | Una pantalla por archivo; `ficha.ts` y `comun.ts`, lo que comparten las de una web y las de Herramientas |

### Conseguir y cobrar webs (ronda 14, 22-12)
En Herramientas: **«Así quedaría tu web»** (la portada de un negocio con su nombre y sus fotos; si dice que sí, esa misma
pasa a ser su web, con panel y Guardián: `src/maqueta/` y `plantillas/web-nueva/diseno.mjs`), **Clientes y cobros**
(`src/clientes/`; lo de hoy sale en Pendiente; no hace facturas), la **hoja de encargo** (`src/presupuesto/encargo.ts`) y el
**cartel para pedir reseñas** con QR (`src/resenas/`). Los datos de clientes se quedan en `datos/`, que no se sube.

**Cargar un Excel** admite el `.xlsx` tal cual y enseña, fila a fila, lo que hay y lo que habrá antes de proponer nada; se
corrige allí mismo. **Buscar y cambiar** enseña cada texto ya cambiado. **Examinar** pone una nota con tope: con algo
importante sin arreglar no puede salir «Muy bien». El primer examen de cada web se guarda entero y, al repetirlo cuando ya
está arreglada, sale el **antes y después** en PDF para el cliente (`src/examen/antes-despues.ts`). Clientes, precios, firma y maquetas solo están en el ordenador: en
«Conexión con GitHub» se descargan en un `.zip` para llevarlos a otro (el token nunca va dentro).

## Cliente Torpe (versión de la fase 0)

```bash
npm install
npm run torpe -- --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-7f139da
```

- `--web`: cómo se genera y se prueba esa web (`webs/*.json`).
- `--copia`: carpeta con la copia de la web (dentro de `webs-de-prueba/`, que no se sube).
- `--trabajadores 4`: cuántas pruebas a la vez. `--solo texto`: solo los cambios cuyo nombre contenga ese texto.

Qué hace:

1. Genera la web sin tocar nada. Lo que ya falla así no cuenta.
2. Lee el panel (`.pages.yml`) y prepara cambios raros en cada campo: vaciarlo, guardarlo como `null` o como número, textos de 400 letras, enlaces sin espacios, código HTML, listas vacías o con 60 elementos, entradas a medias, fotos borradas, archivos que no son fotos, fotos cortadas, de 27 MB o de 14.000 × 14.000 píxeles.
3. Por cada cambio: deja la copia como estaba, aplica el cambio, genera la web y pasa el detector (`detector.ts`): ¿se para la publicación?, ¿hay un archivo de más de 25 MB?, ¿se enlaza algo que no existe?, ¿algo se sale de la pantalla en móvil u ordenador?, ¿se ve «undefined» o «None»?, ¿se ejecuta código pegado en un texto?
4. Escribe `resultados/<copia>/informe.md` con los fallos distintos y los límites que habría que poner en el panel.

| Archivo | Qué hace |
|---|---|
| `panel.ts` | Lee `.pages.yml` y saca los campos concretos que el cliente puede tocar |
| `mutaciones.ts` | Los cambios raros de cada tipo de campo |
| `imagenes.ts` | Genera las fotos raras sin librerías |
| `detector.ts` | Genera la web y busca fallos medibles |
| `informe.ts` | Agrupa por fallo y propone límites |
| `main.ts` | Lo junta todo y reparte las pruebas en varias copias a la vez |

## Buscador de reglas

```bash
npx tsx src/cliente-torpe/reglas.ts --web webs/photography-portfolio.json --copia webs-de-prueba/photography-portfolio-template
```

Propone el `.pages.yml` con las reglas que le faltan al panel (en `resultados/<web>/reglas/`). Las saca de tres sitios:

1. **El esquema de la web** (colecciones de Astro): exacto, sin probar.
2. **Su comprobador propio**, si tiene uno que se ejecuta antes de generar (`comprobador.ts`). Se lee su código
   buscando formas fijas (lista de obligatorios, expresión regular, `.length > N`, tamaño en MB,
   `new Set([...]).has(...)`, valores que no se repiten) y cada regla se confirma rompiéndola una vez y
   ejecutando solo el comprobador. Lo que no frena (un simple aviso) se descarta.
3. **Lo que rompió el Cliente Torpe**, buscando el límite exacto con búsqueda binaria.

Antes, mira si los datos tienen claves que el panel no describe (`ocultos.ts`). Pages CMS 3.x las borra al
guardar (salvo con `settings.content.merge: true`), así que propone activar `merge`. El Guardián avisa si un
cambio ha borrado una de ellas.

**Qué puede guardar el cliente** (lo «realista»), según el código de Pages CMS 3.2.1: vaciar un campo lo
quita del archivo (nunca guarda «», `null` ni listas vacías); un cuadro de texto guarda siempre texto; no
deja guardar un elemento vacío en una lista; un bloque opcional se puede vaciar aunque tenga obligatorios
dentro (para impedirlo, `required: true` en el bloque).

## Guardián al revés (cuando cambia el código)

```bash
npx tsx src/guardian/codigo.ts --web webs/victorcorts-actual-d2e78eb.json --antes <copia con el código viejo> --despues <copia con el código nuevo> --reglas resultados/<web>/reglas/reglas.json --salida resultados/codigo/<caso>
```

Cuando Marcos cambia el CSS, las plantillas o el generador, vuelve a medir solo los límites del panel que
dependen del diseño (letras, letras seguidas, elementos y «sin código»). Para cada uno dice si **baja**
(el valor de hoy ya rompe la web: busca el nuevo), **sube**, **sobra** o sigue igual. También mira si el
contenido de hoy se rompe con el código nuevo. Deja `informe.md`, `codigo.json` y `pages.actualizado.yml`.

## Parejas y últimos elementos (ampliación 3)

```bash
npx tsx src/cliente-torpe/pares.ts --web webs/<web>.json --copia webs-de-prueba/<copia> --panel resultados/<copia>/reglas/pages.propuesto.yml
```

Con el panel propuesto, pone en cada texto lo peor que deja guardar (todo el largo, con las palabras más
largas permitidas): cada texto solo, cada pareja de textos de la misma tarjeta y el último elemento de
cada lista. Cuenta como nuevo lo que solo rompe en pareja o en el último elemento.

## Fotos del cliente (ampliación 4)

El Guardián mira las cabeceras de cada foto subida (`src/guardian/fotos.ts`, sin librerías):

- **HEIC** (iPhone): frena, porque Chrome y Android no la enseñan.
- **Ubicación GPS**: avisa sin frenar (decisión de Marcos).
- **Foto de lado** (giro en el EXIF): avisa.
- **Foto enorme** (más de 6000 px o 10 MB): avisa.

`npx tsx src/guardian/fuga-gps.ts --web … --copia … --foto …` mide si la ubicación de una foto llega a la web generada.

## Webs que no se generan (HTML ya hecho, como Tierra Llana)

Algunas webs no tienen paso de generar: el panel guarda los datos (`datos/*.json`) y la página los lee con
JavaScript al abrirse. `preparar` lo reconoce (`src/como-se-genera.ts`: sin `npm run build`, sin build.py y
con `index.html`) y deja `"construir": ""`. Entonces el Cliente Torpe y el Guardián no generan nada y abren
en el navegador las páginas principales tras cada cambio. El navegador también ve las fotos que pone el
JavaScript y que no existen (recurso roto), aunque carguen tarde («lazy»).

## App: ronda 4 (para usarla de verdad con clientes)

- **Instalar y actualizar el Guardián con un botón** (`src/app/instalar.ts`): la app abre una *pull request* en la web; nunca escribe directamente. Cada web lleva `.guardian/version.json` con la huella de su herramienta y la app avisa si está vieja. El token necesita permiso de escritura en «Contents», «Pull requests» y «Workflows» (este último porque se cambian los archivos de `.github/workflows`).
- **Pendiente** (`src/app/bandeja.ts`, `/pendiente`): lo que necesita a Marcos en todas las webs, por urgencia.
- **Repasar mi último cambio** (`src/cliente-torpe/regresion.ts`, `src/app/repasar.ts`): Cliente Torpe sobre la versión de hoy y comparación con la anterior. Dice si la web ya se rompe sola, qué campos se rompen ahora y cuáles ya no.
  `npx tsx src/cliente-torpe/regresion.ts --antes resultados/<a> --despues resultados/<b>`
- **¿Se ha publicado?** (`src/app/publicado.ts`): el flujo de publicar tras el Guardián y la web en internet (si el repositorio tiene puesta su dirección).
- **Elegir las reglas** (`src/app/reglas-elegidas.ts`): casillas en «Reglas del panel», se ve cuáles ya están en el panel de la web y se propone el `.pages.yml` con las elegidas. Las decisiones van a `datos/decisiones-reglas.jsonl`.
- **Crear el panel a partir de los datos** (`src/cliente-torpe/inferir-panel.ts`): si la web no tiene `.pages.yml`, `preparar` lo crea.
  `npx tsx src/cliente-torpe/inferir-panel.ts --copia webs-de-prueba/<web> --comparar webs-de-prueba/<web>/.pages.yml`
- **Uso real** (`src/app/uso-real.ts`): en cada cambio frenado o con avisos, «¿Acertó el Guardián?»; la precisión sale en «Resultados». Las marcas van a `datos/veredictos.jsonl`.
- **Pruebas con navegador** (`src/app/navegador.test.ts`) y **nota SUS** (`npx tsx src/sus.ts r1 … r10`).

## App: pulido del 12-12

- **Solo lo que usa el Guardián va a cada web** (`dependencias()` en `src/app/instalar.ts`): se siguen los `import` desde `src/guardian/main.ts`; 34 archivos en vez de 133, sin la app ni las pruebas. Un cambio en una pantalla ya no deja «viejo» al Guardián de las webs.
- **Historial:** por defecto, lo del cliente, agrupado por días; lo de Marcos en «Tuyos». Un guardado que el Guardián revisó junto con el siguiente sale «Revisado con el siguiente» (antes salía «Publicado»). Si GitHub falla al leer un aviso, no se guarda en la caché y se reintenta.
- **Ficha:** «18 de 44 reglas puestas en su panel» en vez de dar por puestas todas.
- **Novedades:** la pantalla pregunta a `/novedades` cada minuto; con frenados, la pestaña dice «(1)»; si llega algo nuevo, lo avisa.
- **Mis webs** solo con clientes y pruebas; el experimento, en Resultados. **Cómo funciona** (`/como-funciona`): los tres pasos con sus cifras y la puerta de ejemplo.
- El menú del móvil cabe en una fila; el token pide escritura en Contents, Pull requests, Actions y Workflows.

## App: ronda 5 (12-12)

- **Al instante:** lo leído de GitHub se guarda en `datos/cache/memoria.json`; si ha caducado, se enseña y se pone al día por detrás (`pedirConCache`). Leer el panel una vez por pantalla (no una por regla). De 250 ms-4 s a unos 3 ms.
- **Fallos posibles:** avisos iguales juntos (`agruparNotas`), reglas puestas plegadas y **arreglo de CSS con un clic** (`src/app/arreglo-css.ts`, con lo que encontró `localizar`).
- **Minutos de GitHub** (`src/app/minutos.ts`), en Resultados y aviso en Pendiente desde el 80 %.
- **Modo sin internet** (Conexión con GitHub): solo lo guardado, sin llamar a GitHub.
- **Errores explicados** (`src/app/error-guardian.ts`); un «error» que era un frenado sin aviso legible ahora sale frenado.
- Avisos del ordenador, ejemplos rápidos en Probar, informe del mes imprimible, borrar ramas viejas (`ramasViejas`), pestañas fijas en la ficha, «+N esta semana», esqueletos de carga y horas que se actualizan solas.

## Reglas sacadas del contenido (ampliación 6)

`src/cliente-torpe/contenido.ts` aprende de lo que ya hay puesto en cada campo, en todas las entradas y en todos los elementos de las listas:

- el largo de los textos y su palabra más larga
- el rango de los números, y si todos son enteros

El Guardián avisa, sin frenar, si un valor nuevo se sale mucho de eso. Hace falta un mínimo de 3 ejemplos, y se deja un margen del 50 % más una holgura fija; por corto nunca avisa.

`npx tsx src/cliente-torpe/contenido-medir.ts --copia … [--resultados …/resultados.json]` mide dos cosas:

- las falsas alarmas sobre el contenido real (dejando uno fuera)
- los aciertos sobre los cambios del Cliente Torpe

## Relaciones metamórficas (ampliación 5)

`src/cliente-torpe/metamorficas.ts` comprueba relaciones que siempre tienen que cumplirse, sin decidir «a ojo» qué está roto:

- **Duplicar** un elemento de una lista o una entrada de una colección: sus textos salen el doble de veces y los demás, igual.
- **Intercambiar** dos elementos: cada texto sale las mismas veces.

Los textos del elemento probado llevan una marca (`Mq0a`) para contar exacto.

`npx tsx src/cliente-torpe/metamorficas.ts --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-actual-d2e78eb [--max 20] [--json …]`. Resultados en `resultados/metamorficas/`.

## Guía del panel para el cliente (ideas, segunda ronda, 1)

`src/cliente-torpe/mapa.ts` pone una marca a cada campo del panel («Il muro Mk12»; en las fotos, una copia `mapa-mk12.jpg`). Después genera la web y busca las marcas en el navegador. Así sale el mapa «qué campo sale dónde» y una guía en HTML, con una captura por campo, la zona marcada, qué es el campo y su límite.

`npx tsx src/cliente-torpe/mapa.ts --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-actual-d2e78eb` → `resultados/manual/<web>/` (la guía `index.html` y las capturas no se suben; `mapa.json` sí).

## Redirecciones al cambiar el nombre de una página (ideas, segunda ronda, 3)

El Guardián compara las páginas generadas antes y después del cambio:

- **Una página desaparece y sale otra con casi el mismo texto:** es un cambio de nombre. El Guardián añade la redirección en el archivo `redirecciones` de la configuración (`_redirects` para Netlify o Cloudflare; `public/` para GitHub Pages, donde deja una página que lleva a la nueva). El flujo la sube junto al cambio.
- **Una página desaparece sin otra parecida:** se avisa.

## CSS a prueba de clientes, fragilidad, informe del mes y datos personales (ideas, segunda ronda, 2, 4, 5 y 6)

- **CSS** (`src/cliente-torpe/css.ts`): lee el estilo que recoge `mapa.ts` de cada campo (solo de lo que toca el cliente) y avisa de tres cosas, cada una con su arreglo de una línea: palabras largas que no se parten, textos que no saltan de línea y fotos con forma fija que se deforman. Con `--torpe`/`--resumen` lo compara con lo que encontró el Cliente Torpe.
- **Fragilidad** (`src/cliente-torpe/fragilidad.ts`): de cada 100 campos del panel, cuántos se pueden romper con un cambio que el panel deja guardar. Sale en la app.
- **Informe del mes** (`src/app/mensual.ts`, `/web/<id>/mensual` en la app) y flujo `plantillas/deshacer.yml` para deshacer el último cambio del cliente.
- **Datos personales** (`src/guardian/personales.ts`): el Guardián avisa, sin frenar, de DNI o NIE, IBAN, teléfonos y correos nuevos en los textos (salvo en los campos de contacto).

## Cambios reales de clientes en GitHub (ampliación 1)

`src/estudio/` busca en GitHub cambios hechos con Pages CMS («(via Pages CMS)») y mira si la web se
publicó después. Solo repositorios públicos y solo lectura; los datos en crudo quedan en `datos/estudio/`
(no se suben). Tarda horas por el límite de búsquedas de GitHub.

```bash
npm run estudio -- --desde 2026-01 --hasta 2026-12 --webs 150 --cambios 40 [--por-dia]
```

Resultado (2026-12-11): entre el 6,5 % y el 8,7 % de los cambios con dato no se publican, y entre 25 y 86
cambios del cliente rompen una web que iba bien: entre el 1,2 % y el 3,6 % de los cambios hechos con la web funcionando (`resultados/estudio/resumen*.json`).

## Tercera ronda: lo que no rompe la web pero sale mal

Todo son **avisos**: el cambio se publica, pero el cliente sabe qué mirar.

- **¿Se ve el cambio?** (`src/guardian/visible.ts`): borradores, fechas futuras, entradas nuevas sin desmarcar y entradas que desaparecen.
- **Terceros y cookies** (`src/guardian/terceros.ts`): vídeos, mapas o scripts de otras empresas que entran con lo que pega el cliente (propone youtube-nocookie, etc.).
- **Caracteres invisibles** (`src/guardian/invisibles.ts`): lo que se pega de Word o WhatsApp; un campo que parece lleno y saldrá vacío.
- **Borrados sin querer** (`src/guardian/borrados.ts`) e **idiomas desincronizados** (`src/guardian/idiomas.ts`).
- **Fotos recortadas** (`src/cliente-torpe/recorte.ts` y `avisosDeForma` en `fotos.ts`): cuánto se pierde con `object-fit: cover`, o si la foto nueva tiene otra forma que la anterior. Para medir las webs: `npx tsx src/cliente-torpe/medir-recortes.ts webs/<web>.json:webs-de-prueba/<copia>`.
- **Regla CSS culpable** (`src/cliente-torpe/localizar.ts`): cuando algo se sale, prueba arreglos de una línea y dice qué regla lo provoca. Solo lo propone.
- **Capturas antes y después** (`src/guardian/capturas.ts`, `--capturas <carpeta>`): del móvil, en la parte de la página donde está el cambio; la plantilla las adjunta al correo.
- **Una revisión por sesión** (`ESPERA_MINUTOS` en `plantillas/guardian.yml`): lo que está bien se publica al momento. Si algo se frena, lleva avisos o borra, espera a que pasen esos minutos desde que guardó: si el cliente guarda otra cosa, lo revisa todo junto y del paso a medias no se dice nada.
- Con los cambios reales de un repositorio: `npx tsx src/guardian/evaluar-historial.ts --repo ../WebVictorCorts` (cuenta avisos falsos).

Al cambiar la herramienta, hay que volver a copiarla en cada web (`.guardian/herramienta`, con `npm run preparar`).

## Reglas

- Nunca se prueba sobre webs publicadas: siempre en copias.
- Las copias van en `webs-de-prueba/`, que no se sube al repositorio.

## Guardián

Revisa un cambio del cliente **antes de publicarlo** y le explica, en palabras normales, si se puede
publicar y qué tiene que arreglar.

```bash
npm run guardian -- --web webs/ajat-mairie.json --antes <versión publicada> --despues <versión nueva> --informe aviso.md --json resultado.json
```

1. Compara las dos versiones campo a campo, con los nombres que el cliente ve en el panel.
2. Comprobaciones rápidas de lo que el panel no puede impedir: foto que no existe o se borró, archivo
   que no es una foto, foto subida a medias, foto más pesada de lo permitido, decimales donde la web
   exige enteros.
3. Genera la web con el cambio y pasa el mismo detector que el Cliente Torpe. Solo cuenta lo que no
   fallaba ya en la versión publicada.
4. Escribe el aviso. Sale con código 1 si el cambio no se debe publicar.

Pruebas con cambios simulados en las copias de `webs-de-prueba/`: `npx tsx src/guardian/simular.ts`
(resultados en `resultados/guardian/`).

Para usarlo en una web real: `plantillas/guardian.yml` (GitHub Actions). El cliente trabaja en la rama
`contenido` desde Pages CMS, y el cambio solo pasa a `main` (y se publica) si el Guardián da el visto bueno.

## Preparar una web nueva

```bash
npm run preparar -- --copia webs-de-prueba/mi-web --nombre "Web de Ana" [--rapido]
```

Averigua cómo se genera la web (orden, carpeta de salida, límite del sitio donde se publica,
comprobaciones propias, si borra fotos al generarse), pasa el Cliente Torpe y el buscador de reglas,
y deja en `resultados/<carpeta>/instalar/` lo que hay que copiar en la web: `.guardian.json`, el flujo
del Guardián y el `.pages.yml` con las reglas propuestas, con un `LEEME.md` de pasos. Con `--rapido`
solo prepara la configuración y la plantilla, sin pruebas.

## Aprender de lo que frena el Guardián

Cuando el Guardián frena un cambio, guarda en `resultado.json` el valor exacto que puso el cliente. Ese
valor se apunta en `datos/aprendido.json` (botón «Aprender este caso» de la app, o
`npx tsx src/cliente-torpe/aprendido.ts resultado.json`), y el Cliente Torpe lo prueba en todos los campos
del mismo tipo de todas las webs con `--aprendido`.

## Comparación con cambios al azar

Para responder «¿encuentra más que probar al azar?»:

```bash
npx tsx src/cliente-torpe/azar.ts --web webs/federacion-kit.json --copia webs-de-prueba/federacion-kit --semilla 1
npx tsx src/cliente-torpe/comparar.ts resultados/federacion-kit
```

Mismo número de pruebas que el Cliente Torpe, mismo banco y mismo detector; cada prueba pone un valor
cualquiera en un campo cualquiera. Se cuentan como realistas solo los valores que el control del panel
puede guardar (las mismas reglas que el Cliente Torpe). Los números salen también en la pantalla
«Cifras» de la app.

Con `--con-tipos`, el azar sabe qué es cada campo y hace los mismos cambios posibles: es la comparación más justa. En 7 webs, 74
fallos distintos frente a 41 y 39 graves frente a 4 (`resultados/webs-nuevas/azar-con-tipos/`).
