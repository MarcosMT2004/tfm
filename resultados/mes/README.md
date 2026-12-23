# Un mes usando el Guardián (simulado)

**Es una simulación.** La web («Mesón La Encina»), los cambios y los tres clientes son inventados. No dice cómo se
comporta una persona de verdad; dice qué hace el sistema cuando los cambios se encadenan durante un mes.

- **40 cambios** en noviembre de 2026 sobre la misma web, escritos antes de probar nada (`src/estudio/mes-guion.ts`): 39 del
  cliente (27 buenos, 7 despistes y 5 que rompen la web) y 1 de Marcos.
- **Tres clientes** con el mismo guion. Solo cambia lo que hacen cuando algo se frena: el *atento* lo arregla a la media
  hora; el del *botón* pulsa «Deshacer mi último cambio»; el *despistado* no hace caso hasta el tercer cambio frenado.
- Se ejecutan el Guardián de verdad y los mismos pasos de `plantillas/guardian.yml` y `deshacer.yml` sobre repositorios de
  Git, con el reloj puesto en noviembre. Lo único que no se usa es GitHub ni el envío de correos.

`antes/` es la versión tfm 17b02c4 y `con-arreglos/`, la misma prueba con los fallos corregidos. Cada carpeta tiene su
`tabla.md` y, por cliente, lo que pasó en cada revisión.

| | Atento | Botón | Despistado |
|---|---|---|---|
| Cambios que rompen la web, frenados | 5 de 5, igual | 5 de 5, igual | 5 de 5, igual |
| Despistes vistos | 7 de 7, igual | 7 de 7, igual | 6 → 7 de 7 |
| Cambios buenos que se pierden al deshacer | 0, igual | 3 → 0 | 9 → 8 |
| Correos al cliente | 14 → 13 | 19 → 13 | 38 → 33 |
| Correos que repiten el mismo problema | 0, igual | 5 → 0 | 25 → 22 |
| Frenados que dice el informe del mes (son 7) | 7, igual | 12 → 7 | 33 → 7 |

## Límites
- Los fallos se corrigieron mirando este mismo mes, así que la segunda pasada comprueba los arreglos; no es una medida nueva.
- El despistado pierde 8 cambios buenos porque pulsa el botón varias veces sin leer. El correo ahora avisa de eso, pero la
  simulación no puede decir si una persona haría caso.

## Repetirlo
```bash
npx tsx src/estudio/mes.ts --salida resultados/mes/con-arreglos          # unos 12 minutos
npx tsx src/estudio/mes-resumen.ts --salida resultados/mes/con-arreglos  # la tabla
```
