# Cliente Torpe · SocialTech · SocialTech

- Fecha: 2026-12-12 13:30 (UTC)
- Campos del panel probados: 33
- Cambios raros probados: 280 (176 realistas con Pages CMS)
- Cambios que rompen algo: **122** (25 realistas)
- Cambios que paran la publicación entera: **4**
- Fallos distintos (firmas): **5** → frenado: 1, no-publica: 2, se-sale: 2
- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **38**
- Tiempo: 4.7 min
- De ellos, con cambios que el panel deja guardar (realistas): **21**

## Fallos por causa, solo realistas

| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |
|---|---|---|---|
| number · decimal → frenado | 2 | `como-descartar.ordem · decimal` | frenado: … |
| image · foto-borrada → no-publica | 2 | `ciclo[0].imagem · foto-borrada` | no-publica: … |
| image · sube-no-es-imagen → no-publica | 2 | `ciclo[0].imagem · sube-no-es-imagen` | no-publica: http… |
| string · vaciar → frenado | 2 | `ciclo[0].descricaoImagem · vaciar` | frenado: … |
| image · foto-borrada → frenado | 1 | `como-descartar.imagem · foto-borrada` | frenado: … |
| image · sube-no-es-imagen → frenado | 1 | `como-descartar.imagem · sube-no-es-imagen` | frenado: … |
| image · sube-cortada → frenado | 1 | `como-descartar.imagem · sube-cortada` | frenado: … |
| image · sube-pesada → frenado | 1 | `como-descartar.imagem · sube-pesada` | frenado: … |
| image · sube-gigante → frenado | 1 | `como-descartar.imagem · sube-gigante` | frenado: … |
| image · sube-transparente → frenado | 1 | `como-descartar.imagem · sube-transparente` | frenado: … |
| image · sube-alargada → frenado | 1 | `como-descartar.imagem · sube-alargada` | frenado: … |
| image · sube-vertical → frenado | 1 | `como-descartar.imagem · sube-vertical` | frenado: … |
| string · correo-largo → se-sale | 1 | `links[0].nome · correo-largo` | se-sale: index.html en movil (a) |
| string · pegado-de-word → se-sale | 1 | `links[0].nome · pegado-de-word` | se-sale: index.html en movil (a) |
| string · solo-espacios → frenado | 1 | `links[0].endereco · solo-espacios` | frenado: … |
| string · larguisimo → frenado | 1 | `links[0].endereco · larguisimo` | frenado: … |
| string · correo-largo → frenado | 1 | `links[0].endereco · correo-largo` | frenado: … |
| string · codigo-html → frenado | 1 | `links[0].endereco · codigo-html` | frenado: … |
| string · pegado-de-word → frenado | 1 | `links[0].endereco · pegado-de-word` | frenado: … |
| string · solo-invisible → frenado | 1 | `links[0].endereco · solo-invisible` | frenado: … |
| number · enorme → frenado | 1 | `quiz[0].correta · enorme` | frenado: … |

## Fallos por causa (todos)

| Tipo de campo · cambio → qué se rompe | Campos afectados |
|---|---|
| string · numero → frenado | 13 |
| string · solo-espacios → frenado | 13 |
| string · nulo → frenado | 11 |
| string · vaciar → frenado | 11 |
| text · numero → frenado | 9 |
| text · solo-espacios → frenado | 9 |
| text · vaciar → frenado | 7 |
| text · nulo → frenado | 7 |
| number · texto → frenado | 2 |
| number · vaciar → frenado | 2 |
| number · decimal → frenado | 2 |
| select · vaciar → frenado | 2 |
| select · opcion-rara → frenado | 2 |
| string · larguisimo → frenado | 2 |
| string · correo-largo → frenado | 2 |
| string · codigo-html → frenado | 2 |
| string · pegado-de-word → frenado | 2 |
| string · solo-invisible → frenado | 2 |
| image · foto-borrada → no-publica | 2 |
| image · sube-no-es-imagen → no-publica | 2 |
| boolean · texto → frenado | 1 |
| image · foto-borrada → frenado | 1 |
| image · sube-no-es-imagen → frenado | 1 |
| image · sube-cortada → frenado | 1 |
| image · sube-pesada → frenado | 1 |
| image · sube-gigante → frenado | 1 |
| image · sube-transparente → frenado | 1 |
| image · sube-alargada → frenado | 1 |
| image · sube-vertical → frenado | 1 |
| string · correo-largo → se-sale | 1 |
| string · pegado-de-word → se-sale | 1 |
| date · vaciar → frenado | 1 |
| date · fecha-texto → frenado | 1 |
| string[] · quitar-lista → frenado | 1 |
| string[] · valor-raro → frenado | 1 |
| string[] · sesenta → frenado | 1 |
| number · negativo → frenado | 1 |
| number · enorme → frenado | 1 |

## Avisos que ya estaban sin tocar nada (no se cuentan)

- recurso-roto: index.html enlaza un archivo que no existe (index.html → SocialTech/favicon.svg)
- recurso-roto: 404.html enlaza un archivo que no existe (404.html → SocialTech/favicon.svg)
- se-sale: index.html en movil (img) (338px fuera de la pantalla · index.html · «foto /SocialTech/_astro/lixeira-verde.CRjbkTD9_2pABHP.webp»)

## Fallos distintos

### frenado: …

