# Reglas propuestas para el panel · Víctor Corts

- Reglas nuevas para `.pages.yml`: **18** (0 sacadas del código de la web, 18 de las pruebas)
- Cosas que el panel no puede impedir: **14** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `inicio.email` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `pintura.series[0].id` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `fotografia.bloques[0].id` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `fotografia.bloques[0].proyectos[0].id` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, algo se sale de la pantalla | prueba |
| `inicio.titulo_presentacion_cursiva` | formato: Ninguna palabra de más de 24 letras seguidas (`^(?![\s\S]*\S{25})[\s\S]*$`) | una palabra o enlace de más de 24 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.sala_titulo_cursiva` | formato: Ninguna palabra de más de 24 letras seguidas (`^(?![\s\S]*\S{25})[\s\S]*$`) | una palabra o enlace de más de 24 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.trayectoria[0].texto` | formato: Ninguna palabra de más de 33 letras seguidas (`^(?![\s\S]*\S{34})[\s\S]*$`) | una palabra o enlace de más de 33 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.actualidad_titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.actualidad[0].titulo` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.actualidad_titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.sueltos_titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.actualidad[0].titulo` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.actualidad_titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `carteleria.actualidad[0].titulo` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `inicio.cierre_titulo_cursiva` | formato: Ninguna palabra de más de 20 letras seguidas (`^(?![\s\S]*\S{21})[\s\S]*$`) | una palabra o enlace de más de 20 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.series[0].titulo` | formato: Ninguna palabra de más de 29 letras seguidas (`^(?![\s\S]*\S{30})[\s\S]*$`) | una palabra o enlace de más de 29 letras seguidas se sale de la pantalla en el móvil | prueba |
| `pintura.series[0].titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |
| `fotografia.bloques[0].titulo_cursiva` | formato: Ninguna palabra de más de 19 letras seguidas (`^(?![\s\S]*\S{20})[\s\S]*$`) | una palabra o enlace de más de 19 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `inicio.titulo_presentacion_cursiva` | las palabras largas se salen de la pantalla (a partir de 25 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.sala_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 25 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.trayectoria[0].texto` | las palabras largas se salen de la pantalla (a partir de 34 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.actualidad_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.actualidad[0].titulo` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.actualidad_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.sueltos_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.actualidad[0].titulo` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.actualidad_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `carteleria.actualidad[0].titulo` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `inicio.cierre_titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 21 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.series[0].titulo` | las palabras largas se salen de la pantalla (a partir de 30 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `pintura.series[0].titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `fotografia.bloques[0].titulo_cursiva` | las palabras largas se salen de la pantalla (a partir de 20 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
