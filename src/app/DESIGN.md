# DESIGN.md · App del Guardián

Leer antes de tocar cualquier pantalla de la app. Si el diseño cambia, se cambia primero aquí y después el código.

## Qué se busca
Marcos (11-12-2026): «sencilla de entender y a la vez minimalista y seria», «que parezca un producto profesional», al nivel de Linear, Vercel o Stripe. Entre dos propuestas eligió la **A (Puesto de control) con la puerta de la B**. El 12-12-2026 pidió más: «mejorarla gráficamente, meterle efectos y hacerla más premium». Entre «Luz y profundidad» y **«Noche neón»** eligió la segunda: negro para contrastar y un solo color de marca, el lima neón. Ese mismo día: «me gusta el color, pero le falta profesionalidad, parece muy IA». Se quitaron todos los brillos, degradados, la cuadrícula y la luz que seguía al ratón: **lo profesional es la contención**.

## Reglas
1. **Lo importante, en 3 segundos.** Si hay un cambio frenado, es lo primero de «Mis webs», con su botón. Lo del experimento va al final.
2. **Palabras normales.** «Fallos posibles», «con reglas», «frenado». Los nombres internos (Cliente Torpe, realistas, causas) solo donde se explican o dentro de «Datos técnicos».
3. **Lo técnico, plegado.** Tablas completas, rutas y configuración van en un desplegable. No se borra: hace falta para la memoria.
4. **Un color de marca y tres de estado.** El lima neón (`--neon`) es la marca y se usa poco: logo, botón principal, raya de la pestaña elegida, barras de los gráficos y el foco del teclado. Lo elegido en el menú va en gris claro, no en lima. Brilla solo sobre lo oscuro; nunca como texto largo. Verde bien, ámbar aviso y rojo frenado dicen solo el estado y llevan siempre su palabra al lado; el lima es más amarillo que el verde de «bien» para no confundirlos.
5. **Plano y con rayas de 1 px.** Sin brillos (halos, `text-shadow`, sombras de color), sin degradados, sin cuadrículas ni luces de fondo y sin efectos que sigan al ratón: es lo que hace que una app «parezca hecha con IA». Un solo panel con borde; las cifras son celdas separadas por rayas, no tarjetas (las únicas tarjetas son las de cada web en «Mis webs»). Títulos de grupo y cabeceras de tabla pequeños (13 px, gris). Números con `tabular-nums`. Botones de 36 px (44 en pantallas táctiles), radio 6.

## Que se note (22-12, tarde)
Marcos: «No veo la mejora gráfica». El orden había cambiado, pero todo seguía siendo casi negro sobre negro. Ahora:
- **El color dice cómo están las webs antes de leer.** Lo primero de «Mis webs» es un bloque liso y entero del color del estado, con letra oscura y título de 34 px: verde «Todo en orden», ámbar si una web no se puede leer, rojo si hay algo frenado o la web publicada falla. Es el único bloque de color lleno de la app: uno por pantalla. Dentro, el botón es negro (el lima sobre un color de estado se confunde) y «Añadir web» pasa a secundario.
- **Nunca «Todo en orden» si no se ha podido mirar todo.**
- **Tres alturas de gris que se distinguen:** alrededor `--suelo`, panel `--fondo` y encima `--alto` para tarjetas y bloques.
- **Tarjetas:** foto grande y, debajo, una franja a todo lo ancho del color del estado. Sin foto, el arco del logo recortado y la inicial.
- La foto sale de la web publicada aunque GitHub no se pueda leer.

**En las demás pantallas** (Marcos: «Me encanta que esto sea mucho más visible… ahora los demás apartados»), la misma idea: un bloque de color arriba y lo demás en bloques `--alto` de 14 px de esquina, sin rayas de lado a lado.
- **Resultados:** el bloque es lima (la marca, porque un resultado no es un estado) con el dato del TFM a 104 px y dos barras, hoy y con reglas. Después: fallos por web, Cliente Torpe contra el azar, el Guardián en marcha, el experimento y los minutos. En las barras, lima es hoy y blanco es con reglas.
- **Pendiente:** el bloque dice cuántas cosas hay para ahora, del color de lo más urgente. Cada cosa, en su bloque con el dibujo del estado en un círculo.
- **Un cambio** (ficha e historial): la cabecera va del color de cómo acabó.
- **Fallos posibles:** de cuántas formas se puede romper la web, hoy y con las reglas.
- **Probar:** la web se elige con botones, no con un desplegable.
- **Sin huecos en pantallas anchas:** si el cliente aún no ha cambiado nada, la ficha lleva el bloque con lo peor que haya que mirar; Probar va en dos columnas y los estados vacíos ocupan todo el ancho.

## Qué significa cada color (22-12)
Marcos: «los mensajes amarillos me dan la impresión de que algo está fallando». Así que el ámbar solo sale cuando algo falla de verdad:
- **Rojo:** hay algo roto o un cambio frenado.
- **Ámbar:** algo va mal aunque la web siga funcionando (un enlace roto, un aviso en un cambio, el panel de un cliente sin Guardián, GitHub que no responde).
- **Lima:** te toca a ti o puedes mejorar algo, y no hay nada roto (un visto bueno, una versión nueva del Guardián, reglas sin poner).
- **Verde:** bien. **Gris:** no se sabe o no importa (una web sin conectar, una de pruebas).
Nada se esconde: una web sin conectar no se cuenta en «Todo en orden en 2 webs» y se dice al lado.

