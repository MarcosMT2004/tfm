// Idea 1 de la ronda 4: instalar y actualizar el Guardián en una web con un botón.
//
// Cada web lleva dentro una copia de la herramienta (.guardian/herramienta) para no necesitar tokens.
// Esa copia se queda vieja cuando la herramienta mejora. Aquí se calcula una «huella» de la herramienta
// (si cambia una letra del código, cambia la huella), se apunta en la web (.guardian/version.json) y se
// preparan los archivos para una pull request: la app nunca escribe directamente en la web; propone el
// cambio y Marcos lo acepta en GitHub.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/** Lo que se copia de la herramienta a cada web (lo mismo que copia «npm run preparar»). */
export const PARTES_HERRAMIENTA = ["src", "package.json", "package-lock.json", "tsconfig.json"];
export const CARPETA_HERRAMIENTA = ".guardian/herramienta/";
export const ARCHIVO_VERSION = ".guardian/version.json";

export interface VersionGuardian {
  huella: string;
  fecha: string; // día de la versión, para decirlo en palabras («de hace 3 días»)
}

/** Todos los archivos de la herramienta, con su ruta relativa (ordenados, para que la huella no dependa del orden del disco). */
export function archivosHerramienta(raiz = "."): Map<string, Buffer> {
  const salida = new Map<string, Buffer>();
  const meter = (ruta: string) => {
    const abs = join(raiz, ruta);
    if (!existsSync(abs)) return;
    if (statSync(abs).isDirectory()) for (const f of readdirSync(abs).sort()) meter(join(ruta, f));
    else salida.set(relative(".", ruta).split("\\").join("/"), readFileSync(abs));
  };
  for (const p of PARTES_HERRAMIENTA) meter(p);
  return salida;
}

/** 12 letras que cambian si cambia cualquier archivo de la herramienta. */
export function huellaHerramienta(raiz = "."): string {
  const h = createHash("sha256");
  for (const [ruta, datos] of [...archivosHerramienta(raiz)].sort(([a], [b]) => a.localeCompare(b))) h.update(ruta).update("\0").update(datos).update("\0");
  return h.digest("hex").slice(0, 12);
}

/** La versión de la herramienta de este ordenador. La fecha es la del último commit (o hoy, sin git). */
export function versionLocal(raiz = "."): VersionGuardian {
  let fecha = new Date().toISOString().slice(0, 10);
  try {
    fecha = execFileSync("git", ["log", "-1", "--format=%cs"], { cwd: raiz, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim() || fecha;
  } catch {
    /* sin git: se queda la de hoy */
  }
  return { huella: huellaHerramienta(raiz), fecha };
}

/** ¿La web tiene la misma herramienta que este ordenador? Sin versión apuntada = instalada antes de existir esto = vieja. */
export function versionAlDia(enLaWeb: VersionGuardian | undefined, huellaLocal: string): boolean {
  return !!enLaWeb && enLaWeb.huella === huellaLocal;
}

/**
 * La plantilla nueva del Guardián, con lo que ya tenía puesto la web (su flujo de publicar y los paquetes
 * de Python que «preparar» averiguó). Así actualizar no estropea lo que se ajustó al instalar.
 */
export function ajustarFlujo(plantilla: string, actual: string): string {
  let salida = plantilla;
  for (const clave of ["FLUJO_PUBLICAR", "PIP_PAQUETES"]) {
    const valor = actual.match(new RegExp(`^\\s*${clave}:\\s*"([^"]*)"`, "m"))?.[1];
    if (valor) salida = salida.replace(new RegExp(`(^\\s*${clave}:\\s*)""`, "m"), `$1"${valor}"`);
  }
  return salida;
}

/** Una entrada del árbol de Git que se manda a GitHub: con contenido (poner) o con sha null (borrar). */
export interface EntradaArbol {
  path: string;
  mode: "100644";
  type: "blob";
  sha?: string | null;
  datos?: Buffer;
}

/** Lo que hay que mandar: todos los archivos nuevos, y borrar los de la copia vieja de la herramienta que ya no existen. */
export function entradasDelArbol(nuevos: Map<string, Buffer>, remotos: string[], prefijoQueSeRenueva: string): EntradaArbol[] {
  const poner: EntradaArbol[] = [...nuevos].map(([path, datos]) => ({ path, mode: "100644", type: "blob", datos }));
  const borrar: EntradaArbol[] = remotos.filter((r) => r.startsWith(prefijoQueSeRenueva) && !nuevos.has(r)).map((path) => ({ path, mode: "100644", type: "blob", sha: null }));
  return [...poner, ...borrar];
}

/** Los archivos de la herramienta tal como van dentro de la web, más su versión. */
export function herramientaParaLaWeb(raiz = "."): Map<string, Buffer> {
  const salida = new Map<string, Buffer>();
  for (const [ruta, datos] of archivosHerramienta(raiz)) salida.set(CARPETA_HERRAMIENTA + ruta, datos);
  salida.set(ARCHIVO_VERSION, Buffer.from(JSON.stringify(versionLocal(raiz), null, 2) + "\n"));
  return salida;
}

/**
 * Archivos para instalar el Guardián por primera vez: lo que dejó «preparar» en resultados/<web>/instalar
 * (sin el panel propuesto: eso se decide aparte, regla a regla), la herramienta de ahora y «deshacer».
 */
export function archivosParaInstalar(carpetaInstalar: string, raiz = ".", conPanel = false): Map<string, Buffer> {
  const salida = new Map<string, Buffer>();
  // si la web no tenía panel, va el que se creó con sus datos (idea 6), ya con las reglas
  if (conPanel && existsSync(join(carpetaInstalar, ".pages.yml"))) salida.set(".pages.yml", readFileSync(join(carpetaInstalar, ".pages.yml")));
  for (const f of [".guardian.json", ".github/workflows/guardian.yml"]) if (existsSync(join(carpetaInstalar, f))) salida.set(f, readFileSync(join(carpetaInstalar, f)));
  salida.set(".github/workflows/deshacer.yml", readFileSync(join(raiz, "plantillas/deshacer.yml")));
  for (const [r, d] of herramientaParaLaWeb(raiz)) salida.set(r, d);
  return salida;
}

/** Archivos para poner al día una web que ya tiene el Guardián: herramienta, flujo (con sus ajustes) y «deshacer». */
export function archivosParaActualizar(flujoActual: string, raiz = "."): Map<string, Buffer> {
  const salida = herramientaParaLaWeb(raiz);
  salida.set(".github/workflows/guardian.yml", Buffer.from(ajustarFlujo(readFileSync(join(raiz, "plantillas/guardian.yml"), "utf-8"), flujoActual)));
  salida.set(".github/workflows/deshacer.yml", readFileSync(join(raiz, "plantillas/deshacer.yml")));
  return salida;
}
