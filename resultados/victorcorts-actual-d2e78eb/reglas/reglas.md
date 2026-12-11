# Reglas propuestas para el panel · Víctor Corts

- Reglas nuevas para `.pages.yml`: **44** (0 sacadas del código de la web, 44 de las pruebas)
- Cosas que el panel no puede impedir: **40** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `inicio.email` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `pintura.series[0].id` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `fotografia.bloques[0].id` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `fotografia.bloques[0].proyectos[0].id` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, algo se sale de la pantalla | prueba |
| `inicio.titulo_presentacion_cursiva` | formato: Ninguna palabra de más de 24 letras seguidas (`^(?![\s\S]*\S{25})[\s\S]*$`) | una palabra o enlace de más de 24 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.trayectoria[0].texto` | formato: Ninguna palabra de más de 33 letras seguidas (`^(?![\s\S]*\S{34})[\s\S]*$`) | una palabra o enlace de más de 33 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.sala_titulo_cursiva` | formato: Ninguna palabra de más de 24 letras seguidas (`^(?![\s\S]*\S{25})[\s\S]*$`) | una palabra o enlace de más de 24 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.conoceme_etiqueta` | formato: Ninguna palabra de más de 54 letras seguidas (`^(?![\s\S]*\S{55})[\s\S]*$`) | una palabra o enlace de más de 54 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.series[0].texto` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.actualidad_intro` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.instagram` | formato: Ninguna palabra de más de 48 letras seguidas (`^(?![\s\S]*\S{49})[\s\S]*$`) | una palabra o enlace de más de 48 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.email` | formato: Ninguna palabra de más de 48 letras seguidas (`^(?![\s\S]*\S{49})[\s\S]*$`) | una palabra o enlace de más de 48 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.lugar` | formato: Ninguna palabra de más de 48 letras seguidas (`^(?![\s\S]*\S{49})[\s\S]*$`) | una palabra o enlace de más de 48 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.bloques[0].texto` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.actualidad_intro` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.sueltos_texto` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.actualidad_intro` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.subtitulo_portada` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.intro` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.series[0].obras[0].titulo` | formato: Ninguna palabra de más de 55 letras seguidas (`^(?![\s\S]*\S{56})[\s\S]*$`) | una palabra o enlace de más de 55 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.series[0].obras[0].ficha` | formato: Ninguna palabra de más de 56 letras seguidas (`^(?![\s\S]*\S{57})[\s\S]*$`) | una palabra o enlace de más de 56 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.actualidad_titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.actualidad[0].lugar` | formato: Ninguna palabra de más de 38 letras seguidas (`^(?![\s\S]*\S{39})[\s\S]*$`) | una palabra o enlace de más de 38 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.actualidad[0].titulo` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.intro` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.bloques[0].proyectos[0].tipo` | formato: Ninguna palabra de más de 58 letras seguidas (`^(?![\s\S]*\S{59})[\s\S]*$`) | una palabra o enlace de más de 58 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.bloques[0].proyectos[0].datos` | formato: Ninguna palabra de más de 58 letras seguidas (`^(?![\s\S]*\S{59})[\s\S]*$`) | una palabra o enlace de más de 58 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.actualidad_titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.actualidad[0].titulo` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.cierre_boton` | formato: Ninguna palabra de más de 44 letras seguidas (`^(?![\s\S]*\S{45})[\s\S]*$`) | una palabra o enlace de más de 44 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.cierre_titulo_cursiva` | formato: Ninguna palabra de más de 20 letras seguidas (`^(?![\s\S]*\S{21})[\s\S]*$`) | una palabra o enlace de más de 20 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.intro` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.sueltos_etiqueta` | formato: Ninguna palabra de más de 49 letras seguidas (`^(?![\s\S]*\S{50})[\s\S]*$`) | una palabra o enlace de más de 49 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.sueltos_titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.pie_frase` | formato: Ninguna palabra de más de 56 letras seguidas (`^(?![\s\S]*\S{57})[\s\S]*$`) | una palabra o enlace de más de 56 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.sueltos[0].titulo` | formato: Ninguna palabra de más de 55 letras seguidas (`^(?![\s\S]*\S{56})[\s\S]*$`) | una palabra o enlace de más de 55 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.actualidad[0].lugar` | formato: Ninguna palabra de más de 38 letras seguidas (`^(?![\s\S]*\S{39})[\s\S]*$`) | una palabra o enlace de más de 38 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.series[0].titulo` | formato: Ninguna palabra de más de 29 letras seguidas (`^(?![\s\S]*\S{30})[\s\S]*$`) | una palabra o enlace de más de 29 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.sueltos[0].ficha` | formato: Ninguna palabra de más de 56 letras seguidas (`^(?![\s\S]*\S{57})[\s\S]*$`) | una palabra o enlace de más de 56 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.actualidad_titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.actualidad[0].titulo` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.series[0].titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.actualidad[0].lugar` | formato: Ninguna palabra de más de 38 letras seguidas (`^(?![\s\S]*\S{39})[\s\S]*$`) | una palabra o enlace de más de 38 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.bloques[0].titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `inicio.titulo_presentacion_cursiva` | las palabras largas se salen de la pantalla (a partir de 25 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.trayectoria[0].texto` | las palabras largas se salen de la pantalla (a partir de 34 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.sala_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 25 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.conoceme_etiqueta` | las palabras largas se salen de la pantalla (a partir de 55 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.series[0].texto` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.actualidad_intro` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.instagram` | las palabras largas se salen de la pantalla (a partir de 49 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.email` | las palabras largas se salen de la pantalla (a partir de 49 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.lugar` | las palabras largas se salen de la pantalla (a partir de 49 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.bloques[0].texto` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.actualidad_intro` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.sueltos_texto` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.actualidad_intro` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.subtitulo_portada` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.intro` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.series[0].obras[0].titulo` | las palabras largas se salen de la pantalla (a partir de 56 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.series[0].obras[0].ficha` | las palabras largas se salen de la pantalla (a partir de 57 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.actualidad_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.actualidad[0].lugar` | las palabras largas se salen de la pantalla (a partir de 39 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.actualidad[0].titulo` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.intro` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.bloques[0].proyectos[0].tipo` | las palabras largas se salen de la pantalla (a partir de 59 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.bloques[0].proyectos[0].datos` | las palabras largas se salen de la pantalla (a partir de 59 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.actualidad_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.actualidad[0].titulo` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.cierre_boton` | las palabras largas se salen de la pantalla (a partir de 45 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.cierre_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 21 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.intro` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.sueltos_etiqueta` | las palabras largas se salen de la pantalla (a partir de 50 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.sueltos_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.pie_frase` | las palabras largas se salen de la pantalla (a partir de 57 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.sueltos[0].titulo` | las palabras largas se salen de la pantalla (a partir de 56 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.actualidad[0].lugar` | las palabras largas se salen de la pantalla (a partir de 39 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.series[0].titulo` | las palabras largas se salen de la pantalla (a partir de 30 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.sueltos[0].ficha` | las palabras largas se salen de la pantalla (a partir de 57 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.actualidad_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.actualidad[0].titulo` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.series[0].titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.actualidad[0].lugar` | las palabras largas se salen de la pantalla (a partir de 39 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.bloques[0].titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