## Herramientas (22-12, rondas 8 a 11)
Lo que ahorra trabajo a mano, aparte de vigilar: aviso con fechas, máquina del tiempo, cargar un Excel, buscar y cambiar, examinar y comparar webs, mudanza, entregar una web y aligerar fotos.
- **La portada son dos grupos, «Con las webs que ya llevas» (seis tarjetas) y «Para conseguir y entregar webs» (otras seis), cada una con un dibujo que enseña el resultado** (`.herramienta`), no un icono ni una lista: el aviso puesto en una web, la palabra marcada, la tabla, la nota, los megas de antes y de después. Se entiende sin leer.
- **Los dibujos usan solo los grises y el lima.** El lima marca lo que hace la herramienta.
- **Todas funcionan igual:** eliges la web, ves qué va a cambiar y se propone en GitHub. Nada cambia hasta que lo aceptas.
- **El bloque de color** sale cuando hay un resultado (la nota, los megas), no antes.
- **Lo que hay que hacer va en una lista** (`.puntos`): primero lo que falla (arco ámbar), después lo que marca la persona (círculo lima vacío) y al final, en gris, lo que ya está bien.
- **Al comparar,** la primera columna es la web de la que se habla y lleva fondo; el lima marca quién gana en cada fila.
- **Lo que se imprime o se publica se ve mientras se escribe** (`.hoja-previa`): formulario a la izquierda, hoja blanca a la derecha que se queda quieta al bajar. Lo usan «Carta e impresos» y «Páginas legales». En la hoja, el amarillo marca un dato que falta por escribir.
- **Un panel nuevo se enseña con sus campos dibujados** (`.muestra-panel`), un apartado plegado por página.
- **«Enséñalo»**: la web del bar va en un marco de móvil. Después de guardar, dos móviles: con borde rojo lo que se ha frenado y con borde verde lo que siguen viendo sus clientes.
- **«Comparado con lo que ya existe»** (en Resultados): una fila por herramienta con dos barras, lo que ve y lo que avisa sin motivo. Solo la del Guardián lleva el verde y una raya a la izquierda. Debajo se dice siempre la primera medida, la de antes de arreglarlo.
- **Prueba con usuarios** (en Resultados): la tarea se lee en grande sobre el bloque verde, con el cronómetro debajo; bola llena, lo hizo sola; media, con ayuda; vacía, no le salió.
- En el móvil, «Herramientas» en el menú de abajo se llama «Útiles», para que quepan cinco.

## Armazón
- **Ordenador:** menú a la izquierda (236 px) con los apartados y «Tus webs», cada una con su inicial y, a la derecha, el icono de su último estado. A la derecha, el panel oscuro con borde de 1 px y esquinas de 12 px, sobre un negro liso.
- **Móvil (hasta 860 px):** el logo arriba y los apartados fijos abajo, todos en una fila (los que haya, a partes iguales). Las dos barras son fijas y translúcidas (el contenido pasa por debajo, desenfocado) y el apartado elegido lleva una raya arriba. En la ficha, las pestañas se quedan justo debajo del logo. Las pestañas y los filtros que no caben se deslizan de lado y se difuminan en el borde.
- **Cabecera de pantalla** (`.banda`): título a la izquierda, acciones a la derecha, raya debajo. Un botón principal por pantalla.

## Colores
Solo hay tema oscuro («Noche neón»); no depende del modo del ordenador.

| Uso (variable) | Color |
|---|---|
| Marca `--neon` / su fondo suave `--neon-suave` | `#c5ff3d` / lima al 8 % |
| Panel `--fondo` | `#16191e` |
| Tarjetas y bloques sobre el panel `--alto` | `#20242b` |
| Alrededor `--suelo` | `#07080a` |
| Texto `--texto` / secundario `--suave` | `#eef0f3` / `#a3a9b4` |
| Texto pequeño gris (rótulos, pie del menú) `--rotulo` | `#969ca7` (5,6:1 sobre `--alto`; `--control` solo para bordes, no llega a 4,5:1) |
| Rayas `--linea` / `--linea-fuerte` | `#2a2f37` / `#3d434e` |
| Bien / aviso / mal | `#6fdc9a` / `#f2c14e` / `#ff7b72` |
| Fondo de algo frenado `--mal-fondo` | `#24130f` |
| Texto sobre el lima (botón principal) | `#0a0b0d` |

## Letra y espacio
- **Tres letras, todas OFL y servidas por la app (sin internet):** **Bricolage Grotesque** en títulos, nombres de web, logo y cifras (la eligió Marcos el 13-12-2026 entre Bricolage, Instrument Sans y Schibsted Grotesk: algo irregular y con carácter, como el logo; con Figtree sola la app se sentía «muy default»); **Figtree** en el texto (12-12-2026); **Geist Mono** en el código y los repositorios. Solo el juego latino. Texto 15 px, mínimo 13; h1 26 (−0,03 em, peso 650), h2 17; cifras del resumen 26. Peso 600 en títulos y cifras.
- Espaciados: 4, 8, 12, 16, 24, 32 y 48 px. El panel lleva 32 px a los lados (20 en el móvil).
- Esquinas: 6 px en detalles, 8 en botones y campos, 10 en bloques, 12 en el panel.

