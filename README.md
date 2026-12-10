# Cliente Torpe + Guardián

Trabajo de Fin de Máster en Ingeniería del Software.

Un sistema que evita que una web se rompa cuando el cliente la edita desde su panel:

1. **Cliente Torpe:** antes de entregar la web, prueba en una copia cientos de cambios raros (títulos larguísimos, campos vacíos, fotos enormes), encuentra qué la rompe y propone los límites del panel.
2. **Guardián:** una vez entregada, comprueba cada cambio del cliente antes de publicarlo y frena los que la rompen.

## Estado

Fase 0: prueba de la idea. Todavía no hay código.

## Reglas

- Nunca se prueba sobre webs publicadas: siempre en copias.
- Las copias van en `webs-de-prueba/`, que no se sube al repositorio.
