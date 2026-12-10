# Cliente Torpe · Víctor Corts · victorcorts-0d1299e

- Fecha: 2026-12-10 21:04 (UTC)
- Campos del panel probados: 136
- Cambios raros probados: 875 (755 realistas con Pages CMS)
- Cambios que rompen algo: **262** (244 realistas)
- Cambios que paran la publicación entera: **231**
- Fallos distintos (firmas): **98** → despliegue: 1, ejecuta-codigo: 1, no-publica: 74, se-sale: 22
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **22**
- Tiempo: 18.3 min

## Fallos por causa

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · numero → no-publica | 95 |
| string · nulo → no-publica | 44 |
| string · vaciar → no-publica | 23 |
| string · palabra-sin-espacios → se-sale | 14 |
| object · quitar-lista → no-publica | 12 |
| image · sube-no-es-imagen → no-publica | 11 |
| image · sube-cortada → no-publica | 11 |
| image · sube-gigante → no-publica | 11 |
| image · sube-pesada → despliegue | 11 |
| image · foto-borrada → no-publica | 4 |
| text · numero → no-publica | 4 |
| string · codigo-html → ejecuta-codigo | 3 |
| object · lista-vacia → no-publica | 3 |
| select · vaciar → no-publica | 3 |
| string · codigo-html → se-sale | 2 |
| string · solo-espacios → no-publica | 2 |
| string · larguisimo → no-publica | 2 |
| string · palabra-sin-espacios → no-publica | 2 |
| string · codigo-html → no-publica | 2 |
| image · vaciar → no-publica | 1 |
| text · vaciar → no-publica | 1 |
| object · sesenta → se-sale | 1 |

## Fallos distintos

### despliegue: archivo de más de 25 MB

- Lo provocan 11 cambios, en 11 campos. Tipos de cambio: sube-pesada.
- Ejemplo: `inicio.sala[0].imagen · sube-pesada` (sube una foto de unos 27 MB (como un original de cámara)). Detalle: img/subidas/torpe-pesada.png (25.8 MB)
- Campos: `inicio.sala[0].imagen`, `inicio.foto_presentacion`, `pintura.portada_imagen`, `pintura.carrusel[0].imagen`, `pintura.series[0].obras[0].imagen`, `fotografia.portada_imagen`, `fotografia.carrusel[0].imagen`, `fotografia.bloques[0].proyectos[0].fotos[0].imagen`, `carteleria.portada_imagen`, `carteleria.carrusel[0].imagen`, `carteleria.sueltos[0].imagen`

### ejecuta-codigo: un texto del panel se ejecuta como código en la página

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.email · codigo-html` (pega texto con código HTML). Detalle: aviso «1»
- Campos: `inicio.email`, `pintura.series[0].id`, `fotografia.bloques[0].id`

### no-publica: AttributeError en build/build.py:162

- Lo provocan 16 cambios, en 8 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.sala[0].titulo · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `inicio.sala[0].titulo`, `pintura.carrusel[0].titulo`, `pintura.carrusel[0].ficha`, `fotografia.carrusel[0].titulo`, `fotografia.carrusel[0].ficha`, `fotografia.bloques[0].proyectos[0].fotos[0].titulo`, `carteleria.carrusel[0].titulo`, `carteleria.carrusel[0].ficha`

### no-publica: AttributeError en build/build.py:210

- Lo provocan 12 cambios, en 6 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `pintura.actualidad[0].titulo · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `pintura.actualidad[0].titulo`, `pintura.actualidad[0].lugar`, `fotografia.actualidad[0].titulo`, `fotografia.actualidad[0].lugar`, `carteleria.actualidad[0].titulo`, `carteleria.actualidad[0].lugar`

### no-publica: PIL.UnidentifiedImageError en build/build.py:87

- Lo provocan 11 cambios, en 11 campos. Tipos de cambio: sube-no-es-imagen.
- Ejemplo: `inicio.sala[0].imagen · sube-no-es-imagen` (sube un archivo de texto con nombre de foto). Detalle: PIL.UnidentifiedImageError: cannot identify image file 'img/subidas/torpe-no-es-imagen.jpg'
- Campos: `inicio.sala[0].imagen`, `inicio.foto_presentacion`, `pintura.portada_imagen`, `pintura.carrusel[0].imagen`, `pintura.series[0].obras[0].imagen`, `fotografia.portada_imagen`, `fotografia.carrusel[0].imagen`, `fotografia.bloques[0].proyectos[0].fotos[0].imagen`, `carteleria.portada_imagen`, `carteleria.carrusel[0].imagen`, `carteleria.sueltos[0].imagen`