## Componentes
| Componente | Dónde | Qué es |
|---|---|---|
| Iconos propios `iconos.ts` | Toda la app | Todos salen del arco del logo y de una bola (el cambio). Los de catálogo (bandeja, matraz, escudo) a Marcos le parecían «muy IA». Menú: Webs, el arco; Pendiente, el arco con una bola arriba; Probar, el contorno del arco con la bola dentro; Resultados, tres arcos que suben. Se distinguen a 16 px |
| Icono de estado `punto()` | Toda la app | La historia de la puerta: publicado, la bola ha cruzado (dentro del arco); frenado, puerta cerrada y la bola fuera; aviso, la bola en el umbral; neutro, el arco de rayas; sin estado aún, de puntitos. Forma propia, no solo color |
| «Todo en orden» | Mis webs | El logo con su pupila (el Guardián vigilando) en verde, sobre un círculo verde muy suave |
| Etiqueta de estado `.estado` | Filas, ficha, cambios | Icono y texto dentro de una cápsula con borde y fondo del color del estado muy suaves (como Vercel o Sentry) |
| Inicial `.inicial` | Filas, menú, ficha | La primera letra de la web en un cuadradito gris (28 px; 20 en el menú; 34 en el título), para reconocerla de un vistazo |
| Resumen `.resumen-estado` | Mis webs, si no hay frenados | El logo en verde, «Todo en orden» y tres cifras a la derecha: webs vigiladas, cambios de esta semana y lo pendiente (enlace). Como un panel de monitores (Better Stack) |
| Tira de 20 | Tarjeta de cada web | Siempre 20 huecos: los vacíos en gris, los cambios en verde, ámbar o rojo, lo más nuevo a la derecha (como el historial de un monitor) |
| Alerta `.alerta` | Mis webs | El cambio frenado, con fondo rojo muy suave y «Ver el cambio». El cuándo («· hace 25 min») va más suave que el qué |
| Rótulo `.grupo-titulo` | Mis webs, Pendiente | Clientes, Pruebas, Ahora…: 13 px, 600, gris. Los títulos de sección de verdad son h2 (17 px, tinta) |
| Web sin leer `.alerta-linea` | Mis webs | Si GitHub falla en una sola web: una línea con cuál, por qué en palabras normales y «Ver»; el cambio frenado de las demás se sigue viendo. Si fallan todas, el error grande |
| Alerta suave `.alerta-suave` | Ficha | Algo pendiente que no es urgente (Guardián sin actualizar): borde fino, sin fondo, icono ámbar y un botón |
| Está bien así `.aceptar` | Detalle de un cambio, tarjeta de la web | Botón secundario pequeño (36 px) bajo un aviso leve: lo da por bueno y deja de salir. Los aceptados van plegados en `.aceptados` con «Volver a avisar» (ronda 6) |
| Veredicto `.veredicto` | Detalle de un cambio | «¿Acertó el Guardián?» con dos botones; el elegido queda marcado (`aria-pressed`) |
| Tira `.tira` | Mis webs | Un trazo por cambio revisado, del más viejo al más nuevo (10 como mucho) |
| **La puerta** `.puerta` | Detalle de un cambio | A la izquierda lo que hizo el cliente; en medio, la puerta; a la derecha, la web. Lo frenado se queda fuera y lo publicado pasa. Código en `puerta.ts` |
| Lista y detalle `.doble` | Historial | Cambios a la izquierda, agrupados por día («Hoy», «Ayer», «9 dic»; `.dia`), y el elegido a la derecha. En el móvil, uno u otro. Por defecto, solo lo del cliente; lo de Marcos, en «Tuyos» |
| Cifras `.cifras` | Ficha, Resultados | Tres como mucho, separadas por rayas. En la ficha cada cifra lleva a su pestaña (`.cifra-enlace`): al pasar el ratón se tiñe y sale «→» |
| Botón fijo `.barra-envio` | Reglas del panel | «Proponer las N reglas marcadas» (el número cambia al marcar) se queda abajo, translúcido, mientras bajas por la lista de reglas |
| Barras `.barra-doble` | Resultados, Mis webs | Gris: hoy. Tinta: con reglas. Siempre con el número al lado |
| Estados `.estado-vacio`, `.estado-error` | Todas | Qué pasa, qué significa y un botón para seguir. Vacío: marco de rayas discontinuas («aquí irá algo»). Error: borde rojo suave con raya roja a la izquierda |
| Dibujos de lo vacío `.dibujo` | Mis webs, ficha, Pendiente, Probar, Resultados | Cinco dibujos de líneas finas grises (`estatico/dibujos/`) con un solo punto lima, el ojo del logo: sin webs, sin cambios, nada pendiente, sin copia y sin resultados. Hechos con Higgsfield (GPT Image 2.6, SVG) el 12-12-2026 y recortados a mano. Van dentro de la página para que el CSS les dé el gris y el grosor (1,25 px). Decorativos (`aria-hidden`), quietos y fuera al imprimir. Solo en lo vacío: nunca en errores ni como adorno |
| Carga | Todas | Pasados 0,3 s, una raya recorre lo alto y, en vez de lo anterior, formas grises donde irá el contenido (esqueleto). En los botones, un aro. Casi nunca se ve: las pantallas salen con lo guardado y se ponen al día por detrás |
| Datos viejos `.edad-datos` | Todas | Raya fina arriba si lo que se ve tiene más de 10 min («Datos de GitHub de hace…»), o «Modo sin internet». Con `.edad-reiniciar`: «Hay una versión nueva de la app» si se bajó código con la app abierta (version.ts) |
| Resultado de probar `.resultado-prueba` | Probar | Primero el veredicto («El Guardián lo frenaría», «Se publicaría») con la puerta y los avisos, como en el historial; el correo y el registro, plegados. Mientras revisa, un punto que late |
| Ejemplos `.ejemplos` | Probar | Píldoras suaves (44 px de alto) que rellenan el valor con un cambio raro típico; no compiten con el botón principal |

