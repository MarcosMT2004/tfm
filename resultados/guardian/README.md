# Pruebas del Guardián

Fecha: 2026-12-11 19:31 (UTC)

| Caso | Qué hace el cliente | Debería | Dice | ¿Bien? | Tiempo |
|---|---|---|---|---|---|
| [ajat-titulo](ajat-titulo.md) | cambia el título de «Les environs» | publica | publica | ✅ | 45 s |
| [ajat-foto-borrada](ajat-foto-borrada.md) | borra de la biblioteca una foto que se usa de portada | bloquea | bloquea | ✅ | 45 s |
| [ajat-decimal](ajat-decimal.md) | pone 5,5 en el orden de una gestión | bloquea | bloquea | ✅ | 52 s |
| [ajat-no-es-foto](ajat-no-es-foto.md) | sube un archivo que no es una foto como portada | bloquea | bloquea | ✅ | 58 s |
| [ajat-legal-pierde-kind](ajat-legal-pierde-kind.md) | cambia el título del aviso legal (Pages CMS borra el dato oculto «kind») | avisa | avisa | ✅ | 58 s |
| [victor-correo-codigo](victor-correo-codigo.md) | pega en el correo un texto con código | bloquea | bloquea | ✅ | 36 s |
| [victor-palabra-larga](victor-palabra-larga.md) | pone una palabra muy larga en un título en cursiva | avisa | avisa | ✅ | 22 s |
| [victor-telefono](victor-telefono.md) | cambia el teléfono | publica | publica | ✅ | 30 s |
| [portfolio-cortada](portfolio-cortada.md) | sube una portada que se cortó al subirla | bloquea | bloquea | ✅ | 87 s |
| [portfolio-orden-repetido](portfolio-orden-repetido.md) | pone a un proyecto el mismo orden que tiene otro | bloquea | bloquea | ✅ | 78 s |
| [portfolio-slug-cambiado](portfolio-slug-cambiado.md) | cambia la dirección (slug) de un proyecto ya creado | bloquea | bloquea | ✅ | 80 s |
| [portfolio-foto-gps](portfolio-foto-gps.md) | sube una portada sacada con el móvil, con la ubicación GPS y de lado | avisa | avisa | ✅ | 95 s |
| [ajat-foto-heic](ajat-foto-heic.md) | sube como portada una foto de iPhone en HEIC | bloquea | bloquea | ✅ | 39 s |
| [ajat-renombra-pagina](ajat-renombra-pagina.md) | cambia el nombre de la página «Les environs» a «alentours» | avisa | avisa | ✅ | 49 s |
| [federacion-noticia-dni](federacion-noticia-dni.md) | escribe en una noticia el DNI y el móvil de la ganadora de un sorteo | avisa | avisa | ✅ | 68 s |
| [federacion-borra-asociacion](federacion-borra-asociacion.md) | borra una asociación que todavía tiene productos | bloquea | bloquea | ✅ | 65 s |
| [federacion-nuevo-producto](federacion-nuevo-producto.md) | añade un producto nuevo bien rellenado | publica | publica | ✅ | 68 s |
| [tierra-precio](tierra-precio.md) | cambia el precio de la camiseta en mano | publica | publica | ✅ | 18 s |
| [tierra-correo-largo](tierra-correo-largo.md) | pone un correo largo en el precio con envío | avisa | avisa | ✅ | 15 s |
| [tierra-foto-pesada](tierra-foto-pesada.md) | sube a una novedad una foto de 27 MB (el original de la cámara) | bloquea | bloquea | ✅ | 15 s |
| [tierra-foto-que-no-esta](tierra-foto-que-no-esta.md) | pone en una novedad una foto que no está en la web | bloquea | bloquea | ✅ | 15 s |