### no-publica: OSError en build/build.py:59

- Lo provocan 11 cambios, en 11 campos. Tipos de cambio: sube-cortada.
- Ejemplo: `inicio.sala[0].imagen · sube-cortada` (sube una foto que se subió a medias (le falta el final)). Detalle: OSError: image file is truncated (0 bytes not processed)
- Campos: `inicio.sala[0].imagen`, `inicio.foto_presentacion`, `pintura.portada_imagen`, `pintura.carrusel[0].imagen`, `pintura.series[0].obras[0].imagen`, `fotografia.portada_imagen`, `fotografia.carrusel[0].imagen`, `fotografia.bloques[0].proyectos[0].fotos[0].imagen`, `carteleria.portada_imagen`, `carteleria.carrusel[0].imagen`, `carteleria.sueltos[0].imagen`

### no-publica: PIL.Image.DecompressionBombError en build/build.py:87

- Lo provocan 11 cambios, en 11 campos. Tipos de cambio: sube-gigante.
- Ejemplo: `inicio.sala[0].imagen · sube-gigante` (sube una foto de 14.000 × 14.000 píxeles). Detalle: PIL.Image.DecompressionBombError: Image size (196000000 pixels) exceeds limit of 178956970 pixels, could be decompression bomb DOS attack.
- Campos: `inicio.sala[0].imagen`, `inicio.foto_presentacion`, `pintura.portada_imagen`, `pintura.carrusel[0].imagen`, `pintura.series[0].obras[0].imagen`, `fotografia.portada_imagen`, `fotografia.carrusel[0].imagen`, `fotografia.bloques[0].proyectos[0].fotos[0].imagen`, `carteleria.portada_imagen`, `carteleria.carrusel[0].imagen`, `carteleria.sueltos[0].imagen`

### no-publica: AttributeError en build/build.py:158

- Lo provocan 11 cambios, en 11 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.sala[0].alt · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'
- Campos: `inicio.sala[0].alt`, `inicio.foto_presentacion_alt`, `pintura.portada_alt`, `pintura.carrusel[0].alt`, `pintura.series[0].obras[0].alt`, `fotografia.portada_alt`, `fotografia.carrusel[0].alt`, `fotografia.bloques[0].proyectos[0].fotos[0].alt`, `carteleria.portada_alt`, `carteleria.carrusel[0].alt`, `carteleria.sueltos[0].alt`

### no-publica: AttributeError en build/build.py:203

- Lo provocan 11 cambios, en 10 campos. Tipos de cambio: numero, nulo.
- Ejemplo: `pintura.actualidad_titulo · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'
- Campos: `pintura.actualidad_titulo`, `pintura.actualidad_titulo_cursiva`, `fotografia.bloques[0].titulo`, `fotografia.bloques[0].titulo_cursiva`, `fotografia.actualidad_titulo`, `fotografia.actualidad_titulo_cursiva`, `carteleria.sueltos_titulo`, `carteleria.sueltos_titulo_cursiva`, `carteleria.actualidad_titulo`, `carteleria.actualidad_titulo_cursiva`

### no-publica: TypeError en build/build.py:40

- Lo provocan 8 cambios, en 8 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.presentacion · numero` (escribe solo un número (2026) y se guarda como número). Detalle: TypeError: expected string or bytes-like object, got 'int'
- Campos: `inicio.presentacion`, `pintura.series[0].texto`, `pintura.actualidad_intro`, `fotografia.bloques[0].texto`, `fotografia.bloques[0].proyectos[0].texto`, `fotografia.actualidad_intro`, `carteleria.sueltos_texto`, `carteleria.actualidad_intro`

### no-publica: AttributeError en build/build.py:520

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `pintura.intro · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `pintura.intro`, `fotografia.intro`, `carteleria.intro`

### no-publica: AttributeError en build/build.py:169

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `pintura.series[0].obras[0].ficha · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'split'
- Campos: `pintura.series[0].obras[0].ficha`, `fotografia.bloques[0].proyectos[0].fotos[0].ficha`, `carteleria.sueltos[0].ficha`

### no-publica: KeyError en build/build.py:209