## Logo
Un arco blando e irregular (la puerta que vigila el Guardián) con una pupila: un ser que vigila. Marcos (11-12-2026): le gusta «la irregularidad», no lo geométrico. Sale de mezclar las propuestas 6 y 8 de Higgsfield (Recraft V4.1), vectorizadas (`estatico/icono.svg` es la mezcla). Un solo color: lima neón, sin halo (en la pestaña, un lima algo más oscuro si el navegador está en claro). Nunca con degradado, sombra ni caja.

## Menú
Webs, Pendiente, Herramientas, Probar y Resultados. «Añadir web» es un botón dentro de Webs; la conexión con GitHub está al pie del menú. (El selector de tema Auto/Claro/Oscuro se quitó el 12-12-2026: con «Noche neón» solo hay tema oscuro.)
«Mis webs» es para trabajar: clientes y pruebas. Las webs del experimento del TFM están en Resultados («Webs del experimento»). «Cómo funciona» (`/como-funciona`) no va en el menú: se enlaza al pie de Mis webs; son los tres pasos con su cifra real y la puerta con un ejemplo frenado y otro publicado, para explicarlo en un minuto (por ejemplo, al tribunal).

## Movimiento
Sutil y siempre como respuesta a algo: un clic, pasar el ratón o abrir una pantalla. Corto: 0,1 a 0,5 s (hasta 0,9 s en gráfico, cifras, puerta y entrada del logo).
- **Clics:** sale una onda muy tenue del punto pulsado y el botón se hunde un poco (97 %). Al enviar, gira un aro y no se puede pulsar dos veces.
- **La puerta:** al abrir un cambio, el punto va hacia la puerta: si está frenado, se queda a este lado; si no, la cruza.
- **Pestañas:** la raya crece al pasar el ratón y viaja al apartado elegido. En la ficha, al bajar, la cabecera se esconde y las pestañas se quedan arriba. Entre pantallas, fundido; el menú no se mueve.
- **Desplegables:** se abren deslizándose y la flecha gira.
- **Abrir una web:** su nombre viaja desde la lista hasta el título de la ficha.
- **Cifras:** suben hasta su número. **Barras:** crecen al abrir.
- **Pasar el ratón:** filas y cifras con enlace se aclaran apenas (3 % de blanco). Nada más.
- **Logo (está vivo, a petición de Marcos):** el cuerpo respira despacio entre las formas 6 y 8 (9 s); la pupila sigue al ratón, parpadea cada 3-8 s y, si no hay ratón, mira a su alrededor. Al pulsarlo parpadea; mientras la app trabaja, va y viene; al abrir la app, el arco sube y cae la pupila (una vez por sesión).
- **Actualizar:** aviso corto «Actualizado» abajo.
- **Novedades (12-12):** la app pregunta a GitHub cada minuto (`/novedades`). Con cambios frenados, el título de la pestaña empieza por «(1)». Si llega algo nuevo, aviso abajo «Hay cambios nuevos en tus webs» con «Ver»; se queda hasta pulsarlo (nada se recarga solo).
- **Al instante (22-12, Marcos: «tarda mucho en cambiar de página cuando me manejo en el menú»):** pulsar algo enseña la pantalla ya, sin esperar a GitHub ni a una animación. El contenido entra todo a la vez en 0,15 s (nada de filas escalonadas ni subidas), y el fondo del menú se desliza en 0,18 s. Sustituye a los tiempos de «Fluidez» en lo de abrir una pantalla.
- **Fluidez (12-12, la pidió Marcos: «le faltan animaciones que den fluidez, a botones y a todo»):** al abrir una pantalla, los bloques y las filas entran escalonados (suben 8 px y aparecen, 35 ms entre una y otra, como mucho 12); el fondo gris de lo elegido en el menú se desliza de una entrada a otra, y la raya de los filtros del historial viaja como la de las pestañas; los botones se hunden al pulsar y vuelven con rebote; los campos encienden un halo suave al escribir; los dibujos de las pantallas vacías se dibujan solos una vez (0,4 s) y su punto lima aparece al final; el punto rojo de un cambio frenado late una vez al abrir; los enlaces a otra parte de la página bajan suaves.
Sin librerías. Nada que se mueva solo en bucle (salvo el logo y mientras algo está en curso) ni aparezca al bajar la página. Con «reducir movimiento», el logo se queda quieto con la forma mezclada.

