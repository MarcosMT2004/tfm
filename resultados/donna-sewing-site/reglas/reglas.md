# Reglas propuestas para el panel · donna-sewing-site

- Reglas nuevas para `.pages.yml`: **13** (0 del esquema de la web, 0 de su comprobador propio, 13 de las pruebas)
- Cosas que el panel no puede impedir: **22** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `about.title` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, algo se sale de la pantalla | prueba |
| `site.siteName` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, algo se sale de la pantalla | prueba |
| `site.heroTitle` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, algo se sale de la pantalla | prueba |
| `site.socialLinks` | al menos 1 elemento | si la lista se queda vacía, la publicación se cae | prueba |
| `about.body` | formato: Ninguna palabra de más de 48 letras seguidas (`^(?![\s\S]*\S{49})[\s\S]*$`) | una palabra o enlace de más de 48 letras seguidas se sale de la pantalla en el móvil | prueba |
| `about.eyebrow` | formato: Ninguna palabra de más de 37 letras seguidas (`^(?![\s\S]*\S{38})[\s\S]*$`) | una palabra o enlace de más de 37 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.heroEyebrow` | formato: Ninguna palabra de más de 37 letras seguidas (`^(?![\s\S]*\S{38})[\s\S]*$`) | una palabra o enlace de más de 37 letras seguidas se sale de la pantalla en el móvil | prueba |
| `about.title` | formato: Ninguna palabra de más de 17 letras seguidas (`^(?![\s\S]*\S{18})[\s\S]*$`) | una palabra o enlace de más de 17 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.heroText` | formato: Ninguna palabra de más de 40 letras seguidas (`^(?![\s\S]*\S{41})[\s\S]*$`) | una palabra o enlace de más de 40 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.heroTitle` | formato: Ninguna palabra de más de 17 letras seguidas (`^(?![\s\S]*\S{18})[\s\S]*$`) | una palabra o enlace de más de 17 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.siteDescription` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.siteName` | formato: Ninguna palabra de más de 26 letras seguidas (`^(?![\s\S]*\S{27})[\s\S]*$`) | una palabra o enlace de más de 26 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.siteName` | máximo 38 letras | con más de 38 letras, algo se sale de la pantalla | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `sample-project.cover` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `sample-project.cover` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `sample-post.cover` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `sample-post.cover` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `about.title` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `about.eyebrow` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `about.portrait` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `about.portrait` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `about.body` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `site.siteName` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `site.siteDescription` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `site.heroEyebrow` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `site.heroTitle` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `site.heroText` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `about.body` | las palabras largas se salen de la pantalla (a partir de 49 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `about.eyebrow` | las palabras largas se salen de la pantalla (a partir de 38 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.heroEyebrow` | las palabras largas se salen de la pantalla (a partir de 38 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `about.title` | las palabras largas se salen de la pantalla (a partir de 18 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.heroText` | las palabras largas se salen de la pantalla (a partir de 41 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.heroTitle` | las palabras largas se salen de la pantalla (a partir de 18 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.siteDescription` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.siteName` | las palabras largas se salen de la pantalla (a partir de 27 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