- Lo provocan 6 cambios, en 6 campos. Tipos de cambio: vaciar.
- Ejemplo: `pintura.actualidad[0].fecha · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'fecha'
- Campos: `pintura.actualidad[0].fecha`, `pintura.actualidad[0].tipo`, `fotografia.actualidad[0].fecha`, `fotografia.actualidad[0].tipo`, `carteleria.actualidad[0].fecha`, `carteleria.actualidad[0].tipo`

### no-publica: AttributeError en build/build.py:209

- Lo provocan 6 cambios, en 3 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `pintura.actualidad[0].fecha · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `pintura.actualidad[0].fecha`, `fotografia.actualidad[0].fecha`, `carteleria.actualidad[0].fecha`

### no-publica: Falta la imagen «…»: aparece en un archivo d

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `inicio.foto_presentacion · foto-borrada` (la foto se ha borrado del panel pero sigue puesta). Detalle: Falta la imagen «img/subidas/foto-que-ya-no-existe.jpg»: aparece en un archivo de datos/ pero no está en el repositorio.
- Campos: `inicio.foto_presentacion`, `pintura.portada_imagen`, `fotografia.portada_imagen`, `carteleria.portada_imagen`

### no-publica: AttributeError en build/build.py:483

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.titulo_presentacion · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `inicio.titulo_presentacion`, `inicio.titulo_presentacion_cursiva`

### no-publica: AttributeError en build/build.py:395

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.trayectoria[0].fecha · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `inicio.trayectoria[0].fecha`, `inicio.trayectoria[0].texto`

### no-publica: AttributeError en build/build.py:275

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.seo_titulo · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'
- Campos: `inicio.seo_titulo`, `pintura.seo_titulo`, `fotografia.seo_titulo`, `carteleria.seo_titulo`

### no-publica: AttributeError en build/build.py:276

- Lo provocan 4 cambios, en 4 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.seo_descripcion · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'
- Campos: `inicio.seo_descripcion`, `pintura.seo_descripcion`, `fotografia.seo_descripcion`, `carteleria.seo_descripcion`

### no-publica: TypeError en build/build.py:312

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `pintura.series[0].titulo · nulo` (el panel lo guarda como «null»). Detalle: TypeError: unsupported operand type(s) for +: 'NoneType' and 'str'
- Campos: `pintura.series[0].titulo`, `pintura.series[0].titulo_cursiva`

### no-publica: AttributeError en build/build.py:170

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `pintura.series[0].obras[0].titulo · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `pintura.series[0].obras[0].titulo`, `carteleria.sueltos[0].titulo`

### no-publica: AttributeError en build/build.py:639

- Lo provocan 4 cambios, en 2 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `fotografia.bloques[0].proyectos[0].titulo · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `fotografia.bloques[0].proyectos[0].titulo`, `fotografia.bloques[0].proyectos[0].tipo`

### no-publica: AttributeError en build/build.py:691

- Lo provocan 4 cambios, en 3 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `legal.titular · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'
- Campos: `legal.titular`, `legal.nif`, `legal.domicilio`

### no-publica: KeyError en build/build.py:395

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: quitar-lista, vaciar.
- Ejemplo: `inicio.trayectoria · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'trayectoria'
- Campos: `inicio.trayectoria`, `inicio.trayectoria[0].fecha`, `inicio.trayectoria[0].texto`

### no-publica: ValueError en build/build.py:310

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: lista-vacia.
- Ejemplo: `pintura.carrusel · lista-vacia` (deja la lista vacía). Detalle: ValueError: min() iterable argument is empty
- Campos: `pintura.carrusel`, `fotografia.carrusel`, `carteleria.carrusel`

### no-publica: AttributeError en build/build.py:186

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: numero.
- Ejemplo: `pintura.series[0].id · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'strip'
- Campos: `pintura.series[0].id`, `fotografia.bloques[0].id`, `fotografia.bloques[0].proyectos[0].id`

### no-publica: KeyError en build/build.py:210

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: vaciar.
- Ejemplo: `pintura.actualidad[0].titulo · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'titulo'
- Campos: `pintura.actualidad[0].titulo`, `fotografia.actualidad[0].titulo`, `carteleria.actualidad[0].titulo`

### no-publica: AttributeError en build/build.py:211

