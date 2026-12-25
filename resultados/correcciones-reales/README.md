# Errores de verdad: lo que la gente publicó mal y arregló después (23-12-2026)

En las demás medidas los errores los hemos inventado nosotros. Estos no: salen del historial de webs públicas con Pages CMS.
Cada fila es un cambio pequeño de contenido cuyo autor escribió que arreglaba algo («fix typo», «broken link», «corrige el
título»). Al Guardián se le da el texto con el error como si se acabara de escribir. Cuenta como visto si dice algo que ya no
dice con el texto arreglado.

| Archivo | Qué es | Correcciones | Webs | Ve sin `raros.ts` | Ve con `raros.ts` |
|---|---|---|---|---|---|
| `miradas.json` | Con las que se escribió `src/guardian/raros.ts` | 152 | 38 | 1 | 6 |
| `guardadas.json` | Sin abrir hasta tener `raros.ts` terminado (tfm 7651e33) | 654 | 196 | 5 | **15 (2 %)** |
| `repetidas.json` | Las guardadas, otra vez, con la versión del 24-12 (tfm 9da2b71). Ya se habían visto; faltan 16 porque tres repositorios no se pudieron descargar enteros | 638 | 195 | | 17 (3 %) |

No se guardan los textos, solo la web, el commit, de qué iba el arreglo y qué dijo el Guardián.

Cómo leerlo:
- **Es solo la parte de texto.** No se genera ninguna web, así que no cuentan los enlaces rotos, las fotos que faltan ni lo que
  se sale de la pantalla, que es lo que mejor ve. No se puede comparar con las cifras de `resultados/webs-nuevas/`.
- Casi todo son datos que solo sabe el dueño (otra fecha, otro enlace, otro nombre) y faltas en inglés y otros idiomas. El
  diccionario del Guardián es el español.
- Bastantes no eran errores, sino retoques: el autor escribió «fix» al cambiar una cosa por otra.
- Casi ninguna está en español (unas 5), así que no dice cómo va con las faltas en español.

Repetirlo: `npx tsx src/estudio/correcciones.ts <lista de webs> <carpeta> --salida f.json`. La lista son las webs que salen en
los archivos. El reparto por grupos es automático y aproximado.
