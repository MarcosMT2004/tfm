# Reglas propuestas para el panel · Photography portfolio (mason2048, MIT)

- Reglas nuevas para `.pages.yml`: **7** (0 sacadas del código de la web, 7 de las pruebas)
- Cosas que el panel no puede impedir: **17** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `coast-and-night.title` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, algo se sale de la pantalla | prueba |
| `coast-and-night.cover` | foto de 5MB como mucho | con una foto de 27 MB, la web se niega a publicar | prueba |
| `coast-and-night.photos[0].image` | foto de 5MB como mucho | con una foto de 27 MB, la web se niega a publicar | prueba |
| `site.contactHeading` | formato: Ninguna palabra de más de 22 letras seguidas (`^(?![\s\S]*\S{23})[\s\S]*$`) | una palabra o enlace de más de 22 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.aboutHeading` | formato: Ninguna palabra de más de 20 letras seguidas (`^(?![\s\S]*\S{21})[\s\S]*$`) | una palabra o enlace de más de 20 letras seguidas se sale de la pantalla en el móvil | prueba |
| `coast-and-night.title` | formato: Ninguna palabra de más de 13 letras seguidas (`^(?![\s\S]*\S{14})[\s\S]*$`) | una palabra o enlace de más de 13 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.name` | formato: Ninguna palabra de más de 27 letras seguidas (`^(?![\s\S]*\S{28})[\s\S]*$`) | una palabra o enlace de más de 27 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `coast-and-night.slug` | si el valor se guarda como número y no como texto, la web se niega a publicar | el generador debe pasarlo a texto (en el panel no se puede impedir) |
| `coast-and-night.cover` | si se borra una foto que aún se usa, la web se niega a publicar | Guardián: comprobar antes de publicar que todas las fotos existen |
| `coast-and-night.cover` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `coast-and-night.coverAlt` | si el valor se guarda como número y no como texto, la publicación se cae | el generador debe pasarlo a texto (en el panel no se puede impedir) |
| `coast-and-night.photos[0].image` | si se borra una foto que aún se usa, la web se niega a publicar | Guardián: comprobar antes de publicar que todas las fotos existen |
| `coast-and-night.photos[0].image` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `coast-and-night.photos[0].alt` | si el valor se guarda como número y no como texto, la publicación se cae | el generador debe pasarlo a texto (en el panel no se puede impedir) |
| `site.heroImage` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `site.heroImage` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `site.heroAlt` | si el valor se guarda como número y no como texto, la publicación se cae | el generador debe pasarlo a texto (en el panel no se puede impedir) |
| `site.aboutImage` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `site.aboutImage` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `site.aboutImageAlt` | si el valor se guarda como número y no como texto, la publicación se cae | el generador debe pasarlo a texto (en el panel no se puede impedir) |
| `site.contactHeading` | las palabras largas se salen de la pantalla (a partir de 23 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.aboutHeading` | las palabras largas se salen de la pantalla (a partir de 21 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `coast-and-night.title` | las palabras largas se salen de la pantalla (a partir de 14 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.name` | las palabras largas se salen de la pantalla (a partir de 28 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