## Pulido (12-12-2026)
Marcos pidió que se viera «mejor, pero respetando que es minimalista». Nada de color nuevo ni de tarjetas: solo jerarquía, aire y detalles de producto (referencias: Linear, Vercel, Stripe).
- **Una sola escala de títulos:** h1 24, h2 17 en todas las pantallas (antes, Resultados mezclaba rótulos pequeños con títulos), rótulos 13 en gris.
- **Campos:** flecha propia en las listas, casillas de 18 px y un halo suave al escribir (además del borde de tinta).
- **Botones secundarios:** al pasar el ratón se tiñen un 4 %; el borde no se vuelve negro.
- **Tablas:** filas más bajas, se marcan al pasar el ratón; en las reglas, la regla no se parte y el porqué va en gris.
- **Listas del texto:** guion fino gris en vez del punto.
- **Sistema:** selección y barras de desplazamiento con los grises de la app; con barras fijas, lo que se enfoca con el teclado no queda debajo (`scroll-padding`).
- **Avisos repetidos juntos:** el mismo aviso en varias páginas sale una vez («(a.html → x; b.html → x y 3 más)»), en el historial y en Probar. El correo al cliente no cambia (es el del Guardián).
- **Textos:** singular y plural bien («1 frenado»), y «Qué hacer:» siempre empieza en mayúscula.
- **Comprobado:** 0 avisos de axe-core en 14 pantallas (ordenador y móvil; antes de «Noche neón») y sin desborde lateral.

## Un sitio para cada cosa (22-12-2026)
Marcos pidió mejorar la interfaz. El estilo no cambia (mismo negro, mismo lima, mismas letras, logo e iconos); cambia el orden. Con las rondas de mejoras, el estado de cada web salía tres veces en «Mis webs» (Semáforo, tabla y menú) y en la ficha lo urgente quedaba debajo de las cifras del experimento.
- **Mis webs:** primero el cambio frenado (o «Todo en orden») y después **una tarjeta por web** (`.tarjeta`), que junta el Semáforo y la tabla: la foto de la web, el nombre, el estado en su etiqueta, el porqué en una frase y la tira de 20. Las cifras «sin reglas → con reglas» se quedan en la ficha y en Resultados.
- **Foto de la web** (`miniatura.ts`): la portada publicada, tal como se ve hoy. La hace la app una vez al día abriendo la portada como cualquier visita (solo mirar, sin tocar nada). Si no hay, su inicial en grande.
- **Menú:** «Pendiente» lleva su número (`.contador`); en rojo si algo está mal ahora.
- **Pendiente:** cada fila acaba en un botón que dice lo que hace («Ver el cambio», «Elegir reglas»), no en «Ir».
- **Cada aviso, con su arreglo (22-12):** Marcos abrió desde Pendiente lo que salía en rojo y la ficha le dijo «Todo en orden». Desde entonces, el botón de una fila **lo arregla ahí mismo** («Actualizar el Guardián», «Borrarlas») o abre **el sitio exacto** (la regla, el cambio, la propuesta); nunca la ficha a secas. En lo rojo el botón es el lima. La ficha empieza por las mismas filas (`#por-hacer`), y «Todo en orden» solo sale, ahí y en Mis webs, si no queda nada urgente. El título al que se llega se subraya en lima (`h2:target`).
- **Pantalla de espera (`.espera`, 22-12):** si un botón tarda más de 0,3 s (o un enlace, más de 1,8 s), el logo en grande, con el punto que va y viene y dos ecos que salen del arco, y debajo qué se está haciendo («Borrando las ramas viejas…»). A los 5 s añade que sigue en marcha. Sin porcentajes: no se sabe cuánto falta. Con «menos movimiento», quieto.
- **El 83 % de Resultados** pasa de 104 a 72 px: se ve, pero no manda tanto (lo pidió Marcos).
- **Ficha** (`.ficha`): a la izquierda, lo que ha pasado (último cambio, anteriores, tus cambios); a la derecha (`.ficha-lado`), cómo está la web: foto, lista de comprobaciones (`.salud`) y lo que hay que poner al día. Las cifras del experimento, después. Si la web no tiene cambios, las cifras van primero.
- **Historial:** a la izquierda los filtros; a la derecha, aparte, lo que hace algo (informe, deshacer, actualizar). La lista es más compacta: icono, campo y, debajo, el estado con su palabra y la hora.
- **Un cambio:** el campo se lee como una ruta (`.ruta`): lo de delante en gris y el campo en blanco. En la puerta se marca solo lo que cambia (`mark`). El motivo y qué hacer van en un bloque teñido del color del estado.
- **Un color, un significado:** en rojo solo lo que está mal; un cambio que espera el visto bueno corre prisa, pero va en amarillo. Lo que vio la vigilancia de cada mañana sale también en la ficha, y la cabecera dice lo mismo en todas las pestañas.
- **Rótulos** en minúscula normal (13 px), no en mayúsculas: se leen mejor y parecen menos de plantilla. Sustituye a lo dicho en la regla 5.