- Lo provocan 3 cambios, en 3 campos. Tipos de cambio: numero.
- Ejemplo: `pintura.actualidad[0].enlace · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'strip'
- Campos: `pintura.actualidad[0].enlace`, `fotografia.actualidad[0].enlace`, `carteleria.actualidad[0].enlace`

### no-publica: Faltan las páginas del fotolibro «…»

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: larguisimo, palabra-sin-espacios, codigo-html.
- Ejemplo: `fotografia.bloques[0].proyectos[0].libro · larguisimo` (pega un texto de 400 letras). Detalle: Faltan las páginas del fotolibro «Exposición colectiva en la sala municipal de cultura con obras de gran formato Exposición colectiva en la sala municipal de cultura con obras de gran formato Exposición colectiva en la sala municipal de cultura con obras de gran formato Exposición colectiva en la sala municipal de cultura con obras de gran formato Exposición colectiva en la sala municipal de cultura con obras de gran formato»: ejecuta python build/libros.py con su PDF.

### no-publica: IndexError en build/build.py:683

- Lo provocan 3 cambios, en 1 campos. Tipos de cambio: solo-espacios, larguisimo, codigo-html.
- Ejemplo: `legal.actualizado · solo-espacios` (escribe solo espacios). Detalle: IndexError: list index out of range

### no-publica: AttributeError en build/build.py:467

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.frase · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'

### no-publica: AttributeError en build/build.py:457

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.sala[0].ficha · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'split'

### no-publica: KeyError en build/build.py:483

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: vaciar.
- Ejemplo: `inicio.titulo_presentacion · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'titulo_presentacion'
- Campos: `inicio.titulo_presentacion`, `inicio.titulo_presentacion_cursiva`

### no-publica: TypeError en build/build.py:129

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.email · nulo` (el panel lo guarda como «null»). Detalle: TypeError: quote_from_bytes() expected bytes

### no-publica: TypeError en build/build.py:132

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.telefono · nulo` (el panel lo guarda como «null»). Detalle: TypeError: expected string or bytes-like object, got 'NoneType'

### no-publica: AttributeError en build/build.py:343

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.instagram · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'

### no-publica: AttributeError en build/build.py:136

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `inicio.lugar · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'

### no-publica: AttributeError en build/build.py:466

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.sala_titulo · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'
- Campos: `inicio.sala_titulo`, `inicio.sala_titulo_cursiva`

### no-publica: AttributeError en build/build.py:352

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.cierre_titulo · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'
- Campos: `inicio.cierre_titulo`, `inicio.cierre_titulo_cursiva`

### no-publica: KeyError en build/build.py:312

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: quitar-lista, vaciar.
- Ejemplo: `pintura.series · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'series'
- Campos: `pintura.series`, `pintura.series[0].titulo`

### no-publica: KeyError en build/build.py:552

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: vaciar, quitar-lista.
- Ejemplo: `pintura.series[0].id · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'id'
- Campos: `pintura.series[0].id`, `pintura.series[0].obras`

### no-publica: KeyError en build/build.py:669

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: vaciar, quitar-lista.
- Ejemplo: `carteleria.intro · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'intro'
- Campos: `carteleria.intro`, `carteleria.actualidad`

### no-publica: AttributeError en build/build.py:681

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: nulo, numero.
- Ejemplo: `legal.actualizado · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'split'

### no-publica: KeyError en build/build.py:467

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `inicio.frase · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'frase'

### no-publica: KeyError en build/build.py:486

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `inicio.foto_presentacion · vaciar` (quita la foto (Pages CMS borra el campo)). Detalle: KeyError: 'foto_presentacion'

### no-publica: KeyError en build/build.py:400

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `inicio.presentacion · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'presentacion'

### no-publica: KeyError en build/build.py:124

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `inicio.email · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'email'

### no-publica: KeyError en build/build.py:125

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `inicio.instagram · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'instagram'

### no-publica: KeyError en build/build.py:136

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `inicio.lugar · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'lugar'

### no-publica: AttributeError en build/build.py:411

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.subtitulo_portada · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'

### no-publica: AttributeError en build/build.py:465

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.sala_etiqueta · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'

### no-publica: AttributeError en build/build.py:482

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.conoceme_etiqueta · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'

### no-publica: AttributeError en build/build.py:354

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.cierre_boton · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'

### no-publica: AttributeError en build/build.py:370

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `inicio.pie_frase · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'

### no-publica: KeyError en build/build.py:564

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `pintura.intro · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'intro'

