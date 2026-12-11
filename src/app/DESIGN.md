# DESIGN.md · App del Guardián

Leer antes de tocar cualquier pantalla de la app. Si el diseño cambia, se cambia primero aquí y después el código.

## Qué se busca
Marcos (11-12-2026): «sencilla de entender y a la vez minimalista y seria». Se entiende sin saber programar y se lee de un vistazo.

## Reglas
1. **Una idea por pantalla.** El título dice qué es; debajo, una frase y como mucho tres cifras.
2. **Palabras normales.** «Fallos posibles», «con reglas», «frenado». Los nombres internos (Cliente Torpe, realistas, causas) solo donde se explican o dentro de «Datos técnicos».
3. **Lo técnico, plegado.** Tablas completas, rutas y configuración van en un desplegable. No se borra: hace falta para la memoria.
4. **El color solo dice estado:** verde bien, ámbar aviso, rojo frenado o grave. Todo lo demás, tinta y grises. Los gráficos también.
5. **Rayas finas, no cajas.** Sin bandas de color, tarjetas, sombras ni degradados.

## Colores
| Uso | Claro | Oscuro |
|---|---|---|
| Fondo / texto | `#ffffff` / `#16181d` | `#131417` / `#f2f3f5` |
| Texto secundario | `#565b66` | `#a7acb6` |
| Rayas | `#e6e8eb`, `#c9cdd3` | `#2a2d33`, `#3f444c` |
| Bien / aviso / mal | `#17703f` / `#8a5a00` / `#b3261e` | `#6fcf97` / `#e6b450` / `#ff8a80` |

## Letra y espacio
- Solo **IBM Plex Sans** (licencia OFL; trazos rectos: a Marcos le gustan las formas redondeadas, pero no las letras), dentro de la app (funciona sin internet). h1 32 px, h2 20, texto 16, mínimo 13. Peso 600 en títulos y cifras.
- Columna de 960 px. Botón principal: tinta sobre blanco; uno por pantalla.

## Logo
Un arco (la puerta que vigila el Guardián) con un punto (el cambio que pasa). Hecho con Higgsfield (Recraft V4.1) y limpiado a mano en `estatico/icono.svg`. Un solo color; cambia solo en modo oscuro. Nunca con degradado, sombra ni caja.

## Menú
Webs, Probar y Resultados. «Añadir web» es un botón dentro de Webs; la conexión con GitHub está en el pie.

## Movimiento
Sutil y siempre como respuesta a algo: un clic, pasar el ratón o abrir una pantalla. Corto: 0,1 a 0,5 s (hasta 0,9 s en gráfico, cifras y entrada del logo).
- **Clics:** sale una onda del punto pulsado y el botón se hunde (93 %) y rebota. Al enviar, gira un aro y no se puede pulsar dos veces.
- **Menú y pestañas:** la raya crece al pasar el ratón y viaja al apartado elegido. Entre pantallas, fundido; la cabecera no se mueve.
- **Desplegables:** se abren deslizándose y la flecha gira.
- **Abrir una web:** su nombre viaja desde la lista hasta el título de la ficha.
- **Cifras:** suben hasta su número.
- **Resultados:** al abrir, los puntos van de «hoy» a «con reglas» y crecen las barras.
- **Logo (el Guardián vigila):** el punto sigue al ratón. Al pulsarlo parpadea; mientras la app trabaja, va y viene; al abrir la app, el arco sube y cae el punto (una vez por sesión).
- **Actualizar:** aviso corto «Actualizado» abajo.
Sin librerías. Nada que se mueva solo en bucle (salvo mientras algo está en curso) ni aparezca al bajar la página.

## Comprobar siempre
390, 760 y 1280 px, en claro y oscuro; sin desborde lateral; botones y entradas de 44 px; foco visible; «reducir movimiento» respetado.
