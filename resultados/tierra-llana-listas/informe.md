# Cliente Torpe · Tierra Llana · tierra-llana-listas

- Fecha: 2026-12-12 07:49 (UTC)
- Campos del panel probados: 49
- Cambios raros probados: 419 (324 realistas con Pages CMS)
- Cambios que rompen algo: **31** (31 realistas)
- Cambios que paran la publicación entera: **0**
- Fallos distintos (firmas): **22** → despliegue: 1, foto-recortada: 13, recurso-roto: 2, se-sale: 6
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **9**
- Tiempo: 7.4 min
- De ellos, con cambios que el panel deja guardar (realistas): **9**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| image · sube-pesada → despliegue | 6 | `noticias[0].foto · sube-pesada` | despliegue: archivo de más de 25 MB |
| image · foto-borrada → recurso-roto | 5 | `noticias[0].foto · foto-borrada` | recurso-roto: index.html enlaza un archivo que no existe |
| image · sube-alargada → foto-recortada | 4 | `noticias[0].foto · sube-alargada` | foto-recortada: index.html en movil (img/subidas/torpe-alargada.png) |
| string · correo-largo → se-sale | 4 | `camisetas.en_mano · correo-largo` | se-sale: index.html en movil (a) |
| string · pegado-de-word → se-sale | 4 | `camisetas.en_mano · pegado-de-word` | se-sale: index.html en movil (b.precio) |
| image · sube-cortada → foto-recortada | 3 | `noticias[0].foto · sube-cortada` | foto-recortada: index.html en movil (img/subidas/torpe-cortada.png) |
| image · sube-transparente → foto-recortada | 3 | `noticias[0].foto · sube-transparente` | foto-recortada: index.html en movil (img/subidas/torpe-transparente.png) |
| string · palabra-sin-espacios → se-sale | 1 | `camisetas.modelos[0].nombre · palabra-sin-espacios` | se-sale: index.html en movil (p.gris) |
| image · sube-vertical → foto-recortada | 1 | `camisetas.modelos[0].foto · sube-vertical` | foto-recortada: index.html en movil (img/subidas/torpe-vertical.png) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| image · sube-pesada → despliegue | 6 |
| image · foto-borrada → recurso-roto | 5 |
| image · sube-alargada → foto-recortada | 4 |
| string · correo-largo → se-sale | 4 |
| string · pegado-de-word → se-sale | 4 |
| image · sube-cortada → foto-recortada | 3 |
| image · sube-transparente → foto-recortada | 3 |
| string · palabra-sin-espacios → se-sale | 1 |
| image · sube-vertical → foto-recortada | 1 |

## Avisos que ya estaban sin tocar nada (no se cuentan)

- foto-recortada: index.html en movil (img/f-bodegon.jpg) (img/f-bodegon.jpg · se corta el 43 % de la foto · index.html)
- se-sale: index.html en movil (img.deco) (87px fuera de la pantalla · index.html · «foto img/cruz.png»)
- se-sale: index.html en ordenador (img.deco) (40px fuera de la pantalla · index.html · «foto img/cruz.png»)

## Fallos distintos

### despliegue: archivo de más de 25 MB

- Lo provocan 6 cambios, en 6 campos. Tipos de cambio: sube-pesada.
- Ejemplo: `noticias[0].foto · sube-pesada` (sube una foto de unos 27 MB (como un original de cámara)). Detalle: img/subidas/torpe-pesada.png (25.8 MB)
- Campos: `noticias[0].foto`, `revista.portada`, `camisetas.modelos[0].foto`, `mapa[0].foto`, `quienes.persona_1.foto`, `quienes.persona_2.foto`

### foto-recortada: index.html en movil (img/subidas/torpe-alargada.png)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-alargada.
- Ejemplo: `noticias[0].foto · sube-alargada` (sube una foto muy estrecha y alta (60 × 3000)). Detalle: img/subidas/torpe-alargada.png · se corta el 97 % de la foto · index.html
- Campos: `noticias[0].foto`, `camisetas.modelos[0].foto`

