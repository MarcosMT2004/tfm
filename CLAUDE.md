# TFM de Marcos: Cliente Torpe + Guardián

TFM del Máster en Ingeniería del Software. Evita que una web se rompa cuando el cliente la edita
desde su panel (Pages CMS). **Cliente Torpe** prueba en una copia cambios raros del panel y propone
reglas; el **Guardián** revisa cada cambio del cliente en GitHub Actions antes de publicarlo. Una app
web (`src/app/`) lo maneja todo sin terminal. TypeScript + Playwright + GitHub Actions; sin IA al
funcionar; nada de WordPress. Más en `README.md`.

```bash
npm install
npm run app        # app del Guardián en http://localhost:4321 (en la nube: NODE_USE_ENV_PROXY=1)
npm test           # pruebas
npm run typecheck  # tipos
```

## Al empezar (siempre, aunque no te lo pida)
1. Actualiza el Obsidian (repositorio `MarcosMT2004/MarcosMarinT`; en la nube suele estar en
   `../MarcosMarinT`): `git checkout main && git pull`. En el sobremesa, el vault está en
   `M:\Obsidian\Negocio IA\Negocio IA` (antes, `sincronizar.ps1`).
2. Lee **todas** estas notas, no solo algunas: `Cómo trabajamos.md` y, en `Proyectos/TFM/`: `TFM.md`, `TFM - Pendiente.md`,
   `Diseño/TFM - Plan.md`, `Diseño/TFM - Cómo está hecha.md`, `Diseño/TFM - App del Guardián.md`
   y lo último de `Seguimiento/TFM - Diario.md`.
3. **Antes de tocar nada**, manda a Marcos un mensaje de una línea con qué has leído y qué skill vas
   a usar (no lo dejes para el final).

Si no puedes leer el Obsidian, díselo y para.

## Qué skill usar
| Caso | Skill |
|---|---|
| Empezar y terminar cualquier tarea (Obsidian) | `obsidian-tfm` |
| Diseñar o decidir algo nuevo antes de programar | `brainstorming` |
| Escribir código nuevo o cambiar el que hay | `test-driven-development` |
| Pruebas con navegador (Playwright) | `e2e-testing` |
| Un fallo, una prueba que no pasa, algo raro | `systematic-debugging` |
| Redactar la memoria (solo cuando Marcos lo diga) | `humanizer` (con su estilo del TFG) |

Si una skill no aparece, dilo en vez de hacer como si la usaras.

## Al terminar
1. `npm run typecheck` y `npm test` en verde. Si algo no pasa, se dice con la salida; nada se da por
   hecho sin comprobarlo.
2. En el Obsidian: `TFM - Pendiente` (tachar o añadir), `TFM - Historial` (una línea con fecha) y
   `TFM - Diario` (qué, por qué, resultado y capítulo de la memoria). Las decisiones, con su porqué y
   fecha, en `TFM - Cómo está hecha`. Lo que aprendas de Marcos o de un error, en `Cómo trabajamos.md`.
3. Commit y push a `main` en los dos repositorios.

## Reglas
- Háblale a Marcos en español y sencillo, sin tecnicismos innecesarios.
- Commits solo a su nombre (MarcosMT2004), sin mencionar a Claude ni poner «Co-Authored-By». En cada
  clon nuevo, antes del primer commit: `git config user.name` y `user.email` con sus datos (los que
  salen en `git log`), y comprueba el autor con `git log -1`.
- Nunca probar en webs publicadas de clientes: solo en copias dentro de `webs-de-prueba/` (no se sube).
  `WebVictorCorts` es solo lectura.
- No subir claves ni tokens (`datos/token-github.txt`, `.env` están en `.gitignore`).
- No guardar datos personales (teléfonos, correos de clientes…) en el Obsidian.
- Todo el código lo tiene que poder explicar ante el tribunal: simple, comentado donde haga falta y
  sin dependencias que no hagan falta.
- No redactar la memoria del TFM hasta que Marcos lo pida.

## Diseño de la app
Sigue `src/app/DESIGN.md` (si cambia el diseño, primero ese archivo). Minimalista, serio y fácil de
entender; letras Bricolage Grotesque (títulos y cifras), Figtree (texto) y Geist Mono (código); iconos propios hechos con el arco del logo (`src/app/iconos.ts`); animaciones sutiles en los clics; el logo no se cambia.
