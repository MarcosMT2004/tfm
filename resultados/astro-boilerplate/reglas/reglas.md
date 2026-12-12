# Reglas propuestas para el panel · astro-boilerplate

- Reglas nuevas para `.pages.yml`: **3** (0 del esquema de la web, 0 de su comprobador propio, 2 de las pruebas)
- Cosas que el panel no puede impedir: **1** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `(todo el panel)` | conservar al guardar lo que el panel no muestra (`settings.content.merge`) | al guardar, Pages CMS borra lo que el panel no describe: Business Config › lang | datos de la web |
| `business.contact` | obligatorio | si se vacía el bloque entero, la publicación se cae | prueba |
| `business.contact.tel` | obligatorio | si se vacía el bloque entero, la publicación se cae | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `Business Config › lang` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