### foto-recortada: index.html en ordenador (img/subidas/torpe-alargada.png)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-alargada.
- Ejemplo: `noticias[0].foto · sube-alargada` (sube una foto muy estrecha y alta (60 × 3000)). Detalle: img/subidas/torpe-alargada.png · se corta el 97 % de la foto · index.html
- Campos: `noticias[0].foto`, `camisetas.modelos[0].foto`

### foto-recortada: quienes-somos.html en movil (img/subidas/torpe-cortada.png)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-cortada.
- Ejemplo: `quienes.persona_1.foto · sube-cortada` (sube una foto que se subió a medias (le falta el final)). Detalle: img/subidas/torpe-cortada.png · se corta el 48 % de la foto · quienes-somos.html
- Campos: `quienes.persona_1.foto`, `quienes.persona_2.foto`

### foto-recortada: quienes-somos.html en ordenador (img/subidas/torpe-cortada.png)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-cortada.
- Ejemplo: `quienes.persona_1.foto · sube-cortada` (sube una foto que se subió a medias (le falta el final)). Detalle: img/subidas/torpe-cortada.png · se corta el 48 % de la foto · quienes-somos.html
- Campos: `quienes.persona_1.foto`, `quienes.persona_2.foto`

### foto-recortada: quienes-somos.html en movil (img/subidas/torpe-transparente.png)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-transparente.
- Ejemplo: `quienes.persona_1.foto · sube-transparente` (sube un PNG con fondo transparente). Detalle: img/subidas/torpe-transparente.png · se corta el 48 % de la foto · quienes-somos.html
- Campos: `quienes.persona_1.foto`, `quienes.persona_2.foto`

### foto-recortada: quienes-somos.html en ordenador (img/subidas/torpe-transparente.png)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-transparente.
- Ejemplo: `quienes.persona_1.foto · sube-transparente` (sube un PNG con fondo transparente). Detalle: img/subidas/torpe-transparente.png · se corta el 48 % de la foto · quienes-somos.html
- Campos: `quienes.persona_1.foto`, `quienes.persona_2.foto`

### foto-recortada: quienes-somos.html en movil (img/subidas/torpe-alargada.png)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-alargada.
- Ejemplo: `quienes.persona_1.foto · sube-alargada` (sube una foto muy estrecha y alta (60 × 3000)). Detalle: img/subidas/torpe-alargada.png · se corta el 97 % de la foto · quienes-somos.html
- Campos: `quienes.persona_1.foto`, `quienes.persona_2.foto`

### foto-recortada: quienes-somos.html en ordenador (img/subidas/torpe-alargada.png)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-alargada.
- Ejemplo: `quienes.persona_1.foto · sube-alargada` (sube una foto muy estrecha y alta (60 × 3000)). Detalle: img/subidas/torpe-alargada.png · se corta el 97 % de la foto · quienes-somos.html
- Campos: `quienes.persona_1.foto`, `quienes.persona_2.foto`

### foto-recortada: index.html en movil (img/subidas/torpe-cortada.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-cortada.
- Ejemplo: `noticias[0].foto · sube-cortada` (sube una foto que se subió a medias (le falta el final)). Detalle: img/subidas/torpe-cortada.png · se corta el 47 % de la foto · index.html

### foto-recortada: index.html en ordenador (img/subidas/torpe-cortada.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-cortada.
- Ejemplo: `noticias[0].foto · sube-cortada` (sube una foto que se subió a medias (le falta el final)). Detalle: img/subidas/torpe-cortada.png · se corta el 47 % de la foto · index.html

### foto-recortada: index.html en movil (img/subidas/torpe-transparente.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-transparente.
- Ejemplo: `noticias[0].foto · sube-transparente` (sube un PNG con fondo transparente). Detalle: img/subidas/torpe-transparente.png · se corta el 47 % de la foto · index.html

