# Cliente Torpe · Víctor Corts · victorcorts-actual-d2e78eb-inicio

- Fecha: 2026-12-12 02:08 (UTC)
- Campos del panel probados: 136
- Cambios raros probados: 282 (214 realistas con Pages CMS)
- Cambios que rompen algo: **36** (36 realistas)
- Cambios que paran la publicación entera: **0**
- Fallos distintos (firmas): **51** → ejecuta-codigo: 1, recurso-roto: 5, se-sale: 45
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **7**
- Tiempo: 7.9 min
- De ellos, con cambios que el panel deja guardar (realistas): **7**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · correo-largo → se-sale | 14 | `inicio.titulo_presentacion · correo-largo` | se-sale: index.html en movil (h2.h2) |
| string · pegado-de-word → se-sale | 13 | `inicio.titulo_presentacion · pegado-de-word` | se-sale: index.html en movil (h2.h2) |
| string · palabra-sin-espacios → se-sale | 6 | `inicio.titulo_presentacion · palabra-sin-espacios` | se-sale: index.html en movil (h2.h2) |
| text · correo-largo → se-sale | 1 | `inicio.presentacion · correo-largo` | se-sale: index.html en movil (p) |
| text · pegado-de-word → se-sale | 1 | `inicio.presentacion · pegado-de-word` | se-sale: index.html en movil (p) |
| string · codigo-html → recurso-roto | 1 | `inicio.email · codigo-html` | recurso-roto: aviso-legal.html enlaza un archivo que no existe |
| string · codigo-html → ejecuta-codigo | 1 | `inicio.email · codigo-html` | ejecuta-codigo: un texto del panel se ejecuta como código en la página |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · correo-largo → se-sale | 14 |
| string · pegado-de-word → se-sale | 13 |
| string · palabra-sin-espacios → se-sale | 6 |
| text · correo-largo → se-sale | 1 |
| text · pegado-de-word → se-sale | 1 |
| string · codigo-html → recurso-roto | 1 |
| string · codigo-html → ejecuta-codigo | 1 |

## Fallos distintos

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: aviso «1»

### recurso-roto: aviso-legal.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: aviso-legal.html → x

### recurso-roto: carteleria.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: carteleria.html → x

### recurso-roto: fotografia.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: fotografia.html → x

### recurso-roto: index.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: index.html → x

### recurso-roto: pintura.html enlaza un archivo que no existe

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: pintura.html → x

### se-sale: index.html en movil (em)

- Lo provocan 9 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.titulo_presentacion_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 173px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.h2 em deja de salirse.
- Campos: `inicio.titulo_presentacion_cursiva`, `inicio.sala_titulo_cursiva`, `inicio.cierre_titulo_cursiva`

### se-sale: index.html en movil (span)

- Lo provocan 9 cambios, en 4 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.trayectoria[0].texto · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 26px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en li span deja de salirse.
- Campos: `inicio.trayectoria[0].texto`, `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`

### se-sale: index.html en ordenador (em)

- Lo provocan 8 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.titulo_presentacion_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 157px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.h2 em deja de salirse.
- Campos: `inicio.titulo_presentacion_cursiva`, `inicio.sala_titulo_cursiva`, `inicio.cierre_titulo_cursiva`

### se-sale: aviso-legal.html en movil (span)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`

### se-sale: carteleria.html en movil (span)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`

### se-sale: fotografia.html en movil (span)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`

### se-sale: pintura.html en movil (span)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`

### se-sale: index.html en movil (p)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.presentacion · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 263px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en div.about__text p deja de salirse.
- Campos: `inicio.presentacion`, `inicio.subtitulo_portada`

### se-sale: aviso-legal.html en movil (a.link)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: carteleria.html en movil (a.link)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: fotografia.html en movil (a.link)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: index.html en movil (a.link)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: pintura.html en movil (a.link)

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: index.html en movil (h2.h2)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.titulo_presentacion · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 147px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.h2 deja de salirse.

### se-sale: index.html en ordenador (h2.h2)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.titulo_presentacion · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 112px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.h2 deja de salirse.

### se-sale: aviso-legal.html en ordenador (span)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: carteleria.html en ordenador (span)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: fotografia.html en ordenador (span)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: index.html en ordenador (span)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: pintura.html en ordenador (span)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en p.contact-line span deja de salirse.
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: aviso-legal.html en movil (h2.close__title)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 242px fuera de la pantalla · aviso-legal.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: carteleria.html en movil (h2.close__title)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 242px fuera de la pantalla · carteleria.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: fotografia.html en movil (h2.close__title)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 242px fuera de la pantalla · fotografia.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: index.html en movil (h2.close__title)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 242px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: pintura.html en movil (h2.close__title)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 242px fuera de la pantalla · pintura.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: aviso-legal.html en movil (em)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla · aviso-legal.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title em deja de salirse.

### se-sale: carteleria.html en movil (em)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla · carteleria.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title em deja de salirse.

### se-sale: fotografia.html en movil (em)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla · fotografia.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title em deja de salirse.

### se-sale: pintura.html en movil (em)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla · pintura.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title em deja de salirse.

### se-sale: aviso-legal.html en ordenador (em)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla · aviso-legal.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title em deja de salirse.

### se-sale: carteleria.html en ordenador (em)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla · carteleria.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title em deja de salirse.

### se-sale: fotografia.html en ordenador (em)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla · fotografia.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title em deja de salirse.

### se-sale: pintura.html en ordenador (em)

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla · pintura.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title em deja de salirse.

### se-sale: aviso-legal.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: carteleria.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: fotografia.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: index.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: pintura.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en a.link deja de salirse.
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: index.html en movil (span.eyebrow)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.conoceme_etiqueta · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 132px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.eyebrow deja de salirse.

### se-sale: aviso-legal.html en ordenador (h2.close__title)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 1368px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org o u»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: carteleria.html en ordenador (h2.close__title)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 1368px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org o u»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: fotografia.html en ordenador (h2.close__title)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 1368px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org o u»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: index.html en ordenador (h2.close__title)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 1368px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org o u»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: pintura.html en ordenador (h2.close__title)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `inicio.cierre_titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 1368px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org o u»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en h2.close__title deja de salirse.

### se-sale: index.html en movil (span.label)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.trayectoria[0].fecha · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 110px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en span.label deja de salirse.

## Límites que habría que poner en el panel (propuesta automática)

- `inicio.titulo_presentacion`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.titulo_presentacion_cursiva`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.presentacion`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.trayectoria[0].fecha`: cortar palabras largas o poner máximo de letras
- `inicio.trayectoria[0].texto`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.email`: cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word
- `inicio.instagram`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.lugar`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.subtitulo_portada`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.sala_titulo_cursiva`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.conoceme_etiqueta`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.cierre_titulo`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.cierre_titulo_cursiva`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.cierre_boton`: cortar palabras largas o poner máximo de letras; pegado-de-word
- `inicio.pie_frase`: cortar palabras largas o poner máximo de letras; pegado-de-word