- Lo provocan 116 cambios, en 30 campos. Tipos de cambio: nulo, vaciar, numero, solo-espacios, texto, decimal, foto-borrada, sube-no-es-imagen, sube-cortada, sube-pesada, sube-gigante, sube-transparente, sube-alargada, sube-vertical, opcion-rara, larguisimo, correo-largo, codigo-html, pegado-de-word, solo-invisible, fecha-texto, quitar-lista, valor-raro, sesenta, negativo, enorme.
- Ejemplo: `como-descartar.titulo · nulo` (el campo queda guardado como «null»). Detalle:   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/SocialTech/trabajo-1/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/SocialTech/trabajo-1/node_modules/astro/dist/content/loaders/glob.js:231:6)
- Campos: `como-descartar.titulo`, `como-descartar.ordem`, `como-descartar.publicada`, `como-descartar.imagem`, `como-descartar.descricaoImagem`, `links[0].nome`, `links[0].tipo`, `links[0].endereco`, `ciclo[0].nome`, `ciclo[0].descricao`, `ciclo[0].descricaoImagem`, `guia[0].nome`…

### no-publica: …

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: foto-borrada.
- Ejemplo: `ciclo[0].imagem · foto-borrada` (el archivo se ha borrado del panel pero sigue puesto). Detalle:   Stack trace:     at PluginContextImpl.handler (file:///home/user/tfm/resultados/tmp/SocialTech/trabajo-1/node_modules/astro/dist/content/vite-plugin-content-assets.js:34:13)     at async plugin.<computed> (file:///home/user/tfm/resultados/tmp/SocialTech/trabajo-1/node_modules/rolldown/dist/shared/
- Campos: `ciclo[0].imagem`, `ponto-coleta.imagem`

### no-publica: http…

- Lo provocan 2 cambios, en 2 campos. Tipos de cambio: sube-no-es-imagen.
- Ejemplo: `ciclo[0].imagem · sube-no-es-imagen` (sube un archivo de texto con nombre de foto). Detalle:     at imageMetadata (file:///home/user/tfm/resultados/tmp/SocialTech/trabajo-1/node_modules/astro/dist/assets/utils/metadata.js:16:9)     at async LoadPluginContextImpl.handler (file:///home/user/tfm/resultados/tmp/SocialTech/trabajo-1/node_modules/astro/dist/assets/vite-plugin-assets.js:250:28)   
- Campos: `ciclo[0].imagem`, `ponto-coleta.imagem`

### se-sale: index.html en movil (a)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `links[0].nome · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 181px fuera de la pantalla · index.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en li a deja de salirse.

### se-sale: 404.html en movil (a)

- Lo provocan 2 cambios, en 1 campos. Tipos de cambio: correo-largo, pegado-de-word.
- Ejemplo: `links[0].nome · correo-largo` (pega un correo electrónico largo (no se puede partir)). Detalle: 181px fuera de la pantalla · 404.html · «informacion.asociacion.productores@federaciondeasociacionesdeproductores.org»
- En el CSS: ninguna regla lo evita; con «overflow-wrap: anywhere;» en li a deja de salirse.

## Límites que habría que poner en el panel (propuesta automática)

- `como-descartar.titulo`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `como-descartar.ordem`: solo números; obligatorio; decimal
- `como-descartar.publicada`: solo números
- `como-descartar.imagem`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto; no aceptar una foto que se subió a medias (le falta el final); no aceptar una foto de unos 27 MB (como un original de cámara); no aceptar una foto de 14.000 × 14.000 píxeles; no aceptar un PNG con fondo transparente; no aceptar una foto muy estrecha y alta (60 × 3000); no aceptar una foto vertical de móvil (900 × 1600) donde la web espera una apaisada
- `como-descartar.descricaoImagem`: guardar siempre como texto; no aceptar solo espacios
- `links[0].nome`: obligatorio; guardar siempre como texto; no aceptar solo espacios; cortar palabras largas o poner máximo de letras; pegado-de-word
- `links[0].tipo`: obligatorio; solo opciones de la lista
- `links[0].endereco`: obligatorio; guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word; solo-invisible
- `ciclo[0].nome`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `ciclo[0].descricao`: guardar siempre como texto; no aceptar solo espacios
- `ciclo[0].imagem`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `ciclo[0].descricaoImagem`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `guia[0].nome`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `guia[0].classificacao`: obligatorio; solo opciones de la lista
- `guia[0].motivo`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `ponto-coleta.local`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `ponto-coleta.comoReconhecer`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `ponto-coleta.atualizadoEm`: obligatorio; fecha-texto
- `ponto-coleta.imagem`: no dejar borrar fotos en uso; no aceptar un archivo de texto con nombre de foto
- `ponto-coleta.descricaoImagem`: obligatorio; no aceptar solo espacios; guardar siempre como texto
- `avaliacao.texto`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `avaliacao.endereco`: guardar siempre como texto; no aceptar solo espacios; poner un máximo de letras; cortar palabras largas o poner máximo de letras; no aceptar código HTML; pegado-de-word; solo-invisible
- `impacto[0].numero`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `impacto[0].descricao`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `impacto[0].fonte`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `guia-orientacao.naoListado`: guardar siempre como texto; no aceptar solo espacios
- `quiz[0].pergunta`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `quiz[0].alternativas`: al menos 1 elemento; solo números; poner un máximo de elementos
- `quiz[0].correta`: obligatorio; solo números; negativo; enorme; decimal
- `quiz[0].explicacao`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `duvidas[0].pergunta`: obligatorio; guardar siempre como texto; no aceptar solo espacios
- `duvidas[0].resposta`: obligatorio; guardar siempre como texto; no aceptar solo espacios
