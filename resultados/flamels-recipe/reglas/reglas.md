# Reglas propuestas para el panel · flamels-recipe

- Reglas nuevas para `.pages.yml`: **12** (0 del esquema de la web, 0 de su comprobador propio, 11 de las pruebas)
- Cosas que el panel no puede impedir: **14** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `(todo el panel)` | conservar al guardar lo que el panel no muestra (`settings.content.merge`) | al guardar, Pages CMS borra lo que el panel no describe: Documentation › layout, Documentation › type, Documentation › tags, Home page › subtitle | datos de la web |
| `about.body` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `index.njk.layout` | solo lectura | con casi cualquier texto distinto, la publicación se cae: solo admite valores concretos | prueba |
| `index.njk.promotion.text` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `index.njk.faq.entries[0].answer` | obligatorio | si se deja vacío, la publicación se cae | prueba |
| `index.njk.faq.entries[0].answer` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `index.njk.body` | formato: No uses los signos < ni > (`^[^<>]*$`) | si se pega código, se ejecuta código en la página | prueba |
| `index.njk.faq.entries[0].question` | formato: Ninguna palabra de más de 55 letras seguidas (`^(?![\s\S]*\S{56})[\s\S]*$`) | una palabra o enlace de más de 55 letras seguidas se sale de la pantalla en el móvil | prueba |
| `index.njk.faq.entries[0].answer` | formato: Ninguna palabra de más de 48 letras seguidas (`^(?![\s\S]*\S{49})[\s\S]*$`) | una palabra o enlace de más de 48 letras seguidas se sale de la pantalla en el móvil | prueba |
| `index.njk.faq.title` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `about.body` | formato: Ninguna palabra de más de 55 letras seguidas (`^(?![\s\S]*\S{56})[\s\S]*$`) | una palabra o enlace de más de 55 letras seguidas se sale de la pantalla en el móvil | prueba |
| `about.title` | formato: Ninguna palabra de más de 25 letras seguidas (`^(?![\s\S]*\S{26})[\s\S]*$`) | una palabra o enlace de más de 25 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `Documentation › layout` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Documentation › type` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Documentation › tags` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Home page › subtitle` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `about.title` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `about.body` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `index.njk.faq.title` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `index.njk.faq.entries[0].question` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `index.njk.faq.entries[0].answer` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `index.njk.faq.entries[0].question` | las palabras largas se salen de la pantalla (a partir de 56 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `index.njk.faq.entries[0].answer` | las palabras largas se salen de la pantalla (a partir de 49 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `index.njk.faq.title` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `about.body` | las palabras largas se salen de la pantalla (a partir de 56 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `about.title` | las palabras largas se salen de la pantalla (a partir de 26 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
