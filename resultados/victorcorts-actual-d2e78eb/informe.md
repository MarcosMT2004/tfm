# Cliente Torpe · Víctor Corts · victorcorts-actual-d2e78eb

- Fecha: 2026-12-10 23:15 (UTC)
- Campos del panel probados: 136
- Cambios raros probados: 875 (784 realistas con Pages CMS)
- Cambios que rompen algo: **18** (18 realistas)
- Cambios que paran la publicación entera: **0**
- Fallos distintos (firmas): **17** → ejecuta-codigo: 1, se-sale: 16
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **3**
- Tiempo: 34.1 min
- De ellos, con cambios que el panel deja guardar (realistas): **3**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| string · palabra-sin-espacios → se-sale | 14 | `inicio.titulo_presentacion_cursiva · palabra-sin-espacios` | se-sale: index.html en movil (em) |
| string · codigo-html → ejecuta-codigo | 3 | `inicio.email · codigo-html` | ejecuta-codigo: un texto del panel se ejecuta como código en la página |
| string · codigo-html → se-sale | 1 | `fotografia.bloques[0].proyectos[0].id · codigo-html` | se-sale: fotografia.html en movil (img) |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · palabra-sin-espacios → se-sale | 14 |
| string · codigo-html → ejecuta-codigo | 3 |
| string · codigo-html → se-sale | 1 |

## Fallos distintos

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: aviso «1»
- Campos: `inicio.email`, `pintura.series[0].id`, `fotografia.bloques[0].id`

### se-sale: index.html en movil (em)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.titulo_presentacion_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 173px fuera de la pantalla
- Campos: `inicio.titulo_presentacion_cursiva`, `inicio.sala_titulo_cursiva`, `inicio.cierre_titulo_cursiva`

### se-sale: pintura.html en movil (em)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla
- Campos: `inicio.cierre_titulo_cursiva`, `pintura.series[0].titulo_cursiva`, `pintura.actualidad_titulo_cursiva`

### se-sale: fotografia.html en movil (em)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla
- Campos: `inicio.cierre_titulo_cursiva`, `fotografia.bloques[0].titulo_cursiva`, `fotografia.actualidad_titulo_cursiva`

### se-sale: carteleria.html en movil (em)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla
- Campos: `inicio.cierre_titulo_cursiva`, `carteleria.sueltos_titulo_cursiva`, `carteleria.actualidad_titulo_cursiva`

### se-sale: pintura.html en ordenador (em)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla
- Campos: `inicio.cierre_titulo_cursiva`, `pintura.series[0].titulo_cursiva`, `pintura.actualidad_titulo_cursiva`

### se-sale: fotografia.html en ordenador (em)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla
- Campos: `inicio.cierre_titulo_cursiva`, `fotografia.bloques[0].titulo_cursiva`, `fotografia.actualidad_titulo_cursiva`

### se-sale: carteleria.html en ordenador (em)

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla
- Campos: `inicio.cierre_titulo_cursiva`, `carteleria.sueltos_titulo_cursiva`, `carteleria.actualidad_titulo_cursiva`

### se-sale: index.html en ordenador (em)

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.titulo_presentacion_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 157px fuera de la pantalla
- Campos: `inicio.titulo_presentacion_cursiva`, `inicio.cierre_titulo_cursiva`

### se-sale: index.html en movil (span)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.trayectoria[0].texto · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 26px fuera de la pantalla

### se-sale: aviso-legal.html en movil (em)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 274px fuera de la pantalla

### se-sale: aviso-legal.html en ordenador (em)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `inicio.cierre_titulo_cursiva · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 55px fuera de la pantalla

### se-sale: pintura.html en movil (span.pindex__count)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `pintura.series[0].titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 27px fuera de la pantalla

### se-sale: pintura.html en movil (span.news__place)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `pintura.actualidad[0].titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 9px fuera de la pantalla

### se-sale: fotografia.html en movil (img)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `fotografia.bloques[0].proyectos[0].id · codigo-html` (pega texto con código HTML). Detalle: 16px fuera de la pantalla

### se-sale: fotografia.html en movil (span.news__place)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `fotografia.actualidad[0].titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 9px fuera de la pantalla

### se-sale: carteleria.html en movil (span.news__place)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `carteleria.actualidad[0].titulo · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: 9px fuera de la pantalla

## Límites que habría que poner en el panel (propuesta automática)

- `inicio.titulo_presentacion_cursiva`: cortar palabras largas o poner máximo de letras
- `inicio.trayectoria[0].texto`: cortar palabras largas o poner máximo de letras
- `inicio.email`: no aceptar código HTML
- `inicio.sala_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `inicio.cierre_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `pintura.series[0].id`: no aceptar código HTML
- `pintura.series[0].titulo`: cortar palabras largas o poner máximo de letras
- `pintura.series[0].titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `pintura.actualidad_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `pintura.actualidad[0].titulo`: cortar palabras largas o poner máximo de letras
- `fotografia.bloques[0].id`: no aceptar código HTML
- `fotografia.bloques[0].titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `fotografia.bloques[0].proyectos[0].id`: no aceptar código HTML
- `fotografia.actualidad_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `fotografia.actualidad[0].titulo`: cortar palabras largas o poner máximo de letras
- `carteleria.sueltos_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `carteleria.actualidad_titulo_cursiva`: cortar palabras largas o poner máximo de letras
- `carteleria.actualidad[0].titulo`: cortar palabras largas o poner máximo de letras
