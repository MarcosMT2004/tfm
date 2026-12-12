# Pruebas del Guardián

Fecha: 2026-12-12 00:39 (UTC)

| Caso | Qué hace el cliente | Debería | Dice | ¿Bien? | Tiempo |
|---|---|---|---|---|---|
| [ajat-titulo](ajat-titulo.md) | cambia el título de «Les environs» | publica | publica | ✅ | 62 s |
| [ajat-foto-borrada](ajat-foto-borrada.md) | borra de la biblioteca una foto que se usa de portada | bloquea | bloquea | ✅ | 61 s |
| [ajat-decimal](ajat-decimal.md) | pone 5,5 en el orden de una gestión | bloquea | bloquea | ✅ | 64 s |
| [ajat-no-es-foto](ajat-no-es-foto.md) | sube un archivo que no es una foto como portada | bloquea | bloquea | ✅ | 61 s |
| [ajat-legal-pierde-kind](ajat-legal-pierde-kind.md) | cambia el título del aviso legal (Pages CMS borra el dato oculto «kind») | avisa | avisa | ✅ | 65 s |
| [victor-correo-codigo](victor-correo-codigo.md) | pega en el correo un texto con código | bloquea | bloquea | ✅ | 32 s |
| [victor-palabra-larga](victor-palabra-larga.md) | pone una palabra muy larga en un título en cursiva | avisa | avisa | ✅ | 21 s |
| [victor-telefono](victor-telefono.md) | cambia el teléfono | publica | publica | ✅ | 28 s |
| [portfolio-cortada](portfolio-cortada.md) | sube una portada que se cortó al subirla | bloquea | bloquea | ✅ | 61 s |
| [portfolio-foto-vertical](portfolio-foto-vertical.md) | sube como portada una foto vertical hecha con el móvil | avisa | avisa | ✅ | 61 s |
| [ajat-foto-vertical](ajat-foto-vertical.md) | sube como portada una foto vertical hecha con el móvil | avisa | avisa | ✅ | 57 s |
| [portfolio-orden-repetido](portfolio-orden-repetido.md) | pone a un proyecto el mismo orden que tiene otro | bloquea | bloquea | ✅ | 57 s |
| [portfolio-slug-cambiado](portfolio-slug-cambiado.md) | cambia la dirección (slug) de un proyecto ya creado | bloquea | bloquea | ✅ | 54 s |
| [portfolio-foto-gps](portfolio-foto-gps.md) | sube una portada sacada con el móvil, con la ubicación GPS y de lado | avisa | avisa | ✅ | 71 s |
| [ajat-foto-heic](ajat-foto-heic.md) | sube como portada una foto de iPhone en HEIC | bloquea | bloquea | ✅ | 58 s |
| [ajat-renombra-pagina](ajat-renombra-pagina.md) | cambia el nombre de la página «Les environs» a «alentours» | avisa | avisa | ✅ | 64 s |
| [federacion-noticia-dni](federacion-noticia-dni.md) | escribe en una noticia el DNI y el móvil de la ganadora de un sorteo | avisa | avisa | ✅ | 61 s |
| [federacion-borra-asociacion](federacion-borra-asociacion.md) | borra una asociación que todavía tiene productos | bloquea | bloquea | ✅ | 53 s |
| [ajat-noticia-futura](ajat-noticia-futura.md) | pone a una noticia ya publicada una fecha del mes que viene | avisa | avisa | ✅ | 57 s |
| [ajat-noticia-borrador](ajat-noticia-borrador.md) | marca como borrador una noticia publicada y le cambia el título | avisa | avisa | ✅ | 60 s |
| [ajat-noticia-nueva-sin-desmarcar](ajat-noticia-nueva-sin-desmarcar.md) | crea una noticia y no quita la casilla «borrador», que viene marcada | avisa | avisa | ✅ | 59 s |
| [ajat-noticia-titulo](ajat-noticia-titulo.md) | cambia el título de una noticia publicada (control: sí se ve) | publica | publica | ✅ | 59 s |
| [federacion-noticia-youtube](federacion-noticia-youtube.md) | pega en una noticia el vídeo de YouTube tal como lo da el botón «Insertar» | avisa | avisa | ✅ | 55 s |
| [federacion-noticia-youtube-nocookie](federacion-noticia-youtube-nocookie.md) | pega el mismo vídeo en la forma sin cookies (control) | publica | publica | ✅ | 53 s |
| [victor-titulo-pegado-de-word](victor-titulo-pegado-de-word.md) | pega desde Word el título de la presentación (espacios que no dejan partir la línea) | avisa | avisa | ✅ | 21 s |
| [victor-titulo-invisible](victor-titulo-invisible.md) | deja el título de la presentación con solo caracteres invisibles | avisa | avisa | ✅ | 20 s |
| [federacion-noticia-borrada-sin-querer](federacion-noticia-borrada-sin-querer.md) | selecciona todo el texto de una noticia y escribe encima una frase | avisa | avisa | ✅ | 51 s |
| [federacion-nuevo-producto](federacion-nuevo-producto.md) | añade un producto nuevo bien rellenado | publica | publica | ✅ | 58 s |
| [tierra-precio](tierra-precio.md) | cambia el precio de la camiseta en mano | publica | publica | ✅ | 15 s |
| [tierra-correo-largo](tierra-correo-largo.md) | pone un correo largo en el precio con envío | avisa | avisa | ✅ | 13 s |
| [tierra-foto-pesada](tierra-foto-pesada.md) | sube a una novedad una foto de 27 MB (el original de la cámara) | bloquea | bloquea | ✅ | 13 s |
| [tierra-foto-que-no-esta](tierra-foto-que-no-esta.md) | pone en una novedad una foto que no está en la web | bloquea | bloquea | ✅ | 13 s |
