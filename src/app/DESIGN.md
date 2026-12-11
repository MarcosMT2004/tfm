# DESIGN.md · App del Guardián

Leer antes de tocar cualquier pantalla de la app. Si el diseño cambia, se cambia primero aquí y después el código.

## Para qué y para quién
Una herramienta de trabajo para revisar webs de clientes: qué fallos puede provocar el cliente desde el panel, qué reglas lo evitan y qué ha frenado el Guardián. Primero la usa Marcos; más adelante, clientes que no saben de programación. Tiene que verse seria, ordenada y fiable, pero no como una plantilla.

## Idea
Un puesto de mando de señales de tren. Cada cambio del cliente es un tren que va del **Panel** a la **Web** pasando por el **Guardián**, que le deja pasar o le para. Esa idea sale en:
- el recorrido de cada web en «Mis webs» (Panel → Guardián → Web; cuadro coral cuando se frena),
- el gráfico de antes y después en «Cifras»,
- el icono (escudo con señal).

## Colores
| Uso | Claro | Oscuro |
|---|---|---|
| Banda de arriba (cabecera, título, cifras, pestañas) | verde profundo `#00463c` | `#003129` |
| Cifras en la banda, botón principal en la banda | verde lima claro `#e6f5c8` | igual |
| Lo que se frena o falla | coral `#ff6f59` (sobre verde), `#c2381f` (texto sobre blanco) | `#ff8b77` |
| Lo que pasa bien | `#0b7650` | `#72d3a6` |
| Avisos leves | `#925f00` | `#e9bb5c` |
| Fondo / texto | blanco / `#0f1f1b` | `#0b1513` / `#e6eeeb` |

Un color manda (el verde), el lima lo acompaña y el coral marca solo lo importante. Nada de degradados morados, sombras grandes ni tarjetas con borde de color.

## Letra
- **Inter Tight 700** para títulos y cifras grandes (h1 32–46 px, h2 22 px, cifras 32–44 px). Interlineado 1,05–1,1 y −0,02 em.
- **Inter** para el texto (16 px, nunca menos de 13 px).
- Las dos van dentro de la app (`estatico/fuentes`, licencia OFL): funciona sin internet.
- Todos los títulos con el mismo estilo. Etiquetas en minúscula normal, nada de MAYÚSCULAS espaciadas.

## Composición
- Arriba, una **banda verde a todo lo ancho** con migas, título (que dice el resultado, no solo el nombre), cifras clave y pestañas.
- Debajo, contenido blanco en 1120 px como máximo.
- Listas y tablas con una **raya gruesa arriba** y rayas finas entre filas, como un tablero de horarios. Sin cajas dentro de cajas.
- Botón principal: lima sobre verde en la banda; verde sobre blanco fuera de ella.

## Gráficos
- Antes y después: punto coral (hoy) y punto lima o verde (con reglas) unidos por un tramo; cifras «58 → 0» al lado.
- Comparaciones: barras horizontales, el Cliente Torpe en verde y el azar en gris; el valor en su propia columna.
- Siempre hay una tabla con todos los números debajo del gráfico.

## Móvil, tableta y accesibilidad
- Probar en 390 px, 720 px y 1280 px, en claro y oscuro.
- En el móvil el menú usa nombres cortos, las cifras van de dos en dos y las tablas esconden las columnas secundarias (`.solo-pc`).
- Enlace «Ir al contenido» visible con el foco, foco coral en botones y enlaces, zonas de toque de 40–44 px.
- Lo único que se mueve es el punto del paso en curso, y se para con «reducir movimiento».

## Qué NO hacer
- Tres tarjetas iguales con icono, emojis como iconos, aspecto de plantilla.
- Colores de estado (coral, verde) para cosas que no son estado.
- Textos técnicos en la parte visible: lo técnico va en «Detalle técnico».
