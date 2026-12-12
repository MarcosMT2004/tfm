// Ampliación 1 (segunda parte): pasa el Guardián de verdad (src/guardian/main.ts) por cada cambio real
// que rompió una web y que se reproduce en la copia. Así se ve si lo habría frenado y QUÉ le habría dicho
// al cliente.
//
//   npx tsx src/estudio/guardian-en-casos.ts [--solo usuario/repo]
//
// Necesita haber pasado antes reproducir.ts (usa sus copias, ya instaladas, de ../estudio-trabajo).
// Para cada caso saca dos carpetas con `git archive`: la versión publicada (antes) y la del cambio
// (después), enlaza las dependencias ya instaladas y lanza el Guardián con una configuración mínima.
// Resultado en datos/estudio/guardian-en-casos.json (no se sube: son webs de otras personas).
import { execSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Receta } from "./reproducir.js";

const DIR = join("datos", "estudio");
const COPIAS = resolve("webs-de-prueba", "estudio");
const TRABAJO = process.env.ESTUDIO_TRABAJO ?? resolve("..", "estudio-trabajo");
const CASOS = resolve("..", "estudio-guardian");

/** Carpeta donde queda la web generada, según con qué se genera (para la configuración del Guardián). */
export function salidaProbable(construir: string): string {
  if (/jekyll|build_blog\.py/.test(construir)) return "_site";
  if (/nuxt/.test(construir)) return ".output/public";
  if (/hugo/.test(construir)) return "public";
  if (/next build/.test(construir)) return "out";
  return "dist";
}

/** Saca una versión del repositorio en una carpeta, sin historial (como hace GitHub Actions al publicar). */
function sacarVersion(clon: string, version: string, carpeta: string) {
  rmSync(carpeta, { recursive: true, force: true });
  mkdirSync(carpeta, { recursive: true });
  execSync(`git -C '${clon}' archive ${version} | tar -x -C '${carpeta}'`, { stdio: "ignore" });
}

async function main() {
  const casos: any[] = JSON.parse(readFileSync(join(DIR, "rompen.json"), "utf-8"));
  const recetas: Record<string, Receta> = JSON.parse(readFileSync(join(DIR, "recetas.json"), "utf-8"));
  const repro: Record<string, any> = JSON.parse(readFileSync(join(DIR, "reproducciones.json"), "utf-8"));
  const archivo = join(DIR, "guardian-en-casos.json");
  const hechos: Record<string, any> = existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf-8")) : {};
  const solo = process.argv.includes("--solo") ? process.argv[process.argv.indexOf("--solo") + 1] : undefined;

  for (const c of casos) {
    if (repro[c.sha]?.veredicto !== "se-reproduce" || (solo && c.repo !== solo) || hechos[c.sha]) continue;
    const receta = recetas[c.repo];
    const clon = join(COPIAS, c.repo.replace("/", "_"));
    const instaladas = join(TRABAJO, c.repo.replace("/", "_"), "node_modules");
    const base = join(CASOS, c.sha.slice(0, 10));
    const antes = join(base, "antes");
    const despues = join(base, "despues");
    sacarVersion(clon, `${c.sha}^`, antes);
    sacarVersion(clon, c.sha, despues);
    // Las dependencias ya están instaladas en la copia de reproducir.ts: se copian en vez de reinstalar.
    // Copiadas y no enlazadas: Next (Turbopack) no acepta node_modules que apunten fuera de la carpeta.
    // Si el repositorio trae su propio node_modules (alguno lo sube a GitHub), se cambia por el instalado.
    if (existsSync(instaladas)) {
      rmSync(join(antes, "node_modules"), { recursive: true, force: true });
      execSync(`cp -a '${instaladas}' '${join(antes, "node_modules")}'`);
    }
    const cfg = { nombre: c.repo, construir: receta.construir, panel: ".pages.yml", salida: receta.salida ?? salidaProbable(receta.construir), paginas: [], limiteArchivoMB: 100 };
    writeFileSync(join(base, "web.json"), JSON.stringify(cfg, null, 2));
    const inicio = Date.now();
    const r = spawnSync("npx", ["tsx", "src/guardian/main.ts", "--web", join(base, "web.json"), "--antes", antes, "--despues", despues, "--informe", join(base, "aviso.md"), "--json", join(base, "resultado.json")], { encoding: "utf-8", timeout: 20 * 60_000 });
    const resultado = existsSync(join(base, "resultado.json")) ? JSON.parse(readFileSync(join(base, "resultado.json"), "utf-8")) : null;
    hechos[c.sha] = {
      repo: c.repo,
      sha: c.sha,
      codigo: r.status, // 1 = el Guardián no deja publicar
      segundos: Math.round((Date.now() - inicio) / 1000),
      veredicto: resultado?.veredicto ?? "sin-resultado",
      avisos: resultado?.avisos ?? [],
      aviso: existsSync(join(base, "aviso.md")) ? readFileSync(join(base, "aviso.md"), "utf-8") : "",
      final: ((r.stdout ?? "") + (r.stderr ?? "")).split("\n").slice(-30).join("\n"),
    };
    writeFileSync(archivo, JSON.stringify(hechos, null, 1));
    console.log(`${c.repo} ${c.sha.slice(0, 7)}: ${hechos[c.sha].veredicto} (${hechos[c.sha].segundos} s)`);
  }
}

if (process.argv[1]?.endsWith("guardian-en-casos.ts")) main();
