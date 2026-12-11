# Reglas propuestas para el panel · Photography portfolio (mason2048, MIT)

- Reglas nuevas para `.pages.yml`: **15** (0 del esquema de la web, 2 de su comprobador propio, 13 de las pruebas)
- Cosas que el panel no puede impedir: **28** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `coast-and-night.cover` | foto de 5MB como mucho | con una foto de más de 5MB, la web se niega a publicar: el comprobador de la web lo exige (scripts/validate-content.mjs, línea 9) | comprobador de la web |
| `coast-and-night.photos[0].image` | foto de 5MB como mucho | con una foto de más de 5MB, la web se niega a publicar: el comprobador de la web lo exige (scripts/validate-content.mjs, línea 9) | comprobador de la web |
| `coast-and-night.title` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, algo se sale de la pantalla | prueba |
| `site.aboutHeading` | formato: Ninguna palabra de más de 20 letras seguidas (`^(?![\s\S]*\S{21})[\s\S]*$`) | una palabra o enlace de más de 20 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.aboutText` | formato: Ninguna palabra de más de 49 letras seguidas (`^(?![\s\S]*\S{50})[\s\S]*$`) | una palabra o enlace de más de 49 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.aboutTextSecondary` | formato: Ninguna palabra de más de 49 letras seguidas (`^(?![\s\S]*\S{50})[\s\S]*$`) | una palabra o enlace de más de 49 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.contactHeading` | formato: Ninguna palabra de más de 22 letras seguidas (`^(?![\s\S]*\S{23})[\s\S]*$`) | una palabra o enlace de más de 22 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.contactText` | formato: Ninguna palabra de más de 52 letras seguidas (`^(?![\s\S]*\S{53})[\s\S]*$`) | una palabra o enlace de más de 52 letras seguidas se sale de la pantalla en el móvil | prueba |
| `coast-and-night.category` | formato: Ninguna palabra de más de 37 letras seguidas (`^(?![\s\S]*\S{38})[\s\S]*$`) | una palabra o enlace de más de 37 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.contactLabel` | formato: Ninguna palabra de más de 37 letras seguidas (`^(?![\s\S]*\S{38})[\s\S]*$`) | una palabra o enlace de más de 37 letras seguidas se sale de la pantalla en el móvil | prueba |
| `coast-and-night.location` | formato: Ninguna palabra de más de 47 letras seguidas (`^(?![\s\S]*\S{48})[\s\S]*$`) | una palabra o enlace de más de 47 letras seguidas se sale de la pantalla en el móvil | prueba |
| `coast-and-night.period` | formato: Ninguna palabra de más de 37 letras seguidas (`^(?![\s\S]*\S{38})[\s\S]*$`) | una palabra o enlace de más de 37 letras seguidas se sale de la pantalla en el móvil | prueba |
| `coast-and-night.summary` | formato: Ninguna palabra de más de 49 letras seguidas (`^(?![\s\S]*\S{50})[\s\S]*$`) | una palabra o enlace de más de 49 letras seguidas se sale de la pantalla en el móvil | prueba |
| `coast-and-night.title` | formato: Ninguna palabra de más de 13 letras seguidas (`^(?![\s\S]*\S{14})[\s\S]*$`) | una palabra o enlace de más de 13 letras seguidas se sale de la pantalla en el móvil | prueba |
| `site.name` | formato: Ninguna palabra de más de 27 letras seguidas (`^(?![\s\S]*\S{28})[\s\S]*$`) | una palabra o enlace de más de 27 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `coast-and-night.slug` | no se puede repetir el mismo valor en dos entradas: la web se niega a publicar (scripts/validate-content.mjs, línea 49) | Guardián: comprobar antes de publicar que no se repite (el panel no compara una entrada con otra) |
| `coast-and-night.order` | no se puede repetir el mismo valor en dos entradas: la web se niega a publicar (scripts/validate-content.mjs, línea 50) | Guardián: comprobar antes de publicar que no se repite (el panel no compara una entrada con otra) |
| `coast-and-night.slug` | tiene que coincidir con el nombre del archivo: si se cambia después de crear la entrada, la web se niega a publicar (scripts/validate-content.mjs, línea 48) | avisarlo en la descripción del campo; el Guardián lo frena antes de publicar |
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
| `site.aboutHeading` | las palabras largas se salen de la pantalla (a partir de 21 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.aboutText` | las palabras largas se salen de la pantalla (a partir de 50 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.aboutTextSecondary` | las palabras largas se salen de la pantalla (a partir de 50 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.contactHeading` | las palabras largas se salen de la pantalla (a partir de 23 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.contactText` | las palabras largas se salen de la pantalla (a partir de 53 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `coast-and-night.category` | las palabras largas se salen de la pantalla (a partir de 38 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.contactLabel` | las palabras largas se salen de la pantalla (a partir de 38 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `coast-and-night.location` | las palabras largas se salen de la pantalla (a partir de 48 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `coast-and-night.period` | las palabras largas se salen de la pantalla (a partir de 38 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `coast-and-night.summary` | las palabras largas se salen de la pantalla (a partir de 50 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `coast-and-night.title` | las palabras largas se salen de la pantalla (a partir de 14 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `site.name` | las palabras largas se salen de la pantalla (a partir de 28 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