## Revisión semanal (22-12-2026)

- **Lo nuevo manda:** solo lo que ha aparecido desde la última revisión lleva la marca lima («Nuevo») y va primero. Lo que sigue abierto va en gris y sin amarillo: que haya algo pendiente en una web no es que la app falle.
- **El bloque de arriba:** rojo si hay algo grave, lima si hay algo nuevo y verde si no hay nada nuevo.
- **Las semanas** (`.semanas`): un cuadro por revisión con cuántas cosas había abiertas; el último, en lima.
- **Lo que falta del cliente** (`.material`): una caja por cliente con cuánto ha llegado en grande, su barra y, a la derecha, el mensaje ya escrito. Lo que llega se tacha con un clic.
- **Herramientas con siete tarjetas** (`.de-7`): la primera ocupa la fila entera, con su dibujo al lado.

## Conseguir y cobrar webs (22-12-2026, ronda 14)

- **Así quedaría tu web** (`.maqueta`): a la izquierda lo que se escribe; a la derecha la web en un ordenador y en un móvil, que cambia al escribir. Lo imprescindible a la vista (nombre, sector, pueblo, fotos, estilo y color); los textos, plegados. En el móvil, la vista previa va primero.
- **Los tres diseños de las webs** (`plantillas/web-nueva/`): Directo (color a toda la pantalla y letra muy ancha), Cálido (mitad papel, mitad foto) y Elegante (foto entera y letra fina). No usan ni el color ni las letras de la app: son del negocio. Sin fotos, un dibujo de líneas de su oficio. El color se oscurece lo justo para que se lea (4,5 a 1).
- **Clientes y cobros** (`.cliente`): una caja por cliente con el camino de cinco puntos, que se pulsan. A la izquierda, qué toca; a la derecha, el dinero. Lo que debe, arriba y en lima.
- **En Pendiente**, «Con tus clientes, hoy» va en lima: toca hacerlo, pero no hay nada roto. Se marca desde su fila.

## Herramientas pulidas (22-12-2026, ronda 15)

- **Antes de proponer, se ve el cambio.** En Excel (`.hoja`) y en Buscar, cada texto sale con lo que hay tachado y lo que habrá en lima. Lo que no cabe se corrige en su casilla, con el motivo debajo. Se desmarca lo que no se quiera.
- **Portada de Herramientas** en tres pasos: conseguir un cliente, hacerle la web y entregarla, y llevarla. Arriba, un buscador («/» para escribir, Intro para abrir) y las que más se usan.
- **Lo que se escribe una vez** (nombre del cliente, quién firma, color) sale ya puesto en las demás.
- **Formularios:** la caja llega hasta el borde, como las listas de debajo; los campos no pasan de 664 px. Las notas nunca van pegadas a una caja.
- **Nota de Examinar:** con dos cosas importantes ya no puede salir en verde.

## Repaso a fondo (23-12-2026, ronda 16)

- **Reglas del panel** (`.tipos-regla`): cinco o seis filas por lo que evitan («Que no se pueda pegar código · 24 campos»), no una tabla con una línea por regla. La casilla de la fila marca todas; se abre para elegir campo a campo.
- **Los campos se llaman como en el panel** («Portada › Obras › Título»), nunca como en el archivo (`inicio.obras[0].titulo`).
- **Lo que no está mal, corto.** Los contadores a cero no salen. Las mejoras no suman en el número del menú. El mismo aviso en varias webs es una fila con un botón por web.
- **Clientes y cobros:** abierto quien tiene algo para hoy; los demás, en una línea.
- **Al terminar una tarea larga:** un bloque «Listo» con su botón (o «No ha terminado» y por qué) y el registro plegado. Si se estaba mirando, el resultado se abre solo.
- **Antes de deshacer**, se ve lo que pone hoy y lo que volvería a poner.
- **En el móvil:** la tira de pestañas empieza en la abierta y la barra de abajo lleva solo el botón.

## Antes y después (23-12-2026, ronda 17)

- **Dentro de «Examinar una web»**, no como herramienta aparte: el botón sale cuando hay dos exámenes.
- **La hoja del cliente:** arriba, los dos móviles con su captura y su nota. Debajo, lo escrito a mano, lo que ya no falla (dicho en positivo, con lo que pasaba antes en gris), lo que ha mejorado y los apartados. Lo que queda es opcional.
- **Nada se da por arreglado sin estarlo:** lo que sigue pero menos va en «Lo que ha mejorado», con las dos cifras. Si la nota no sube, la app avisa antes de enseñársela a nadie.

## Las hojas que recibe el cliente (23-12-2026, ronda 18)

