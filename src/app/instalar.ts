// Idea 1 de la ronda 4: instalar y actualizar el Guardián en una web con un botón.
//
// Cada web lleva dentro una copia de la herramienta (.guardian/herramienta) para no necesitar tokens.
// Esa copia se queda vieja cuando la herramienta mejora. Aquí se calcula una «huella» de la herramienta
// (si cambia una letra del código, cambia la huella), se apunta en la web (.guardian/version.json) y se
// preparan los archivos para una pull request: la app nunca escribe directamente en la web; propone el
// cambio y Marcos lo acepta en GitHub.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";

/**
 * Lo que se copia de la herramienta a cada web: el Guardián (ENTRADA_GUARDIAN), el Guardián al revés
 * (ENTRADA_MI_CAMBIO, que revisa los cambios de código de Marcos) y todo lo que importan, más lo
 * necesario para instalarlo. Ni la app ni las pruebas: así un cambio en una pantalla no deja «viejo» al
 * Guardián de las webs, y las webs de los clientes no llevan archivos que no usan.
 */
const ENTRADA_GUARDIAN = "src/guardian/main.ts";
const ENTRADA_MI_CAMBIO = "src/guardian/mi-cambio.ts";
// ronda 6, mejora 4: el informe del mes (flujo informe-mes.yml) corre también con la copia de la web, con sus letras
const ENTRADA_INFORME = "src/app/informe-mes.ts";
const PARTES_HERRAMIENTA = ["package.json", "package-lock.json", "tsconfig.json", "src/app/estatico/icono.svg", "src/app/estatico/fuentes/figtree.woff2", "src/app/estatico/fuentes/bricolage-grotesque.woff2", "src/app/estatico/fuentes/LICENSE-OFL-figtree.txt", "src/app/estatico/fuentes/LICENSE-OFL-bricolage-grotesque.txt"];
export const CARPETA_HERRAMIENTA = ".guardian/herramienta/";
export const ARCHIVO_VERSION = ".guardian/version.json";

export interface VersionGuardian {
  huella: string;
  fecha: string; // día de la versión, para decirlo en palabras («de hace 3 días»)
}

/** Los archivos .ts que necesita `entrada`: ella y lo que importa, siguiendo los import relativos («./x.js» es x.ts). */
export function dependencias(entrada: string, raiz = "."): string[] {
  const vistos = new Set<string>();
  const pendientes = [entrada];
  while (pendientes.length) {
    const ruta = pendientes.pop()!;
    if (vistos.has(ruta) || !existsSync(join(raiz, ruta))) continue;
    vistos.add(ruta);
    const codigo = readFileSync(join(raiz, ruta), "utf-8");
    // import … from "./x.js", import "./x.js", import("./x.js") y export … from "./x.js"
    for (const m of codigo.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g))
      pendientes.push(posix.normalize(posix.join(posix.dirname(ruta), m[1].replace(/\.js$/, ".ts"))));
  }
  return [...vistos].sort();
}

/** Todos los archivos de la herramienta que van a la web, con su ruta relativa (ordenados, para que la huella no dependa del orden del disco). */
export function archivosHerramienta(raiz = "."): Map<string, Buffer> {
  const salida = new Map<string, Buffer>();
  for (const ruta of [...new Set([...PARTES_HERRAMIENTA, ...dependencias(ENTRADA_GUARDIAN, raiz), ...dependencias(ENTRADA_MI_CAMBIO, raiz), ...dependencias(ENTRADA_INFORME, raiz)])].sort())
    if (existsSync(join(raiz, ruta))) salida.set(ruta, readFileSync(join(raiz, ruta)));
  return salida;
}

/**
 * Lo que cuenta para la huella: todo lo copiado salvo las piezas de la app que el informe del mes arrastra
 * al importar github.ts (pantallas, caché, bandeja…). Se copian porque el informe las necesita para
 * arrancar, pero un cambio en ellas no cambia lo que revisa el Guardián ni el informe: no hace falta
 * actualizar las webs por eso (fallo del 17-12: un arreglo de la caché de la app dejó «vieja» la web).
 */
const INFORME_PROPIO = ["src/app/informe-mes.ts", "src/app/informe-pdf.ts", "src/app/mensual.ts", "src/app/salud.ts"];
function cuentaParaLaHuella(ruta: string): boolean {
  return !ruta.startsWith("src/app/") || PARTES_HERRAMIENTA.includes(ruta) || INFORME_PROPIO.includes(ruta);
}