### foto-recortada: index.html en ordenador (img/subidas/torpe-transparente.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-transparente.
- Ejemplo: `noticias[0].foto · sube-transparente` (sube un PNG con fondo transparente). Detalle: img/subidas/torpe-transparente.png · se corta el 47 % de la foto · index.html

### foto-recortada: index.html en movil (img/subidas/torpe-vertical.png)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sube-vertical.
- Ejemplo: `camisetas.modelos[0].foto · sube-vertical` (sube una foto vertical de móvil (900 × 1600) donde la web espera una apaisada). Detalle: img/subidas/torpe-vertical.png · se corta el 44 % de la foto · index.html

### recurso-roto: index.html enlaza un archivo que no existe

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `noticias[0].foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: index.html → img/subidas/foto-que-ya-no-existe.jpg
- Campos: `noticias[0].foto`, `revista.portada`, `camisetas.modelos[0].foto`

### recurso-roto: quienes-somos.html enlaza un archivo que no existe

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `quienes.persona_1.foto · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle: quienes-somos.html → img/subidas/foto-que-ya-no-existe.jpg
- Campos: `quienes.persona_1.foto`, `quienes.persona_2.foto`

### se-sale: index.html en movil (p.gris)

- Lo provocan 5 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `camisetas.modelos[0].nombre · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 51px fuera de la pantalla · index.html · «Logotipo rojo delante, la hoz y la espiga detrás.»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.percha deja de salirse.
- Campos: `camisetas.modelos[0].nombre`, `camisetas.modelos[0].descripcion`

### se-sale: index.html en movil (a)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `camisetas.en_mano · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 274px fuera de la pantalla · index.html · «Condiciones de compra»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p span deja de salirse.
- Campos: `camisetas.en_mano`, `camisetas.con_envio`

### se-sale: legal.html en movil (span.precio-mano)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `camisetas.en_mano · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 245px fuera de la pantalla · legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.precio-mano deja de salirse.

### se-sale: legal.html en movil (span.precio-envio)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `camisetas.con_envio · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 245px fuera de la pantalla · legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.precio-envio deja de salirse.

### se-sale: index.html en movil (b.precio)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: pegado-de-word.
- Ejemplo: `camisetas.en_mano · pegado-de-word` (pega desde Word una frase con espacios que no dejan partir la línea). Detalle: 155px fuera de la pantalla · index.html · «Exposición colectiva de pintura y fotografía en la sala de cultura»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en b.precio deja de salirse.

### se-sale: index.html en ordenador (a.mini)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `camisetas.modelos[0].nombre · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 97px fuera de la pantalla · index.html · «Pedir por WhatsApp →»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.percha deja de salirse.

## Límites que habría que poner en el panel (propuesta automática)

- `noticias[0].foto`: no dejar borrar fotos en uso; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de unos 27 MB (como un original de cámara); no aceptar un PNG con fondo transparente; no aceptar una foto muy estrecha y alta (60 × 3000)
- `revista.portada`: no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara)
- `camisetas.en_mano`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `camisetas.con_envio`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `camisetas.modelos[0].nombre`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `camisetas.modelos[0].foto`: no dejar borrar fotos en uso; no aceptar una foto de unos 27 MB (como un original de cámara); no aceptar una foto muy estrecha y alta (60 × 3000); no aceptar una foto vertical de móvil (900 × 1600) donde la web espera una apaisada
- `camisetas.modelos[0].descripcion`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `mapa[0].foto`: no aceptar una foto de unos 27 MB (como un original de cámara)
- `quienes.persona_1.foto`: no dejar borrar fotos en uso; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de unos 27 MB (como un original de cámara); no aceptar un PNG con fondo transparente; no aceptar una foto muy estrecha y alta (60 × 3000)
- `quienes.persona_2.foto`: no dejar borrar fotos en uso; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de unos 27 MB (como un original de cámara); no aceptar un PNG con fondo transparente; no aceptar una foto muy estrecha y alta (60 × 3000)
