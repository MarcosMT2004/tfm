# Pruebas del Guardián

Fecha: 2026-12-11 03:14 (UTC); los dos casos de orden repetido y slug cambiado, 2026-12-11 14:30 (UTC); los 5 de Ajat repetidos y el del dato oculto, 2026-12-11 15:45 (UTC)

| Caso | Qué hace el cliente | Debería | Dice | ¿Bien? | Tiempo |
|---|---|---|---|---|---|
| [ajat-titulo](ajat-titulo.md) | cambia el título de «Les environs» | publica | publica | ✅ | 51 s |
| [ajat-foto-borrada](ajat-foto-borrada.md) | borra de la biblioteca una foto que se usa de portada | bloquea | bloquea | ✅ | 38 s |
| [ajat-decimal](ajat-decimal.md) | pone 5,5 en el orden de una gestión | bloquea | bloquea | ✅ | 39 s |
| [ajat-no-es-foto](ajat-no-es-foto.md) | sube un archivo que no es una foto como portada | bloquea | bloquea | ✅ | 42 s |
| [ajat-legal-pierde-kind](ajat-legal-pierde-kind.md) | cambia el título del aviso legal (Pages CMS borra el dato oculto «kind») | avisa | avisa | ✅ | 67 s |
| [victor-correo-codigo](victor-correo-codigo.md) | pega en el correo un texto con código | bloquea | bloquea | ✅ | 23 s |
| [victor-palabra-larga](victor-palabra-larga.md) | pone una palabra muy larga en un título en cursiva | avisa | avisa | ✅ | 15 s |
| [victor-telefono](victor-telefono.md) | cambia el teléfono | publica | publica | ✅ | 19 s |
| [portfolio-cortada](portfolio-cortada.md) | sube una portada que se cortó al subirla | bloquea | bloquea | ✅ | 15 s |
| [portfolio-orden-repetido](portfolio-orden-repetido.md) | pone a un proyecto el mismo orden que tiene otro | bloquea | bloquea | ✅ | 67 s |
| [portfolio-slug-cambiado](portfolio-slug-cambiado.md) | cambia la dirección (slug) de un proyecto ya creado | bloquea | bloquea | ✅ | 66 s |
| [federacion-borra-asociacion](federacion-borra-asociacion.md) | borra una asociación que todavía tiene productos | bloquea | bloquea | ✅ | 46 s |
| [federacion-nuevo-producto](federacion-nuevo-producto.md) | añade un producto nuevo bien rellenado | publica | publica | ✅ | 47 s |