### no-publica: KeyError en build/build.py:314

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `pintura.carrusel · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'carrusel'

### no-publica: AttributeError en build/build.py:552

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: nulo.
- Ejemplo: `pintura.series[0].id · nulo` (el panel lo guarda como «null»). Detalle: AttributeError: 'NoneType' object has no attribute 'replace'

### no-publica: KeyError en build/build.py:561

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `pintura.actualidad · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'actualidad'

### no-publica: KeyError en build/build.py:657

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `fotografia.intro · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'intro'

### no-publica: KeyError en build/build.py:331

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `fotografia.carrusel · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'carrusel'

### no-publica: KeyError en build/build.py:313

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `fotografia.bloques · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'bloques'

### no-publica: KeyError en build/build.py:203

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `fotografia.bloques[0].titulo · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'titulo'

### no-publica: AttributeError en build/build.py:313

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `fotografia.bloques[0].titulo_cursiva · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'replace'

### no-publica: KeyError en build/build.py:645

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `fotografia.bloques[0].proyectos · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'proyectos'

### no-publica: KeyError en build/build.py:639

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `fotografia.bloques[0].proyectos[0].titulo · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'titulo'

### no-publica: AttributeError en build/build.py:611

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `fotografia.bloques[0].proyectos[0].datos · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'split'

### no-publica: AttributeError en build/build.py:635

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `fotografia.bloques[0].proyectos[0].enlace · numero` (escribe solo un número (2026) y se guarda como número). Detalle: AttributeError: 'int' object has no attribute 'strip'

### no-publica: Faltan las páginas del fotolibro «…»: ejecuta python build/libros.py con su P

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `fotografia.bloques[0].proyectos[0].libro · numero` (escribe solo un número (2026) y se guarda como número). Detalle: Faltan las páginas del fotolibro «2026»: ejecuta python build/libros.py con su PDF.

### no-publica: Faltan las páginas del fotolibro «…»: ejecuta python build/libros.py con su PD

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: solo-espacios.
- Ejemplo: `fotografia.bloques[0].proyectos[0].libro · solo-espacios` (escribe solo espacios). Detalle: Faltan las páginas del fotolibro «   »: ejecuta python build/libros.py con su PDF.

### no-publica: KeyError en build/build.py:654

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `fotografia.actualidad · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'actualidad'

### no-publica: KeyError en build/build.py:333

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `carteleria.carrusel · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'carrusel'

### no-publica: TypeError en build/build.py:672

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: numero.
- Ejemplo: `carteleria.sueltos_etiqueta · numero` (escribe solo un número (2026) y se guarda como número). Detalle: TypeError: unsupported operand type(s) for +: 'int' and 'str'

### no-publica: KeyError en build/build.py:666

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: quitar-lista.
- Ejemplo: `carteleria.sueltos · quitar-lista` (borra todos los elementos (Pages CMS quita la lista del archivo)). Detalle: KeyError: 'sueltos'

### no-publica: KeyError en build/build.py:684

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `legal.titular · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'titular'

### no-publica: KeyError en build/build.py:681

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: vaciar.
- Ejemplo: `legal.actualizado · vaciar` (deja el campo vacío (Pages CMS lo borra del archivo)). Detalle: KeyError: 'actualizado'

### no-publica: ValueError en build/build.py:683

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: palabra-sin-espacios.
- Ejemplo: `legal.actualizado · palabra-sin-espacios` (pega un enlace largo sin espacios). Detalle: ValueError: invalid literal for int() with base 10: 'madridejos.es/exposiciones/2026/obra'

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

### se-sale: index.html en movil (a.link)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.instagram · codigo-html` (pega texto con código HTML). Detalle: 42px fuera de la pantalla

### se-sale: pintura.html en movil (a.link)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.instagram · codigo-html` (pega texto con código HTML). Detalle: 42px fuera de la pantalla

### se-sale: fotografia.html en movil (a.link)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.instagram · codigo-html` (pega texto con código HTML). Detalle: 42px fuera de la pantalla

### se-sale: carteleria.html en movil (a.link)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.instagram · codigo-html` (pega texto con código HTML). Detalle: 42px fuera de la pantalla

### se-sale: aviso-legal.html en movil (a.link)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: codigo-html.
- Ejemplo: `inicio.instagram · codigo-html` (pega texto con código HTML). Detalle: 42px fuera de la pantalla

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

### se-sale: fotografia.html en ordenador (img)

- Lo provocan 1 cambios, en 1 campos. Tipos de cambio: sesenta.
- Ejemplo: `fotografia.bloques · sesenta` (repite elementos hasta tener 60). Detalle: 27px fuera de la pantalla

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