/** 12 letras que cambian si cambia algo de lo que hace el Guardián (o el informe) en las webs. */
export function huellaHerramienta(raiz = "."): string {
  const h = createHash("sha256");
  for (const [ruta, datos] of [...archivosHerramienta(raiz)].filter(([r]) => cuentaParaLaHuella(r)).sort(([a], [b]) => a.localeCompare(b))) h.update(ruta).update("\0").update(datos).update("\0");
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
 * La plantilla nueva de un flujo, con lo que ya tenía puesto la web (su flujo de publicar, los paquetes de Python
 * que «preparar» averiguó y a quién se escribe). Así actualizar no estropea lo que se ajustó al instalar.
 */
export function ajustarFlujo(plantilla: string, actual: string): string {
  let salida = plantilla;
  for (const clave of ["FLUJO_PUBLICAR", "PIP_PAQUETES", "ESPERA_MINUTOS", "AVISOS_AL_CLIENTE", "INFORME_AL_CLIENTE"]) {
    const valor = actual.match(new RegExp(`^\\s*${clave}:\\s*"([^"]*)"`, "m"))?.[1];
    if (valor) salida = salida.replace(new RegExp(`(^\\s*${clave}:\\s*)"[^"]*"`, "m"), `$1"${valor}"`);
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

/**
 * En las webs que se publican desde la raíz del repositorio (Víctor, en Cloudflare), lo del Guardián no se
 * debe publicar: se añade a la lista de lo que no se publica («.assetsignore»). Devuelve el texto nuevo,
 * o undefined si ya estaba todo.
 */
export function assetsIgnoreConGuardian(texto: string): string | undefined {
  const lineas = texto.split(/\r?\n/).map((l) => l.trim());
  const faltan = [".guardian", ".guardian.json"].filter((x) => !lineas.includes(x) && !lineas.includes(`/${x}`));
  if (!faltan.length) return undefined;
  return (texto.endsWith("\n") || !texto ? texto : texto + "\n") + faltan.join("\n") + "\n";
}

/** Los archivos de la herramienta tal como van dentro de la web, más su versión. */
export function herramientaParaLaWeb(raiz = "."): Map<string, Buffer> {
  const salida = new Map<string, Buffer>();
  for (const [ruta, datos] of archivosHerramienta(raiz)) salida.set(CARPETA_HERRAMIENTA + ruta, datos);
  salida.set(ARCHIVO_VERSION, Buffer.from(JSON.stringify(versionLocal(raiz), null, 2) + "\n"));
  return salida;
}

/**
 * Que solo se publique lo revisado: si la web la publica su alojamiento al cambiar una rama (no tiene un flujo
 * propio), lleva «publicado.yml», que copia en la rama «publicado» lo que ya ha pasado el Guardián.
 */
export const FLUJO_PUBLICADO = "publicado.yml";
export function conPublicado(flujo: string): string {
  return flujo.replace('FLUJO_PUBLICAR: ""', `FLUJO_PUBLICAR: "${FLUJO_PUBLICADO}"`);
}
function ponerPublicado(salida: Map<string, Buffer>, raiz: string): void {
  if (salida.get(".github/workflows/guardian.yml")?.toString().includes(`FLUJO_PUBLICAR: "${FLUJO_PUBLICADO}"`)) salida.set(`.github/workflows/${FLUJO_PUBLICADO}`, readFileSync(join(raiz, "plantillas", FLUJO_PUBLICADO)));
}

/**
 * Archivos para instalar el Guardián por primera vez: lo que dejó «preparar» en resultados/<web>/instalar
 * (sin el panel propuesto: eso se decide aparte, regla a regla), la herramienta de ahora y «deshacer».
 */
export function archivosParaInstalar(carpetaInstalar: string, raiz = ".", conPanel = false): Map<string, Buffer> {
  const salida = new Map<string, Buffer>();
  // si la web no tenía panel, va el que se creó con sus datos (idea 6), ya con las reglas
  if (conPanel && existsSync(join(carpetaInstalar, ".pages.yml"))) salida.set(".pages.yml", readFileSync(join(carpetaInstalar, ".pages.yml")));
  for (const f of [".guardian.json", ".github/workflows/guardian.yml", ".assetsignore"]) if (existsSync(join(carpetaInstalar, f))) salida.set(f, readFileSync(join(carpetaInstalar, f)));
  const guardian = salida.get(".github/workflows/guardian.yml");
  if (guardian) salida.set(".github/workflows/guardian.yml", Buffer.from(conPublicado(guardian.toString())));
  ponerPublicado(salida, raiz);
  salida.set(".github/workflows/deshacer.yml", readFileSync(join(raiz, "plantillas/deshacer.yml")));
  salida.set(".github/workflows/mi-cambio.yml", Buffer.from(ajustarFlujo(readFileSync(join(raiz, "plantillas/mi-cambio.yml"), "utf-8"), salida.get(".github/workflows/guardian.yml")?.toString() ?? "")));
  for (const [r, d] of herramientaParaLaWeb(raiz)) salida.set(r, d);
  return salida;
}

/** Archivos para poner al día una web que ya tiene el Guardián: herramienta, flujo (con sus ajustes) y «deshacer». */
export function archivosParaActualizar(flujoActual: string, raiz = "."): Map<string, Buffer> {
  const salida = herramientaParaLaWeb(raiz);
  salida.set(".github/workflows/guardian.yml", Buffer.from(ajustarFlujo(readFileSync(join(raiz, "plantillas/guardian.yml"), "utf-8"), flujoActual)));
  ponerPublicado(salida, raiz); // solo si ya lo usaba: cambiar de rama lo decide Marcos, web a web
  salida.set(".github/workflows/deshacer.yml", readFileSync(join(raiz, "plantillas/deshacer.yml")));
  // el Guardián al revés (revisa los cambios de código de Marcos), con los mismos ajustes que el Guardián
  salida.set(".github/workflows/mi-cambio.yml", Buffer.from(ajustarFlujo(readFileSync(join(raiz, "plantillas/mi-cambio.yml"), "utf-8"), flujoActual)));
  return salida;
}
