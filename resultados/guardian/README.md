# Pruebas del Guardián

Fecha: 2026-12-11 00:31 (UTC)

| Caso | Qué hace el cliente | Debería | Dice | ¿Bien? | Tiempo |
|---|---|---|---|---|---|
| [ajat-titulo](ajat-titulo.md) | cambia el título de «Les environs» | publica | publica | ✅ | 44 s |
| [ajat-foto-borrada](ajat-foto-borrada.md) | borra de la biblioteca una foto que se usa de portada | bloquea | bloquea | ✅ | 39 s |
| [ajat-decimal](ajat-decimal.md) | pone 5,5 en el orden de una gestión | bloquea | bloquea | ✅ | 40 s |
| [ajat-no-es-foto](ajat-no-es-foto.md) | sube un archivo que no es una foto como portada | bloquea | bloquea | ✅ | 47 s |
| [victor-correo-codigo](victor-correo-codigo.md) | pega en el correo un texto con código | bloquea | bloquea | ✅ | 25 s |
| [victor-palabra-larga](victor-palabra-larga.md) | pone una palabra muy larga en un título en cursiva | avisa | avisa | ✅ | 17 s |
| [victor-telefono](victor-telefono.md) | cambia el teléfono | publica | publica | ✅ | 21 s |
| [portfolio-cortada](portfolio-cortada.md) | sube una portada que se cortó al subirla | bloquea | bloquea | ✅ | 16 s |
