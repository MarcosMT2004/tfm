# DESIGN.md · App del Guardián

Leer antes de tocar cualquier pantalla de la app. Si el diseño cambia, se cambia primero aquí y después el código.

## Qué se busca
Marcos (11-12-2026): «sencilla de entender y a la vez minimalista y seria», «que parezca un producto profesional», al nivel de Linear, Vercel o Stripe. Entre dos propuestas eligió la **A (Puesto de control) con la puerta de la B**.

## Reglas
1. **Lo importante, en 3 segundos.** Si hay un cambio frenado, es lo primero de «Mis webs», con su botón. Lo del experimento va al final.
2. **Palabras normales.** «Fallos posibles», «con reglas», «frenado». Los nombres internos (Cliente Torpe, realistas, causas) solo donde se explican o dentro de «Datos técnicos».
3. **Lo técnico, plegado.** Tablas completas, rutas y configuración van en un desplegable. No se borra: hace falta para la memoria.
4. **El color solo dice estado:** verde bien, ámbar aviso, rojo frenado o grave. Todo lo demás, tinta y grises, también los gráficos. El estado lleva siempre su palabra al lado.
5. **Rayas finas, no tarjetas.** Hay un solo panel; dentro se separa con rayas. Sin sombras ni degradados.

## Armazón
- **Ordenador:** menú a la izquierda (236 px) con los apartados y «Tus webs», cada una con el punto de su último estado. A la derecha, un panel blanco con borde y esquinas de 12 px.
- **Móvil (hasta 860 px):** el logo arriba y los apartados fijos abajo, todos en una fila (los que haya, a partes iguales). Las dos barras son fijas y translúcidas (el contenido pasa por debajo, desenfocado) y el apartado elegido lleva una raya arriba. En la ficha, las pestañas se quedan justo debajo del logo. Las pestañas y los filtros que no caben se deslizan de lado y se difuminan en el borde.
- **Cabecera de pantalla** (`.banda`): título a la izquierda, acciones a la derecha, raya debajo. Un botón principal por pantalla.

## Colores
| Uso (variable) | Claro | Oscuro |
|---|---|---|
| Panel `--fondo` | `#ffffff` | `#17181b` |
| Alrededor `--suelo` | `#f6f7f8` | `#0f1012` |
| Texto `--texto` / secundario `--suave` | `#17191d` / `#5c626d` | `#eceef1` / `#a0a6b1` |
| Rayas `--linea` / `--linea-fuerte` | `#e4e6ea` / `#ced2d8` | `#292c32` / `#3f444d` |
| Bien / aviso / mal | `#17703f` / `#8a5a00` / `#b3261e` | `#6fcf97` / `#e6b450` / `#ff8a80` |
| Fondo de algo frenado `--mal-fondo` | `#fdf1f0` | `#2a1817` |

## Letra y espacio
- Solo **IBM Plex Sans** (licencia OFL; trazos rectos: a Marcos le gustan las formas redondeadas, pero no las letras), dentro de la app (funciona sin internet). Texto 15 px, mínimo 13 (12 solo en los rótulos de día del historial); h1 24 (con −0,02 em), h2 17; el cambio frenado y el detalle, 22-24; cifras 34. Peso 600 en títulos y cifras.
- Espaciados: 4, 8, 12, 16, 24, 32 y 48 px. El panel lleva 32 px a los lados (20 en el móvil).
- Esquinas: 6 px en detalles, 8 en botones y campos, 10 en bloques, 12 en el panel.

