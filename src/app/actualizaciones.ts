// Mejora 6 de la ronda 6 (2026-12-16): actualizaciones de la web probadas solas.
//
// Las webs envejecen: versiones de las acciones de GitHub (actions/checkout@v4…), de Node o de paquetes. Un
// día GitHub retira algo viejo y la publicación deja de funcionar sin que nadie haya tocado nada. Dependabot
// (de GitHub, gratis) abre cada mes una propuesta con lo que se ha quedado viejo. Esa propuesta pasa por el
// «Guardián al revés» (flujo «Revisar mi cambio»), como cualquier cambio de código de Marcos, y el flujo
// «Actualizaciones» la une sola si no rompe nada. Lo que toca los flujos de GitHub no se puede unir con el
// token de la propia ejecución (GitHub no lo deja): queda en «Pendiente» para aceptarla con un clic.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ajustarFlujo } from "./instalar.js";

/**
 * El .github/dependabot.yml de una web, según lo que usa (lista de archivos de la raíz). Siempre las acciones
 * de GitHub; npm y pip solo si la web tiene package.json o requirements.txt en la raíz. Las propuestas van a
 * «main» (el código), no a «contenido», que es la rama principal para que Pages CMS guarde allí.
 */
export function configDependabot(archivos: string[]): string {
  const raiz = new Set(archivos);
  const tipos = ["github-actions", ...(raiz.has("package.json") ? ["npm"] : []), ...(raiz.has("requirements.txt") ? ["pip"] : [])];
  const l = [
    "# Dependabot (ronda 6, mejora 6 del TFM): una propuesta al mes con lo que se ha quedado viejo.",
    "# La prueba el flujo «Revisar mi cambio» y, si no rompe nada, el flujo «Actualizaciones» la une sola.",
    "version: 2",
    "updates:",
  ];
  for (const t of tipos)
    l.push(`  - package-ecosystem: ${t}`, `    directory: "/"`, `    target-branch: main`, `    schedule:`, `      interval: monthly`, `    groups:`, `      todo:`, `        patterns: ["*"]`);
  return l.join("\n") + "\n";
}

/** Los flujos de la ronda 6 que se ponen en cada web: informe del mes, actualizaciones y dependabot.yml. */
export function flujosExtra(archivosRaiz: string[], flujoGuardian: string, raiz = ".", informeActual = ""): Map<string, Buffer> {
  const salida = new Map<string, Buffer>();
  salida.set(".github/workflows/informe-mes.yml", Buffer.from(ajustarFlujo(readFileSync(join(raiz, "plantillas/informe-mes.yml"), "utf-8"), informeActual)));
  salida.set(".github/workflows/actualizaciones.yml", Buffer.from(ajustarFlujo(readFileSync(join(raiz, "plantillas/actualizaciones.yml"), "utf-8"), flujoGuardian)));
  salida.set(".github/dependabot.yml", Buffer.from(configDependabot(archivosRaiz)));
  return salida;
}
