# El Cliente Torpe contra un azar que conoce los tipos (24-12-2026)

Siete webs de la segunda tanda, las de trabajo. El azar sabe qué tipo de campo es cada uno, hace los mismos cambios que el
panel deja guardar (660 en total) y no tiene la lista de despistes. Media de 3 semillas, sumando las siete webs.

| | Cliente Torpe | Al azar |
|---|---|---|
| Cambios que el panel deja guardar | 660 | 660 |
| De ellos rompen algo | 122 | 107,9 |
| Fallos distintos | 74 | 41 |
| De ellos graves | 39 | 4 |

- En tres webs (MaratonaUnB, k1-tech y saheed-portfolio) empatan. La ventaja sale de las otras cuatro.
- En tres webs el azar encontró 10 fallos que el Cliente Torpe no vio, juntando sus 3 semillas: están al final de cada archivo.

Repetir: `npx tsx src/cliente-torpe/main.ts --web webs/<web>.json --copia webs-de-prueba/<web>` y después
`npx tsx src/cliente-torpe/azar.ts` con lo mismo, `--con-tipos` y `--semilla 1`, `2` y `3`.
