# Cliente Torpe · Tierra Llana · tierra-llana

- Fecha: 2026-12-11 19:24 (UTC)
- Campos del panel probados: 51
- Cambios raros probados: 361 (263 realistas con Pages CMS)
- Cambios que rompen algo: **16** (16 realistas)
- Cambios que paran la publicación entera: **0**
- Fallos distintos (firmas): **8** → despliegue: 1, recurso-roto: 2, se-sale: 5
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **4**
- Tiempo: 10.4 min
- De ellos, con cambios que el panel deja guardar (realistas): **4**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| image · sube-pesada → despliegue | 7 | `noticias.foto · sube-pesada` | despliegue: archivo de más de 25 MB |
| image · foto-borrada → recurso-roto | 4 | `revista.portada · foto-borrada` | recurso-roto: index.html enlaza un archivo que no existe |
| string · correo-largo → se-sale | 4 | `camisetas.en_mano · correo-largo` | se-sale: index.html en movil (a) |
| string · palabra-sin-espacios → se-sale | 1 | `camisetas.modelos[0].nombre · palabra-sin-espacios` | se-sale: index.html en movil (p.gris) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| image · sube-pesada → despliegue | 7 |
| image · foto-borrada → recurso-roto | 4 |
| string · correo-largo → se-sale | 4 |
| string · palabra-sin-espacios → se-sale | 1 |

## Avisos que ya estaban sin tocar nada (no se cuentan)

- se-sale: index.html en movil (img.deco) (87px fuera de la pantalla · index.html · «foto img/cruz.png»)
- se-sale: index.html en ordenador (img.deco) (40px fuera de la pantalla · index.html · «foto img/cruz.png»)

## Fallos distintos

### despliegue: archivo de más de 25 MB

- Lo provocan 7 cambios, en 7 campos. Tipos de cambio: sube-pesada.
- Ejemplo: `noticias.foto · sube-pesada` (sube una foto de unos 27 MB (como un original de cámara)). Detalle: img/subidas/torpe-pesada.png (25.8 MB)
- Campos: `noticias.foto`, `revista.portada`, `camisetas.modelos[0].foto`, `archivo.foto`, `mapa.foto`, `quienes.persona_1.foto`, `quienes.persona_2.foto`

### recurso-roto: index.html enlaza un archivo que no existe

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `revista.portada · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: index.html → img/subidas/foto-que-ya-no-existe.jpg
- Campos: `revista.portada`, `camisetas.modelos[0].foto`

### recurso-roto: quienes-somos.html enlaza un archivo que no existe

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `quienes.persona_1.foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: quienes-somos.html → img/subidas/foto-que-ya-no-existe.jpg
- Campos: `quienes.persona_1.foto`, `quienes.persona_2.foto`

### se-sale: index.html en movil (p.gris)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `camisetas.modelos[0].nombre · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 51px fuera de la pantalla · index.html · «Logotipo rojo delante, la hoz y la espiga detrás.»
- Campos: `camisetas.modelos[0].nombre`, `camisetas.modelos[0].descripcion`

### se-sale: index.html en movil (a)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `camisetas.en_mano · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 274px fuera de la pantalla · index.html · «Condiciones de compra»
- Campos: `camisetas.en_mano`, `camisetas.con_envio`

### se-sale: legal.html en movil (span.precio-mano)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `camisetas.en_mano · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 245px fuera de la pantalla · legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: legal.html en movil (span.precio-envio)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `camisetas.con_envio · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 245px fuera de la pantalla · legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: index.html en ordenador (a.mini)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `camisetas.modelos[0].nombre · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 97px fuera de la pantalla · index.html · «Pedir por WhatsApp →»

## Límites que habría que poner en el panel (propuesta automática)

- `noticias.foto`: no aceptar una foto de unos 27 MB (como un original de cámara)
- `revista.portada`: no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara)
- `camisetas.en_mano`: cortar palabras largas o poner máximo de letras
- `camisetas.con_envio`: cortar palabras largas o poner máximo de letras
- `camisetas.modelos[0].nombre`: cortar palabras largas o poner máximo de letras
- `camisetas.modelos[0].foto`: no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara)
- `camisetas.modelos[0].descripcion`: cortar palabras largas o poner máximo de letras
- `archivo.foto`: no aceptar una foto de unos 27 MB (como un original de cámara)
- `mapa.foto`: no aceptar una foto de unos 27 MB (como un original de cámara)
- `quienes.persona_1.foto`: no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara)
- `quienes.persona_2.foto`: no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara)