## Componentes
| Componente | Dónde | Qué es |
|---|---|---|
| Alerta `.alerta` | Mis webs | El cambio frenado, con fondo rojo muy suave y «Ver el cambio». El cuándo («· hace 25 min») va más suave que el qué |
| Fila de estado `.todo-bien` | Mis webs | «Todo en orden» o «Hay 3 cosas que mejorar»: una fila de lado a lado con su raya debajo, como la alerta |
| Rótulo `.grupo-titulo` | Mis webs, Pendiente | Clientes, Pruebas, Ahora…: 13 px, 600, gris. Los títulos de sección de verdad son h2 (17 px, tinta) |
| Alerta suave `.alerta-suave` | Ficha | Algo pendiente que no es urgente (Guardián sin actualizar): borde fino, sin fondo, punto ámbar y un botón |
| Veredicto `.veredicto` | Detalle de un cambio | «¿Acertó el Guardián?» con dos botones; el elegido queda marcado (`aria-pressed`) |
| Tira `.tira` | Mis webs | Un trazo por cambio revisado, del más viejo al más nuevo (10 como mucho) |
| **La puerta** `.puerta` | Detalle de un cambio | A la izquierda lo que hizo el cliente; en medio, la puerta; a la derecha, la web. Lo frenado se queda fuera y lo publicado pasa. Código en `puerta.ts` |
| Lista y detalle `.doble` | Historial | Cambios a la izquierda, agrupados por día («Hoy», «Ayer», «9 dic»; `.dia`), y el elegido a la derecha. En el móvil, uno u otro. Por defecto, solo lo del cliente; lo de Marcos, en «Tuyos» |
| Cifras `.cifras` | Ficha, Resultados | Tres como mucho, separadas por rayas. En la ficha cada cifra lleva a su pestaña (`.cifra-enlace`): al pasar el ratón se tiñe y sale «→» |
| Botón fijo `.barra-envio` | Fallos y reglas | «Proponer las elegidas» se queda abajo, translúcido, mientras bajas por la lista de reglas |
| Barras `.barra-doble` | Resultados, Mis webs | Gris: hoy. Tinta: con reglas. Siempre con el número al lado |
| Estados `.estado-vacio`, `.estado-error` | Todas | Qué pasa, qué significa y un botón para seguir. Vacío: marco de rayas discontinuas («aquí irá algo»). Error: borde rojo suave con raya roja a la izquierda |
| Carga | Todas | Pasados 0,3 s, una raya recorre lo alto y, en vez de lo anterior, formas grises donde irá el contenido (esqueleto). En los botones, un aro. Casi nunca se ve: las pantallas salen con lo guardado y se ponen al día por detrás |
| Datos viejos `.edad-datos` | Todas | Raya fina arriba si lo que se ve tiene más de 10 min («Datos de GitHub de hace…»), o «Modo sin internet». Con `.edad-reiniciar`: «Hay una versión nueva de la app» si se bajó código con la app abierta (version.ts) |
| Resultado de probar `.resultado-prueba` | Probar | Primero el veredicto («El Guardián lo frenaría», «Se publicaría») con la puerta y los avisos, como en el historial; el correo y el registro, plegados. Mientras revisa, un punto que late |
| Ejemplos `.ejemplos` | Probar | Píldoras suaves (44 px de alto) que rellenan el valor con un cambio raro típico; no compiten con el botón principal |

## Logo
Un arco blando e irregular (la puerta que vigila el Guardián) con una pupila: un ser que vigila. Marcos (11-12-2026): le gusta «la irregularidad», no lo geométrico. Sale de mezclar las propuestas 6 y 8 de Higgsfield (Recraft V4.1), vectorizadas (`estatico/icono.svg` es la mezcla). Un solo color; cambia solo en modo oscuro. Nunca con degradado, sombra ni caja.

## Menú
Webs, Pendiente, Probar y Resultados. «Añadir web» es un botón dentro de Webs; la conexión con GitHub está al pie del menú. Debajo, el tema: «Auto» (sigue al sistema), «Claro» u «Oscuro»; se recuerda en el navegador (útil en la defensa, con un proyector). En el móvil, sus botones miden 44 px.
«Mis webs» es para trabajar: clientes y pruebas. Las webs del experimento del TFM están en Resultados («Webs del experimento»). «Cómo funciona» (`/como-funciona`) no va en el menú: se enlaza al pie de Mis webs; son los tres pasos con su cifra real y la puerta con un ejemplo frenado y otro publicado, para explicarlo en un minuto (por ejemplo, al tribunal).

## Movimiento
Sutil y siempre como respuesta a algo: un clic, pasar el ratón o abrir una pantalla. Corto: 0,1 a 0,5 s (hasta 0,9 s en gráfico, cifras, puerta y entrada del logo).
- **Clics:** sale una onda del punto pulsado y el botón se hunde (93 %) y rebota. Al enviar, gira un aro y no se puede pulsar dos veces.
- **La puerta:** al abrir un cambio, el punto va hacia la puerta: si está frenado, se queda a este lado; si no, la cruza.
- **Pestañas:** la raya crece al pasar el ratón y viaja al apartado elegido. En la ficha, al bajar, la cabecera se esconde y las pestañas se quedan arriba. Entre pantallas, fundido; el menú no se mueve.
- **Desplegables:** se abren deslizándose y la flecha gira.
- **Abrir una web:** su nombre viaja desde la lista hasta el título de la ficha.
- **Cifras:** suben hasta su número. **Barras:** crecen al abrir.
- **Logo (está vivo, a petición de Marcos):** el cuerpo respira despacio entre las formas 6 y 8 (9 s); la pupila sigue al ratón, parpadea cada 3-8 s y, si no hay ratón, mira a su alrededor. Al pulsarlo parpadea; mientras la app trabaja, va y viene; al abrir la app, el arco sube y cae la pupila (una vez por sesión).
- **Actualizar:** aviso corto «Actualizado» abajo.
- **Novedades (12-12):** la app pregunta a GitHub cada minuto (`/novedades`). Con cambios frenados, el título de la pestaña empieza por «(1)». Si llega algo nuevo, aviso abajo «Hay cambios nuevos en tus webs» con «Ver»; se queda hasta pulsarlo (nada se recarga solo).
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
- **Comprobado:** 0 avisos de axe-core en 14 pantallas (claro, oscuro, ordenador y móvil) y sin desborde lateral.

## Imprimir
El informe del mes tiene «Imprimir o guardar en PDF»: al imprimir se quita el menú, las pestañas y los botones.

## Comprobar siempre
320, 390, 860 y 1280 px, en claro y oscuro; sin desborde lateral; botones y entradas de 44 px; foco visible con teclado; contraste de 4,5 en textos; «reducir movimiento» respetado.
