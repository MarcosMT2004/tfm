# Cliente Torpe · Víctor Corts · victorcorts-actual-d2e78eb

- Fecha: 2026-12-11 06:24 (UTC)
- Campos del panel probados: 136
- Cambios raros probados: 976 (870 realistas con Pages CMS)
- Cambios que rompen algo: **59** (58 realistas)
- Cambios que paran la publicación entera: **0**
- Fallos distintos (firmas): **50** → ejecuta-codigo: 1, se-sale: 49
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **6**
- Tiempo: 16.8 min
- De ellos, con cambios que el panel deja guardar (realistas): **5**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · correo-largo → se-sale | 38 | `inicio.titulo_presentacion_cursiva · correo-largo` | se-sale: index.html en movil (em) |
| string · palabra-sin-espacios → se-sale | 14 | `inicio.titulo_presentacion_cursiva · palabra-sin-espacios` | se-sale: index.html en movil (em) |
| string · codigo-html → ejecuta-codigo | 3 | `inicio.email · codigo-html` | ejecuta-codigo: un texto del panel se ejecuta como código en la página |
| text · correo-largo → se-sale | 2 | `pintura.series[0].texto · correo-largo` | se-sale: pintura.html en movil (p.shead__lead) |
| string · codigo-html → se-sale | 1 | `fotografia.bloques[0].proyectos[0].id · codigo-html` | se-sale: fotografia.html en movil (img) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · correo-largo → se-sale | 38 |
| string · palabra-sin-espacios → se-sale | 14 |
| string · codigo-html → ejecuta-codigo | 3 |
| text · correo-largo → se-sale | 2 |
| object · sesenta → se-sale | 1 |
| string · codigo-html → se-sale | 1 |

## Fallos distintos

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: aviso «1»
- Campos: `inicio.email`, `pintura.series[0].id`, `fotografia.bloques[0].id`

### se-sale: index.html en movil (em)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.titulo_presentacion_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 173px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.titulo_presentacion_cursiva`, `inicio.sala_titulo_cursiva`, `inicio.cierre_titulo_cursiva`

### se-sale: carteleria.html en movil (em)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla · carteleria.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.cierre_titulo_cursiva`, `carteleria.sueltos_titulo_cursiva`, `carteleria.actualidad_titulo_cursiva`

### se-sale: fotografia.html en movil (em)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla · fotografia.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.cierre_titulo_cursiva`, `fotografia.bloques[0].titulo_cursiva`, `fotografia.actualidad_titulo_cursiva`

### se-sale: pintura.html en movil (em)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla · pintura.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.cierre_titulo_cursiva`, `pintura.series[0].titulo_cursiva`, `pintura.actualidad_titulo_cursiva`

### se-sale: carteleria.html en ordenador (em)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla · carteleria.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.cierre_titulo_cursiva`, `carteleria.sueltos_titulo_cursiva`, `carteleria.actualidad_titulo_cursiva`

### se-sale: fotografia.html en ordenador (em)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla · fotografia.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.cierre_titulo_cursiva`, `fotografia.bloques[0].titulo_cursiva`, `fotografia.actualidad_titulo_cursiva`

### se-sale: pintura.html en ordenador (em)

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla · pintura.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.cierre_titulo_cursiva`, `pintura.series[0].titulo_cursiva`, `pintura.actualidad_titulo_cursiva`

### se-sale: index.html en ordenador (em)

- Lo provocan 5 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.titulo_presentacion_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 157px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.titulo_presentacion_cursiva`, `inicio.sala_titulo_cursiva`, `inicio.cierre_titulo_cursiva`

### se-sale: index.html en movil (span)

- Lo provocan 5 cambios, en 4 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.trayectoria[0].texto · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 26px fuera de la pantalla · index.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»
- Campos: `inicio.trayectoria[0].texto`, `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`

### se-sale: carteleria.html en movil (span)

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`, `carteleria.sueltos[0].ficha`

### se-sale: pintura.html en movil (span)

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`, `pintura.series[0].obras[0].ficha`

