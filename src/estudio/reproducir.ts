// Ampliación 1 (segunda parte): repite en una copia los cambios del cliente que rompieron una web real
// que funcionaba. Para cada uno genera la web justo ANTES del cambio y justo DESPUÉS, igual que lo
// haría su publicación, y guarda si salió bien y el final del registro.
//
//   npx tsx src/estudio/reproducir.ts [--solo usuario/repo] [--rehacer]
//
// Lee datos/estudio/rompen.json (los cambios que rompen, sacados de registros*.json) y
// datos/estudio/recetas.json (cómo se instala y se genera cada web, sacado a mano de su flujo de
// GitHub Actions). Las copias van a webs-de-prueba/estudio/ y los resultados a
// datos/estudio/reproducciones.json: ni unas ni otros se suben, porque son webs de otras personas.
// Solo se clona y se lee: nunca se escribe en sus repositorios.
import { execSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { veredicto, type Generacion, type Reproduccion } from "./causas.js";

const DIR = join("datos", "estudio");
const COPIAS = resolve("webs-de-prueba", "estudio");

export interface Receta {
  instalar: string; // p. ej. «npm ci»; «» si no hay nada que instalar
  construir: string; // la misma orden que usa su publicación
  carpeta?: string; // si la web está en una subcarpeta del repositorio
  salida?: string; // carpeta de la web generada, si no es la habitual (para el Guardián)
  nota?: string;
}

/** Ejecuta una orden en la copia con un tiempo máximo y devuelve si salió bien y el final de lo que escribió.
 * Es código de otras personas: no recibe el token de GitHub. */
function ejecutar(orden: string, cwd: string, minutos = 15): Generacion {
  const inicio = Date.now();
  const r = spawnSync("bash", ["-lc", orden], { cwd, encoding: "utf-8", timeout: minutos * 60_000, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, GITHUB_TOKEN: undefined, GH_TOKEN: undefined, CI: "true", FORCE_COLOR: "0" } });
  const salida = ((r.stdout ?? "") + "\n" + (r.stderr ?? "")).replace(/\x1b\[[0-9;]*m/g, "");
  return { ok: r.status === 0, segundos: Math.round((Date.now() - inicio) / 1000), final: salida.split("\n").slice(-80).join("\n"), agotado: r.error?.message.includes("ETIMEDOUT") ?? false };
}

/** Huella de los archivos de dependencias: si no cambia entre dos versiones, no hace falta reinstalar. */
function huellaDependencias(cwd: string): string {
  const h = createHash("sha1");
  for (const f of ["package.json", "package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb", "Gemfile.lock", "deno.json", "deno.lock", "go.sum"]) if (existsSync(join(cwd, f))) h.update(f + readFileSync(join(cwd, f)));
  return h.digest("hex");
}

const git = (cwd: string, ...a: string[]) => execSync(["git", ...a].map((x) => `'${x}'`).join(" "), { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] }).trim();

async function main() {
  const casos: any[] = JSON.parse(readFileSync(join(DIR, "rompen.json"), "utf-8"));
  const recetas: Record<string, Receta> = JSON.parse(readFileSync(join(DIR, "recetas.json"), "utf-8"));
  const archivo = join(DIR, "reproducciones.json");
  const hechas: Record<string, Reproduccion> = existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf-8")) : {};
  const solo = process.argv.includes("--solo") ? process.argv[process.argv.indexOf("--solo") + 1] : undefined;
  const rehacer = process.argv.includes("--rehacer");

  const porWeb = new Map<string, any[]>();
  for (const c of casos) if (!solo || c.repo === solo) porWeb.set(c.repo, [...(porWeb.get(c.repo) ?? []), c]);

  for (const [repo, lista] of porWeb) {
    const receta = recetas[repo];
    if (!receta) {
      console.log(`${repo}: sin receta, se salta`);
      continue;
    }
    const clon = join(COPIAS, repo.replace("/", "_"));
    // La copia de trabajo va FUERA de la carpeta tfm: si no, Node encuentra el package.json y los
    // node_modules del TFM y la web se genera distinto que en su publicación (pasó con un script CommonJS).
    const trabajo = join(process.env.ESTUDIO_TRABAJO ?? resolve("..", "estudio-trabajo"), repo.replace("/", "_"));
    if (!existsSync(trabajo)) git(clon, "worktree", "add", "--detach", trabajo, lista[0].sha);
    const cwd = receta.carpeta ? join(trabajo, receta.carpeta) : trabajo;
    let huella = "";
    for (const c of lista.sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha))) {
      if (hechas[c.sha] && !rehacer) continue;
      const padre = git(clon, "rev-parse", `${c.sha}^`);
      const generar = (version: string): Generacion => {
        git(trabajo, "checkout", "-q", "--force", version);
        git(trabajo, "clean", "-qfdx", "-e", "node_modules", "-e", "vendor");
        const h = huellaDependencias(cwd);
        if (receta.instalar && h !== huella) {
          const i = ejecutar(receta.instalar, cwd, 20);
          if (!i.ok) return { ...i, final: "NO SE PUDO INSTALAR\n" + i.final };
          huella = h;
        }
        return ejecutar(receta.construir, cwd);
      };
      const antes = generar(padre);
      const despues = generar(c.sha);
      hechas[c.sha] = { repo, sha: c.sha, antes, despues, veredicto: veredicto(antes, despues) };
      writeFileSync(archivo, JSON.stringify(hechas, null, 1));
      console.log(`${repo} ${c.sha.slice(0, 7)}: antes ${antes.ok ? "bien" : "MAL"} (${antes.segundos} s), después ${despues.ok ? "bien" : "MAL"} (${despues.segundos} s) → ${hechas[c.sha].veredicto}`);
    }
  }
}

if (process.argv[1]?.endsWith("reproducir.ts")) main();
