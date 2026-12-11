---
name: obsidian-tfm
description: Usar al empezar y al terminar cualquier tarea del TFM de Marcos (Cliente Torpe + Guardián). Lee su Obsidian antes de trabajar y apunta allí lo hecho (Pendiente, Historial, Diario, Cómo está hecha) con commits a su nombre.
---

# Obsidian del TFM

El Obsidian de Marcos (repositorio `MarcosMT2004/MarcosMarinT`) es la fuente de verdad del TFM. El
código está en `MarcosMT2004/tfm`. Háblale en español y sencillo.

## Al empezar

1. **Encuentra el vault.** En la nube suele estar clonado junto a tfm (`../MarcosMarinT`); si no está,
   `gh repo clone MarcosMT2004/MarcosMarinT`. En el sobremesa: `M:\Obsidian\Negocio IA\Negocio IA`
   (antes, `sincronizar.ps1`). Si no hay acceso, díselo a Marcos y **para**.
2. **Actualízalo:** `git checkout main && git pull` (los clones de la nube a veces vienen sin rama).
3. **Lee**, enteras:
   - `Cómo trabajamos.md` (sobre todo «Errores a no repetir»)
   - `Proyectos/TFM/TFM.md` y `Proyectos/TFM/TFM - Pendiente.md`
   - `Proyectos/TFM/Diseño/TFM - Plan.md`, `TFM - Cómo está hecha.md`, `TFM - App del Guardián.md`
   - Las últimas entradas de `Proyectos/TFM/Seguimiento/TFM - Diario.md` (`tail -80`)
4. **Configura git** en cada clon nuevo, antes del primer commit: `git config user.name` y
   `git config user.email` con los datos de Marcos que salen en `git log` (nunca «Claude»).
5. **Antes de tocar nada, dile a Marcos en una línea** qué has leído (todas las notas de arriba) y qué skill vas a usar (ver la tabla de `CLAUDE.md`).

## Al terminar

1. **Comprueba:** `npm run typecheck` y `npm test` en tfm. Si falla algo, dilo con la salida.
2. **Apunta en el Obsidian** (en `Proyectos/TFM/`), actualizando `actualizado:` en la cabecera:
   - `TFM - Pendiente.md`: tacha lo hecho (`[x]` y fecha), añade lo nuevo, y una línea
     `📈 AAAA-MM-DD: …` en la tarea con avance.
   - `Seguimiento/TFM - Historial.md`: una línea `- AAAA-MM-DD: …`.
   - `Seguimiento/TFM - Diario.md`: sección `## AAAA-MM-DD · Título` con **por qué**, **cómo**,
     **resultado** (con cifras) y **para la memoria** (qué capítulo).
   - `Diseño/TFM - Cómo está hecha.md`: cada decisión como `**AAAA-MM-DD · Título:** qué y por qué`,
     con lo que Marcos quiso decir, sin resumirlo a lo genérico.
   - `Cómo trabajamos.md`: lo que aprendas de Marcos o de un error, en su tabla.
3. **Sube** con commit y push a `main` en los dos repositorios. Comprueba el autor con `git log -1`.
   Sin mencionar a Claude en el mensaje.

## No hacer

- No guardar datos personales (teléfonos, correos, direcciones de clientes) en el Obsidian.
- No crear documentos de memoria, planteamiento o estado del arte: solo las notas de arriba.
- No pisar notas: lee la versión más reciente justo antes de editar (otros hilos escriben a la vez).
- Notas nuevas siempre con nombre `TFM - …` y en su subcarpeta (ver el mapa en `TFM.md`).