- `inicio.frase`: obligatorio; guardar siempre como texto
- `inicio.sala[0].imagen`: no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `inicio.sala[0].titulo`: obligatorio; guardar siempre como texto
- `inicio.sala[0].ficha`: obligatorio; guardar siempre como texto
- `inicio.sala[0].alt`: guardar siempre como texto
- `inicio.foto_presentacion`: foto obligatoria; no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `inicio.foto_presentacion_alt`: guardar siempre como texto
- `inicio.titulo_presentacion`: obligatorio; guardar siempre como texto
- `inicio.titulo_presentacion_cursiva`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `inicio.presentacion`: obligatorio; guardar siempre como texto
- `inicio.trayectoria`: al menos 1 elemento
- `inicio.trayectoria[0].fecha`: obligatorio; guardar siempre como texto
- `inicio.trayectoria[0].texto`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `inicio.email`: obligatorio; guardar siempre como texto; no aceptar código HTML
- `inicio.telefono`: obligatorio; guardar siempre como texto
- `inicio.instagram`: obligatorio; guardar siempre como texto; no aceptar código HTML
- `inicio.lugar`: obligatorio; guardar siempre como texto
- `inicio.subtitulo_portada`: guardar siempre como texto
- `inicio.sala_etiqueta`: guardar siempre como texto
- `inicio.sala_titulo`: guardar siempre como texto
- `inicio.sala_titulo_cursiva`: guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `inicio.conoceme_etiqueta`: guardar siempre como texto
- `inicio.cierre_titulo`: guardar siempre como texto
- `inicio.cierre_titulo_cursiva`: guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `inicio.cierre_boton`: guardar siempre como texto
- `inicio.pie_frase`: guardar siempre como texto
- `inicio.seo_titulo`: guardar siempre como texto
- `inicio.seo_descripcion`: guardar siempre como texto
- `pintura.intro`: obligatorio; guardar siempre como texto
- `pintura.portada_imagen`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `pintura.portada_alt`: guardar siempre como texto
- `pintura.carrusel`: al menos 1 elemento
- `pintura.carrusel[0].imagen`: no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `pintura.carrusel[0].titulo`: obligatorio; guardar siempre como texto
- `pintura.carrusel[0].ficha`: obligatorio; guardar siempre como texto
- `pintura.carrusel[0].alt`: guardar siempre como texto
- `pintura.series`: al menos 1 elemento
- `pintura.series[0].id`: obligatorio; guardar siempre como texto; no aceptar código HTML
- `pintura.series[0].titulo`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `pintura.series[0].titulo_cursiva`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `pintura.series[0].texto`: guardar siempre como texto
- `pintura.series[0].obras`: al menos 1 elemento
- `pintura.series[0].obras[0].imagen`: no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `pintura.series[0].obras[0].titulo`: obligatorio; guardar siempre como texto
- `pintura.series[0].obras[0].ficha`: obligatorio; guardar siempre como texto
- `pintura.series[0].obras[0].alt`: guardar siempre como texto
- `pintura.actualidad_titulo`: guardar siempre como texto
- `pintura.actualidad_titulo_cursiva`: guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `pintura.seo_titulo`: guardar siempre como texto
- `pintura.seo_descripcion`: guardar siempre como texto
- `pintura.actualidad_intro`: guardar siempre como texto
- `pintura.actualidad`: al menos 1 elemento
- `pintura.actualidad[0].fecha`: obligatorio; guardar siempre como texto
- `pintura.actualidad[0].tipo`: obligatorio
- `pintura.actualidad[0].titulo`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `pintura.actualidad[0].lugar`: obligatorio; guardar siempre como texto
- `pintura.actualidad[0].enlace`: guardar siempre como texto
- `fotografia.intro`: obligatorio; guardar siempre como texto
- `fotografia.portada_imagen`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `fotografia.portada_alt`: guardar siempre como texto
- `fotografia.carrusel`: al menos 1 elemento
- `fotografia.carrusel[0].imagen`: no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `fotografia.carrusel[0].titulo`: obligatorio; guardar siempre como texto
- `fotografia.carrusel[0].ficha`: obligatorio; guardar siempre como texto
- `fotografia.carrusel[0].alt`: guardar siempre como texto
- `fotografia.bloques`: al menos 1 elemento; poner un máximo de elementos
- `fotografia.bloques[0].id`: guardar siempre como texto; no aceptar código HTML
- `fotografia.bloques[0].titulo`: obligatorio; guardar siempre como texto
- `fotografia.bloques[0].titulo_cursiva`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `fotografia.bloques[0].texto`: guardar siempre como texto
- `fotografia.bloques[0].proyectos`: al menos 1 elemento
- `fotografia.bloques[0].proyectos[0].id`: guardar siempre como texto; no aceptar código HTML
- `fotografia.bloques[0].proyectos[0].titulo`: obligatorio; guardar siempre como texto
- `fotografia.bloques[0].proyectos[0].tipo`: obligatorio; guardar siempre como texto
- `fotografia.bloques[0].proyectos[0].texto`: guardar siempre como texto
- `fotografia.bloques[0].proyectos[0].datos`: guardar siempre como texto
- `fotografia.bloques[0].proyectos[0].enlace`: guardar siempre como texto
- `fotografia.bloques[0].proyectos[0].libro`: guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML
- `fotografia.bloques[0].proyectos[0].fotos[0].imagen`: no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `fotografia.bloques[0].proyectos[0].fotos[0].titulo`: obligatorio; guardar siempre como texto
- `fotografia.bloques[0].proyectos[0].fotos[0].ficha`: obligatorio; guardar siempre como texto
- `fotografia.bloques[0].proyectos[0].fotos[0].alt`: guardar siempre como texto
- `fotografia.actualidad_titulo`: guardar siempre como texto
- `fotografia.actualidad_titulo_cursiva`: guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `fotografia.seo_titulo`: guardar siempre como texto
- `fotografia.seo_descripcion`: guardar siempre como texto
- `fotografia.actualidad_intro`: guardar siempre como texto
- `fotografia.actualidad`: al menos 1 elemento
- `fotografia.actualidad[0].fecha`: obligatorio; guardar siempre como texto
- `fotografia.actualidad[0].tipo`: obligatorio
- `fotografia.actualidad[0].titulo`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `fotografia.actualidad[0].lugar`: obligatorio; guardar siempre como texto
- `fotografia.actualidad[0].enlace`: guardar siempre como texto
- `carteleria.intro`: obligatorio; guardar siempre como texto
- `carteleria.portada_imagen`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `carteleria.portada_alt`: guardar siempre como texto
- `carteleria.carrusel`: al menos 1 elemento
- `carteleria.carrusel[0].imagen`: no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `carteleria.carrusel[0].titulo`: obligatorio; guardar siempre como texto
- `carteleria.carrusel[0].ficha`: obligatorio; guardar siempre como texto
- `carteleria.carrusel[0].alt`: guardar siempre como texto
- `carteleria.sueltos_etiqueta`: guardar siempre como texto
- `carteleria.sueltos_titulo`: guardar siempre como texto
- `carteleria.sueltos_titulo_cursiva`: guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `carteleria.sueltos_texto`: guardar siempre como texto
- `carteleria.sueltos`: al menos 1 elemento
- `carteleria.sueltos[0].imagen`: no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar una foto de unos 27 MB (como un original de cámara)
- `carteleria.sueltos[0].titulo`: obligatorio; guardar siempre como texto
- `carteleria.sueltos[0].ficha`: obligatorio; guardar siempre como texto
- `carteleria.sueltos[0].alt`: guardar siempre como texto
- `carteleria.actualidad_titulo`: guardar siempre como texto
- `carteleria.actualidad_titulo_cursiva`: guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `carteleria.seo_titulo`: guardar siempre como texto
- `carteleria.seo_descripcion`: guardar siempre como texto
- `carteleria.actualidad_intro`: guardar siempre como texto
- `carteleria.actualidad`: al menos 1 elemento
- `carteleria.actualidad[0].fecha`: obligatorio; guardar siempre como texto
- `carteleria.actualidad[0].tipo`: obligatorio
- `carteleria.actualidad[0].titulo`: obligatorio; guardar siempre como texto; cortar palabras largas o poner máximo de letras
- `carteleria.actualidad[0].lugar`: obligatorio; guardar siempre como texto
- `carteleria.actualidad[0].enlace`: guardar siempre como texto
- `legal.titular`: obligatorio; guardar siempre como texto
- `legal.nif`: guardar siempre como texto
- `legal.domicilio`: guardar siempre como texto
- `legal.actualizado`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; no aceptar código HTML; cortar palabras largas o poner máximo de letras
