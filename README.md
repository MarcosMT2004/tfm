# Cliente Torpe + Guardián

Trabajo de Fin de Máster en Ingeniería del Software.

Un sistema que evita que una web se rompa cuando el cliente la edita desde su panel:

1. **Cliente Torpe:** antes de entregar la web, prueba en una copia cientos de cambios raros (títulos larguísimos, campos vacíos, fotos enormes), encuentra qué la rompe y propone los límites del panel.
2. **Guardián:** una vez entregada, comprueba cada cambio del cliente antes de publicarlo y frena los que la rompen.

## Estado

Hay Cliente Torpe y buscador de reglas (`src/cliente-torpe/`) y una primera versión del Guardián (`src/guardian/`).

## Cliente Torpe (versión de la fase 0)

```bash
npm install
npm run torpe -- --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-7f139da
```

- `--web`: cómo se genera y se prueba esa web (`webs/*.json`).
- `--copia`: carpeta con la copia de la web (dentro de `webs-de-prueba/`, que no se sube).
- `--trabajadores 4`: cuántas pruebas a la vez. `--solo texto`: solo los cambios cuyo nombre contenga ese texto.

Qué hace:

1. Genera la web sin tocar nada. Lo que ya falla así no cuenta.
2. Lee el panel (`.pages.yml`) y prepara cambios raros en cada campo: vaciarlo, guardarlo como `null` o como número, textos de 400 letras, enlaces sin espacios, código HTML, listas vacías o con 60 elementos, entradas a medias, fotos borradas, archivos que no son fotos, fotos cortadas, de 27 MB o de 14.000 × 14.000 píxeles.
3. Por cada cambio: deja la copia como estaba, aplica el cambio, genera la web y pasa el detector (`detector.ts`): ¿se para la publicación?, ¿hay un archivo de más de 25 MB?, ¿se enlaza algo que no existe?, ¿algo se sale de la pantalla en móvil u ordenador?, ¿se ve «undefined» o «None»?, ¿se ejecuta código pegado en un texto?
4. Escribe `resultados/<copia>/informe.md` con los fallos distintos y los límites que habría que poner en el panel.

| Archivo | Qué hace |
|---|---|
| `panel.ts` | Lee `.pages.yml` y saca los campos concretos que el cliente puede tocar |
| `mutaciones.ts` | Los cambios raros de cada tipo de campo |
| `imagenes.ts` | Genera las fotos raras sin librerías |
| `detector.ts` | Genera la web y busca fallos medibles |
| `informe.ts` | Agrupa por fallo y propone límites |
| `main.ts` | Lo junta todo y reparte las pruebas en varias copias a la vez |

## Reglas

- Nunca se prueba sobre webs publicadas: siempre en copias.
- Las copias van en `webs-de-prueba/`, que no se sube al repositorio.

## Guardián

Revisa un cambio del cliente **antes de publicarlo** y le explica, en palabras normales, si se puede
publicar y qué tiene que arreglar.

```bash
npm run guardian -- --web webs/ajat-mairie.json --antes <versión publicada> --despues <versión nueva> --informe aviso.md
```

1. Compara las dos versiones campo a campo, con los nombres que el cliente ve en el panel.
2. Comprobaciones rápidas de lo que el panel no puede impedir: foto que no existe o se borró, archivo
   que no es una foto, foto subida a medias, foto más pesada de lo permitido, decimales donde la web
   exige enteros.
3. Genera la web con el cambio y pasa el mismo detector que el Cliente Torpe. Solo cuenta lo que no
   fallaba ya en la versión publicada.
4. Escribe el aviso. Sale con código 1 si el cambio no se debe publicar.

Pruebas con cambios simulados en las copias de `webs-de-prueba/`: `npx tsx src/guardian/simular.ts`
(resultados en `resultados/guardian/`).

Para usarlo en una web real: `plantillas/guardian.yml` (GitHub Actions). El cliente trabaja en la rama
`contenido` desde Pages CMS, y el cambio solo pasa a `main` (y se publica) si el Guardián da el visto bueno.

## Preparar una web nueva

```bash
npm run preparar -- --copia webs-de-prueba/mi-web --nombre "Web de Ana" [--rapido]
```

Averigua cómo se genera la web (orden, carpeta de salida, límite del sitio donde se publica,
comprobaciones propias, si borra fotos al generarse), pasa el Cliente Torpe y el buscador de reglas,
y deja en `resultados/<carpeta>/instalar/` lo que hay que copiar en la web: `.guardian.json`, el flujo
del Guardián y el `.pages.yml` con las reglas propuestas, con un `LEEME.md` de pasos. Con `--rapido`
solo prepara la configuración y la plantilla, sin pruebas.