### se-sale: aviso-legal.html en movil (span)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`

### se-sale: fotografia.html en movil (span)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`, `inicio.pie_frase`

### se-sale: pintura.html en movil (span.news__place)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `pintura.actualidad[0].titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 9px fuera de la pantalla · pintura.html · «Universitat Politècnica de València»
- Campos: `pintura.actualidad[0].titulo`, `pintura.actualidad[0].lugar`

### se-sale: fotografia.html en movil (span.news__place)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `fotografia.actualidad[0].titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 9px fuera de la pantalla · fotografia.html · «Revista autogestionada, Madridejos»
- Campos: `fotografia.actualidad[0].titulo`, `fotografia.actualidad[0].lugar`

### se-sale: carteleria.html en movil (span.news__place)

- Lo provocan 3 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `carteleria.actualidad[0].titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 9px fuera de la pantalla · carteleria.html · «Madridejos»
- Campos: `carteleria.actualidad[0].titulo`, `carteleria.actualidad[0].lugar`

### se-sale: aviso-legal.html en movil (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: carteleria.html en movil (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: fotografia.html en movil (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: index.html en movil (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: pintura.html en movil (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 121px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: aviso-legal.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: carteleria.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: fotografia.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: index.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: pintura.html en ordenador (a.link)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.email · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.email`, `inicio.instagram`

### se-sale: aviso-legal.html en ordenador (span)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · aviso-legal.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: carteleria.html en ordenador (span)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: fotografia.html en ordenador (span)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: index.html en ordenador (span)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: pintura.html en ordenador (span)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.lugar · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 107px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `inicio.lugar`, `inicio.cierre_boton`

### se-sale: aviso-legal.html en movil (em)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla · aviso-legal.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: aviso-legal.html en ordenador (em)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios, correo-largo.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla · aviso-legal.html · «https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-ce»

### se-sale: pintura.html en movil (span.pindex__name)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `pintura.intro · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 159px fuera de la pantalla · pintura.html · «Actualidad»
- Campos: `pintura.intro`, `pintura.series[0].titulo`

### se-sale: pintura.html en movil (p.shead__lead)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `pintura.series[0].texto · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 110px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `pintura.series[0].texto`, `pintura.actualidad_intro`

### se-sale: fotografia.html en movil (p.shead__lead)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `fotografia.bloques[0].texto · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 110px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `fotografia.bloques[0].texto`, `fotografia.actualidad_intro`

### se-sale: fotografia.html en movil (span.label)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `fotografia.bloques[0].proyectos[0].tipo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 110px fuera de la pantalla · fotografia.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `fotografia.bloques[0].proyectos[0].tipo`, `fotografia.bloques[0].proyectos[0].datos`

### se-sale: carteleria.html en movil (p.shead__lead)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: correo-largo.
- Ejemplo: `carteleria.sueltos_texto · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 110px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- Campos: `carteleria.sueltos_texto`, `carteleria.actualidad_intro`

### se-sale: index.html en movil (p)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.subtitulo_portada · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 227px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: index.html en movil (span.eyebrow)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `inicio.conoceme_etiqueta · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 132px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: pintura.html en movil (span.pindex__count)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `pintura.series[0].titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 27px fuera de la pantalla · pintura.html · «6 entradas»

### se-sale: pintura.html en ordenador (span.pindex__name)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `pintura.series[0].titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 5px fuera de la pantalla · pintura.html · «Actualidad»

### se-sale: pintura.html en movil (b)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `pintura.series[0].obras[0].titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 136px fuera de la pantalla · pintura.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

### se-sale: fotografia.html en movil (span.pindex__name)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `fotografia.intro · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 159px fuera de la pantalla · fotografia.html · «Actualidad»

### se-sale: fotografia.html en ordenador (img)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sesenta.
- Ejemplo: `fotografia.bloques · sesenta` (repite elementos hasta tener 60). Detalle: 27px fuera de la pantalla · fotografia.html · «foto img/_web/f-flotando-s.jpg»