- **Todas parecen de la misma casa:** banda con el color de quien firma, título grande y, si las hay, las cifras dentro de la banda. También el informe del mes, que se había quedado como un texto suelto.
- **Se ve antes de mandarla:** la pantalla enseña la hoja tal cual sale en el PDF, no otra versión.
- **La segunda hoja también tiene margen:** `@page` con margen y la primera sin él, para que la banda llegue al borde. Nunca una hoja casi vacía por una sola línea.
- **Sin emojis ni apartados que repitan lo de arriba.**
- **El correo de un cambio frenado (`src/guardian/correo.ts`) es de la misma familia:** primero que la web sigue bien, luego qué corregir y el botón del panel. Nada técnico: eso se queda en GitHub y en la app.

## Resultados (23-12-2026, ronda 19)

- **Arriba, la cifra que se puede defender:** webs que el Guardián no conocía (`resultados/webs-nuevas/reservadas.json`), nunca la de las webs con las que se hizo.
- **Frenar, avisar y callar van separados:** detectar no es evitar. La barra va a escala, aunque un tramo casi no se vea, y se distingue por la trama: relleno, rayas y hueco.
- **El 83 % sigue, pero explicado:** al lado, lo que bajan los fallos en webs que no se usaron.

## Correos y Safari (23-12-2026, ronda 20)

- **Las capturas se ven dentro del correo,** cada una bajo su título, y no como archivos sueltos. Siempre con texto alternativo, y el correo va también en versión de solo texto.
- **Todos los correos comparten hoja:** franja de color con lo que ha pasado, qué hacer, un botón y el pie. El del informe del mes enseña las cifras; el detalle va en el PDF.
- **Las barras fijas casi no transparentan (96 %):** el desenfoque no se ve en todos los navegadores, y sin él se leía el texto de debajo.

## Fallos, herramientas y demo (23-12-2026, ronda 21)

- **Un fallo son dos golpes de vista:** qué hace el cliente (en negrita) y qué pasa. Los campos, a la derecha y plegados; el mismo despiste no sale dos veces por ser de otro tipo de campo.
- **Herramientas en el móvil van en filas:** dibujo pequeño a la izquierda y texto al lado, para verlas todas sin bajar tanto.
- **«Cómo funciona» usa la misma cifra que Resultados** (webs que no conocía), nunca la de los casos propios.
- **Lo que recibe el cliente se enseña tal cual:** es el correo de verdad, el mismo código que lo manda.
- **«Enséñalo» en móvil y tableta:** botones, móvil de la web y, debajo, el panel. Al pulsar un botón se tiene que ver lo que pasa sin bajar.

## Poner el Guardián paso a paso (23-12-2026, ronda 22)

- **Siempre se ve qué toca ahora.** «Instalar el Guardián» es una lista de seis pasos; el que toca va abierto y con borde lima, los hechos llevan su marca y los demás se pueden abrir igual. Se marca sola con lo que se lee de GitHub: nada de casillas que rellenar a mano.
- **En la ficha, una web nueva no es un aviso:** sale «Ahora toca…» en lima, no en amarillo.
- **Al volver de GitHub no se enseña lo de antes.** Esa página vuelve a leer; las propuestas llevan el botón «Ya la he aceptado».
- **Si algo se para, se dice por qué y qué hacer**, con el formulario relleno para repetir. «Se ha parado» no es un motivo.
- **Dos fotos iguales no se enseñan**, ni en la app ni en el correo.

## Imprimir
El informe del mes tiene «Imprimir o guardar en PDF»: al imprimir se quita el menú, las pestañas y los botones.

## Comprobar siempre
320, 390, 860, 1280 y 1920 px; sin desborde lateral; botones y entradas de 44 px; foco visible con teclado; contraste de 4,5 en textos; «reducir movimiento» respetado.

## Consejos de diseño aplicados (13-12-2026)
De la nota del Obsidian `Webs/Consejos de diseño web.md`, lo que faltaba: alturas con `100dvh`; `touch-action: manipulation`; campos a 16 px en el móvil; efectos de ratón anulados con `@media (hover: none)`; `overscroll-behavior: contain` en el menú; `scroll-margin-top`; `text-wrap: pretty` en párrafos; profundidad en oscuro con una raya clara arriba (no sombras grandes); esquinas concéntricas en el aviso con botón; el lima rebajado en las barras de la tabla (el lima entero, solo en lo que se pulsa); texto de botón centrado con `text-box` y sin saltar de línea; nada entra desde escala 0; los avisos que se van solos esperan con el ratón encima o la pestaña oculta.

## Más pequeño (23-12-2026, ronda 24)

Marcos pidió que las pantallas no se vean tan grandes, con Resultados como ejemplo. Los colores llenos se quedan (son lo que más le gustó); ocupan menos.
- **Resultados** cabe en pantalla y media: la cifra (48 px) y sus dos barras van en una sola banda, y lo demás en dos columnas. Las webs del experimento son una lista de enlaces: sus cifras ya están en la primera gráfica.
- **Herramientas:** el dibujo va pequeño y a la izquierda del texto, no encima.
- **Ficha:** el último cambio y los anteriores, uno al lado del otro si caben.
- **Entregar y Examinar:** listas y apartados en columnas cuando hay sitio.
- **Tamaños:** título de los bloques de color, 25 px (antes 34); cifras, 30 px (antes 44); nota de Examinar, 84 px (antes 150). La letra del texto no baja de 13 px.
- **Regla:** si algo queda con media pantalla vacía a la derecha, va en columnas antes que hacia abajo.

