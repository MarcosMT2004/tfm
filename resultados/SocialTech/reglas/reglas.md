# Reglas propuestas para el panel · SocialTech

- Reglas nuevas para `.pages.yml`: **6** (1 del esquema de la web, 0 de su comprobador propio, 5 de las pruebas)
- Cosas que el panel no puede impedir: **16** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `como-descartar.ordem` | número mínimo -9007199254740991 | la web no admite menos de -9007199254740991 | esquema de la web |
| `como-descartar.imagem` | foto de 10MB como mucho | con una foto de 27 MB, la web se niega a publicar | prueba |
| `links[0].endereco` | solo lectura | con casi cualquier texto distinto, la web se niega a publicar: solo admite valores concretos | prueba |
| `ciclo[0].descricaoImagem` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `ponto-coleta.descricaoImagem` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `links[0].nome` | formato: Ninguna palabra de más de 48 letras seguidas (`^(?![\s\S]*\S{49})[\s\S]*$`) | una palabra o enlace de más de 48 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `como-descartar.ordem` | la web solo admite números enteros y el panel deja poner decimales | que el generador redondee, o avisar en la descripción del campo; Pages CMS no tiene opción para exigir enteros |
| `como-descartar.ordem` | con un número con decimales, la web se niega a publicar | el generador debe redondearlo, o explicarlo en la descripción del campo |
| `como-descartar.imagem` | si se borra una foto que aún se usa, la web se niega a publicar | Guardián: comprobar antes de publicar que todas las fotos existen |
| `como-descartar.imagem` | si se sube un archivo de texto con nombre de foto, la web se niega a publicar | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `como-descartar.imagem` | si se sube una foto que se subió a medias (le falta el final), la web se niega a publicar | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `como-descartar.imagem` | si se sube una foto de 14.000 × 14.000 píxeles, la web se niega a publicar | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `como-descartar.imagem` | si se sube un PNG con fondo transparente, la web se niega a publicar | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `como-descartar.imagem` | si se sube una foto muy estrecha y alta (60 × 3000), la web se niega a publicar | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `como-descartar.imagem` | si se sube una foto vertical de móvil (900 × 1600) donde la web espera una apaisada, la web se niega a publicar | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `links[0].nome` | pega desde Word una frase con espacios que no dejan partir la línea: algo se sale de la pantalla | revisar a mano |
| `ciclo[0].imagem` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `ciclo[0].imagem` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `ponto-coleta.imagem` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `ponto-coleta.imagem` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `quiz[0].correta` | con un número con decimales, la web se niega a publicar | el generador debe redondearlo, o explicarlo en la descripción del campo |
| `links[0].nome` | las palabras largas se salen de la pantalla (a partir de 49 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
