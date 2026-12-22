// Evalúa las comprobaciones rápidas del Guardián (las que no generan la web) con cambios REALES de un
// cliente: cada cambio hecho desde Pages CMS que hay en el historial de Git de una web. Sirve para medir
// las falsas alarmas: en cambios normales de un cliente real, ¿cuántos avisos salen y son razonables?
//
//   npx tsx src/guardian/evaluar-historial.ts --repo ../WebVictorCorts [--salida resultados/guardian/historial-real.md]
//
// Solo lee el repositorio (git archive a una carpeta temporal); no lo toca.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { diferencias } from "./cambios.js";
import { avisosDeInvisibles } from "./invisibles.js";
import { avisosDeBorrados } from "./borrados.js";
import { avisosDeMalEscrito } from "./mal-escrito.js";
import { avisosDePersonales } from "./personales.js";

function arg(nombre: string, defecto?: string) {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : defecto;
}

const repo = resolve(arg("repo")!);
const salida = arg("salida", "resultados/guardian/historial-real.md")!;
const git = (...a: string[]) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf-8", maxBuffer: 200 * 1024 * 1024 });

/** Saca a una carpeta solo el panel y los datos de una versión (sin fotos: no hacen falta aquí). */
function sacar(version: string, carpeta: string) {
  rmSync(carpeta, { recursive: true, force: true });
  mkdirSync(carpeta, { recursive: true });
  const archivos = git("ls-tree", "-r", "--name-only", version).split("\n").filter((f) => /^\.pages\.yml$|\.(json|ya?ml|md)$/.test(f) && !f.includes("node_modules"));
  const tar = execFileSync("git", ["-C", repo, "archive", version, ...archivos], { maxBuffer: 200 * 1024 * 1024 });
  execFileSync("tar", ["-x", "-C", carpeta], { input: tar });
}

const tmp = resolve("resultados/tmp/historial");
const cambios = git("log", "--format=%h %s", "--author=pages-cms").trim().split("\n").filter(Boolean);
const filas: string[] = [];
let conAviso = 0;
let total = 0;
for (const linea of cambios) {
  const [sha] = linea.split(" ");
  const padre = git("rev-parse", `${sha}^`).trim();
  sacar(padre, join(tmp, "antes"));
  sacar(sha, join(tmp, "despues"));
  let dif;
  try {
    dif = diferencias(join(tmp, "antes"), join(tmp, "despues"), ".pages.yml");
  } catch {
    continue; // versión sin panel o con el panel roto: no cuenta
  }
  total++;
  const avisos = [...avisosDeInvisibles(dif.cambios), ...avisosDeBorrados(dif.cambios), ...avisosDeMalEscrito(dif.cambios), ...avisosDePersonales(dif.cambios, "")];
  if (avisos.length) conAviso++;
  filas.push(`| ${sha} | ${dif.cambios.length} | ${avisos.map((a) => `${a.donde}: ${a.que.slice(0, 90)}`).join("<br>") || "—"} |`);
}
rmSync(tmp, { recursive: true, force: true });
const texto = [
  "# Comprobaciones rápidas con cambios reales del historial",
  "",
  `Repositorio leído: ${repo.split("/").pop()} · ${total} cambios hechos desde Pages CMS · ${conAviso} con algún aviso`,
  "",
  "Comprobaciones: caracteres invisibles, borrados sin querer, datos mal escritos (correo, enlace, teléfono, precio) y datos personales (sin el texto publicado: cuenta todo lo que parezca un dato).",
  "",
  "| Cambio | Campos cambiados | Avisos |",
  "|---|---|---|",
  ...filas,
  "",
].join("\n");
mkdirSync(resolve(salida, ".."), { recursive: true });
writeFileSync(salida, texto);
console.log(`${total} cambios reales, ${conAviso} con algún aviso → ${salida}`);