## Cuando algo va mal o hay mucho (23-12-2026, ronda 25)

- Si algo no se ha podido mirar, se dice; nunca «todo en orden» ni «nada pendiente» por no saber.
- Con datos viejos en pantalla, la línea de arriba dice de cuándo son y por qué no llegan los nuevos.
- Los errores, en español: qué pasa, qué hacer y un botón. Lo técnico, plegado en «Detalle técnico».
- «Mis webs» enseña como mucho tres cosas urgentes y un botón a Pendiente. Con más de ocho webs, en el móvil las tarjetas van sin foto.

## Bloques más tranquilos y aceptar sin salir (24-12-2026, ronda 26)

Marcos: «los cuadrados que son súper grandes y súper llamativos, hacerlos un pelín más pequeños». Sustituye a «Que se note» en lo que toca a los bloques.
- **El color va en el dibujo, no en todo el bloque.** El bloque de arriba (`.resumen-estado`, `.alerta`, `.detalle-cabeza`) lleva el 11 % del color del estado sobre `--alto` y un borde fino del mismo color. El dibujo, de 38 px, va a color entero. El título baja de 34 a 20 px. Se sigue sabiendo cómo está todo antes de leer.
- **Un solo botón a color entero por pantalla:** el que hay que pulsar.
- **Propuestas** (`paginas/propuesta.ts`): lo que prepara la app se ve y se acepta aquí, sin entrar en GitHub. Arriba, si se puede aceptar ya; debajo, lo de antes tachado y lo nuevo. En `/propuestas` salen las de todas las webs con su casilla.
- **Decide siempre la persona.** Si GitHub la está probando, «Aceptar» deja de ser el botón principal; si no pasa la prueba, no hay botón de aceptar.
- **Corregir un cambio frenado** (`paginas/corregir.ts`): el campo, por qué se frenó y la casilla con lo que puso el cliente, todo junto. «Dejarlo como estaba» devuelve lo publicado. Lo demás que cambió a la vez va plegado.
- **Ajustes del Guardián** (`paginas/ajustes.ts`): tres cajas con casillas. Cada casilla dice a cuántos campos de ese panel afecta. Con el Guardián ya puesto, los pasos hechos no salen.
- **Añadir web:** primero la lista de webs con panel que hay en su GitHub; escribir la dirección queda plegado.
- **«En los últimos 30 días»** (Mis webs): lo publicado solo y lo que se frenó. Solo se cuentan cosas que han pasado; nunca horas ni dinero ahorrados.
- **Las ayudas de los campos** («por ejemplo…», «opcional…») no salen al decir dónde está algo (`sinAyudas`).

**Movimiento nuevo**, siempre como respuesta a algo y sin retrasar nada:
- Las casillas son propias: la marca brota al pulsar.
- Al pasar por la tarjeta de una web, sube 2 px, la portada se acerca y su tira de cambios hace una ola.
- Al aceptar una propuesta, la bola cruza el arco y el dibujo late una vez.
- Mientras el Guardián revisa un cambio, la bola va hacia la puerta (`.camino`) y la pantalla se pone al día sola. Es de lo poco que se mueve en bucle: está pasando en ese momento.

### La primera vez (24-12-2026, ronda 27)

Quien abre la app sin webs no sabe qué hace. La primera pantalla lo enseña antes de pedirle nada:

- **Bienvenida** (`paginas/bienvenida.ts`): una frase, el bar inventado roto y bien al lado, y un solo botón lima, «Pruébalo con este bar». Conectar GitHub y añadir una web van debajo.
- **La prueba del bar** llega con el fallo puesto. «Guardar como el cliente» se queda abajo a la vista (`.barra-envio`), y el resultado cabe en una pantalla: veredicto a la izquierda y los dos móviles a la derecha.
- **Nada de ceros:** si todavía no hay datos, no se enseña la cifra.
- **«Clave de GitHub»**, no «token». «Token» solo sale donde lo pone GitHub en su página.
- La pantalla dice también para qué webs sirve (GitHub y Pages CMS) y qué no hace.

### Leída por primera vez (24-12-2026, ronda 30)

La app usada desde cero por alguien que la acaba de comprar y no sabe de webs:

- **Una propuesta dice qué va a pasar, no qué archivos toca.** Primero lo que cambia para el cliente, con las reglas juntas por lo que evitan; «Campo a campo», «Datos técnicos» y la lista de archivos van plegados. Nunca sale el nombre interno de un fallo (`texto-tecnico`).
- **Los bloques de color son una franja** (dibujo de 32 px y título de 18). No repiten las cuentas que ya llevan los grupos de debajo.
- **Mientras falte un paso, solo se ve el paso.** Los ajustes van plegados hasta terminar. Encima, un tramo por paso (`.puesta-avance`): verde lo hecho, lima lo que toca.
- **Lo que hay que llevar a otra página se copia al pulsarlo** (`.copiar`).
- **«Rama», «main» y «contenido» solo salen donde hay que pulsarlos en GitHub** y en «Datos técnicos».
- **Si el cliente deja la web como estaba, se acaba el rojo:** no queda nada por arreglar.
