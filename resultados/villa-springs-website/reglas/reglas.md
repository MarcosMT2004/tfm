# Reglas propuestas para el panel · villa-springs-website

- Reglas nuevas para `.pages.yml`: **8** (0 del esquema de la web, 0 de su comprobador propio, 8 de las pruebas)
- Cosas que el panel no puede impedir: **20** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `home.image` | foto de 10MB como mucho | con una foto de 27 MB, foto-recortada: index.html en ordenador (/img/torpe-pesada.png) | prueba |
| `home.blurb` | obligatorio | si se vacía el bloque entero, la publicación se cae | prueba |
| `home.subtitle` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |
| `documents.document_entries[0].heading` | formato: Ninguna palabra de más de 34 letras seguidas (`^(?![\s\S]*\S{35})[\s\S]*$`) | una palabra o enlace de más de 34 letras seguidas se sale de la pantalla en el móvil | prueba |
| `home.blurb.text` | formato: Ninguna palabra de más de 44 letras seguidas (`^(?![\s\S]*\S{45})[\s\S]*$`) | una palabra o enlace de más de 44 letras seguidas se sale de la pantalla en el móvil | prueba |
| `home.blurb.heading` | formato: Ninguna palabra de más de 34 letras seguidas (`^(?![\s\S]*\S{35})[\s\S]*$`) | una palabra o enlace de más de 34 letras seguidas se sale de la pantalla en el móvil | prueba |
| `upcoming-schedule.description` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |
| `upcoming-schedule.title` | formato: Ninguna palabra de más de 25 letras seguidas (`^(?![\s\S]*\S{26})[\s\S]*$`) | una palabra o enlace de más de 25 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `upcoming-schedule.title` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `upcoming-schedule.description` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `upcoming-schedule.image` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `documents.document_entries[0].heading` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `documents.document_entries[0].link` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `home.subtitle` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `home.image` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `home.image` | si se sube una foto que se subió a medias (le falta el final), foto-recortada: index.html en ordenador (/img/torpe-cortada.png) | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `home.image` | si se sube una foto de 14.000 × 14.000 píxeles, foto-recortada: index.html en ordenador (/img/torpe-gigante.png) | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `home.image` | si se sube un PNG con fondo transparente, foto-recortada: index.html en ordenador (/img/torpe-transparente.png) | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `home.image` | si se sube una foto muy estrecha y alta (60 × 3000), foto-recortada: index.html en movil (/img/torpe-alargada.png) | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `home.image` | si se sube una foto vertical de móvil (900 × 1600) donde la web espera una apaisada, foto-recortada: index.html en movil (/img/torpe-vertical.png) | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `home.blurb.heading` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `home.blurb.text` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `home.subtitle` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `documents.document_entries[0].heading` | las palabras largas se salen de la pantalla (a partir de 35 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `home.blurb.text` | las palabras largas se salen de la pantalla (a partir de 45 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `home.blurb.heading` | las palabras largas se salen de la pantalla (a partir de 35 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `upcoming-schedule.description` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `upcoming-schedule.title` | las palabras largas se salen de la pantalla (a partir de 26 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
