// ¿Ha cambiado el código desde que se abrió la app? (12-12-2026)
// La app lee el CSS y el JS del disco en cada visita, pero el HTML lo genera el proceso que se
// arrancó con `npm run app`. Si se hace `git pull` con la app abierta, se mezcla HTML viejo con
// CSS nuevo y la pantalla puede verse rota (le pasó a Marcos: el menú dejó de quedarse fijo).
// Por eso, si algún .ts ha cambiado después de arrancar, la app pide que se reinicie.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** Fecha del .ts más nuevo dentro de `dir` (en milisegundos). */
function masNuevo(dir: string): number {
  let max = 0;
  for (const e of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (e.isFile() && e.name.endsWith(".ts")) max = Math.max(max, statSync(join(e.parentPath, e.name)).mtimeMs);
  }
  return max;
}

/**
 * Devuelve una función que dice si el código de `dir` ha cambiado desde ahora.
 * Mira el disco como mucho una vez cada `cada` milisegundos, para no ir más lenta.
 */
export function vigilarCodigo(dir: string, cada = 10_000): () => boolean {
  const alArrancar = masNuevo(dir);
  let ultima = 0;
  let cambiado = false;
  return () => {
    if (!cambiado && Date.now() - ultima >= cada) {
      ultima = Date.now();
      cambiado = masNuevo(dir) > alArrancar;
    }
    return cambiado;
  };
}

/** Aviso arriba de la pantalla (mismo estilo que «Datos de GitHub de hace…»). */
export function lineaReiniciar(): string {
  return `<p class="edad-datos edad-reiniciar" role="status"><strong>Hay una versión nueva de la app.</strong> Para verla bien, ciérrala y ábrela otra vez: en Windows, con <code>abrir-guardian.cmd -Reiniciar</code>; si no, con <code>npm run app</code>.</p>`;
}