### se-sale: fotografia.html en movil (img)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `fotografia.bloques[0].proyectos[0].id · codigo-html` (pega texto con código HTML). Detalle: 16px fuera de la pantalla · fotografia.html · «foto img/_web/f-bodegon-s.jpg»

### se-sale: carteleria.html en movil (span.pindex__name)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `carteleria.intro · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 159px fuera de la pantalla · carteleria.html · «Actualidad»

### se-sale: carteleria.html en movil (span.shead__kind)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `carteleria.sueltos_etiqueta · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 161px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org · 7»

### se-sale: carteleria.html en movil (b)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: correo-largo.
- Ejemplo: `carteleria.sueltos[0].titulo · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 136px fuera de la pantalla · carteleria.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»

## Límites que habría que poner en el panel (propuesta automática)

- `inicio.titulo_presentacion_cursiva`: cortar palabras largas o poner máximo de letras
- `inicio.trayectoria[0].texto`: cortar palabras largas o poner máximo de letras
- `inicio.email`: cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `inicio.instagram`: cortar palabras largas o poner máximo de letras
- `inicio.lugar`: cortar palabras largas o poner máximo de letras
- `inicio.subtitulo_portada`: cortar palabras largas o poner máximo de letras
- `inicio.sala_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `inicio.conoceme_etiqueta`: cortar palabras largas o poner máximo de letras
- `inicio.cierre_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `inicio.cierre_boton`: cortar palabras largas o poner máximo de letras
- `inicio.pie_frase`: cortar palabras largas o poner máximo de letras
- `pintura.intro`: cortar palabras largas o poner máximo de letras
- `pintura.series[0].id`: no aceptar código HTML
- `pintura.series[0].titulo`: cortar palabras largas o poner máximo de letras
- `pintura.series[0].titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `pintura.series[0].texto`: cortar palabras largas o poner máximo de letras
- `pintura.series[0].obras[0].titulo`: cortar palabras largas o poner máximo de letras
- `pintura.series[0].obras[0].ficha`: cortar palabras largas o poner máximo de letras
- `pintura.actualidad_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `pintura.actualidad_intro`: cortar palabras largas o poner máximo de letras
- `pintura.actualidad[0].titulo`: cortar palabras largas o poner máximo de letras
- `pintura.actualidad[0].lugar`: cortar palabras largas o poner máximo de letras
- `fotografia.intro`: cortar palabras largas o poner máximo de letras
- `fotografia.bloques`: poner un máximo de elementos
- `fotografia.bloques[0].id`: no aceptar código HTML
- `fotografia.bloques[0].titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `fotografia.bloques[0].texto`: cortar palabras largas o poner máximo de letras
- `fotografia.bloques[0].proyectos[0].id`: no aceptar código HTML
- `fotografia.bloques[0].proyectos[0].tipo`: cortar palabras largas o poner máximo de letras
- `fotografia.bloques[0].proyectos[0].datos`: cortar palabras largas o poner máximo de letras
- `fotografia.actualidad_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `fotografia.actualidad_intro`: cortar palabras largas o poner máximo de letras
- `fotografia.actualidad[0].titulo`: cortar palabras largas o poner máximo de letras
- `fotografia.actualidad[0].lugar`: cortar palabras largas o poner máximo de letras
- `carteleria.intro`: cortar palabras largas o poner máximo de letras
- `carteleria.sueltos_etiqueta`: cortar palabras largas o poner máximo de letras
- `carteleria.sueltos_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `carteleria.sueltos_texto`: cortar palabras largas o poner máximo de letras
- `carteleria.sueltos[0].titulo`: cortar palabras largas o poner máximo de letras
- `carteleria.sueltos[0].ficha`: cortar palabras largas o poner máximo de letras
- `carteleria.actualidad_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `carteleria.actualidad_intro`: cortar palabras largas o poner máximo de letras
- `carteleria.actualidad[0].titulo`: cortar palabras largas o poner máximo de letras
- `carteleria.actualidad[0].lugar`: cortar palabras largas o poner máximo de letras
