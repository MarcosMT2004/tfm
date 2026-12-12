# Reglas propuestas para el panel · webpage

- Reglas nuevas para `.pages.yml`: **3** (0 del esquema de la web, 0 de su comprobador propio, 2 de las pruebas)
- Cosas que el panel no puede impedir: **15** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `(todo el panel)` | conservar al guardar lo que el panel no muestra (`settings.content.merge`) | al guardar, Pages CMS borra lo que el panel no describe: Posts › body, Projects › body, Socials › [].id, Socials › [].label, Socials › [].href | datos de la web |
| `first-post.title` | formato: Ninguna palabra de más de 20 letras seguidas (`^(?![\s\S]*\S{21})[\s\S]*$`) | una palabra o enlace de más de 20 letras seguidas se sale de la pantalla en el móvil | prueba |
| `first-post.description` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `Posts › body` | está en 2 archivos y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Projects › body` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Socials › [].id` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Socials › [].label` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Socials › [].href` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `first-post.title` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `first-post.description` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `first-post.heroImage` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `first-post.heroImage` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `first-post.heroImage` | si se sube una foto muy estrecha y alta (60 × 3000), foto-recortada: blog/index.html en movil (/_astro/torpe-alargada.CulxXEbo_96YEy.webp) | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `first-post.heroImage` | si se sube una foto vertical de móvil (900 × 1600) donde la web espera una apaisada, foto-recortada: blog/index.html en movil (/_astro/torpe-vertical.DleUIbBK_Z2u6j8b.webp) | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `first-project.heroImage` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `first-project.heroImage` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `first-post.title` | las palabras largas se salen de la pantalla (a partir de 21 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `first-post.description` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
