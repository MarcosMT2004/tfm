// Ronda 5, mejora 4: los minutos de GitHub Actions que se gastan al mes.
// Los repositorios privados de una cuenta gratuita tienen 2.000 minutos al mes. El 12-12-2026 se gastó el
// 90 % sin darse cuenta (ejecuciones colgadas); ahora la app lo cuenta y avisa a partir del 80 %.
// La cuenta es aproximada: se suma lo que dura cada ejecución, redondeado al minuto hacia arriba (GitHub
// redondea cada trabajo, así que el gasto real puede ser algo mayor).
import { execFileSync } from "node:child_process";
import { pedirConCache } from "./github.js";

export const MINUTOS_GRATIS = Number(process.env.GUARDIAN_MINUTOS ?? 2000);

interface Ejecucion { name: string; created_at: string; run_started_at?: string; updated_at: string }

export function minutosDeEjecuciones(runs: Ejecucion[], mes: string, publico = false): { total: number; porFlujo: Record<string, number> } {
  const porFlujo: Record<string, number> = {};
  if (publico) return { total: 0, porFlujo }; // en los públicos GitHub Actions no gasta minutos (tfm, desde el 12-12)
  for (const r of runs) {
    if (!r.created_at.startsWith(mes) || !r.run_started_at) continue;
    const min = Math.ceil((Date.parse(r.updated_at) - Date.parse(r.run_started_at)) / 60000);
    const nombre = / in \/.* - Update #\d+/.test(r.name) ? "Actualizaciones de piezas" : r.name; // así llama GitHub a las de Dependabot
    porFlujo[nombre] = (porFlujo[nombre] ?? 0) + Math.max(1, min);
  }
  return { total: Object.values(porFlujo).reduce((a, b) => a + b, 0), porFlujo };
}

export function avisoMinutos(total: number): string | undefined {
  const pct = Math.round((total / MINUTOS_GRATIS) * 100);
  return pct >= 80 ? `Se ha gastado el ${pct} % de los minutos de GitHub de este mes (${total} de ${MINUTOS_GRATIS})` : undefined;
}

/** Las ejecuciones del mes de un repositorio (hasta 300). */
async function delMes(repo: string, mes: string): Promise<Ejecucion[]> {
  const todas: Ejecucion[] = [];
  for (let pagina = 1; pagina <= 3; pagina++) {
    const d = await pedirConCache(`/repos/${repo}/actions/runs?per_page=100&page=${pagina}&created=>=${mes}-01`, 600);
    todas.push(...d.workflow_runs);
    if (d.workflow_runs.length < 100) break;
  }
  return todas;
}

/** El repositorio de esta herramienta (también gasta minutos con «Comprobar»), sacado de git. */
function repoPropio(): string | undefined {
  try {
    const url = execFileSync("git", ["remote", "get-url", "origin"], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return url.match(/([\w.-]+\/[\w.-]+?)(\.git)?$/)?.[1];
  } catch {
    return undefined;
  }
}

export interface Minutos { mes: string; total: number; porRepo: { repo: string; publico: boolean; total: number; porFlujo: Record<string, number> }[] }

export async function minutosDelMes(repos: string[], ahora = new Date()): Promise<Minutos> {
  const mes = ahora.toISOString().slice(0, 7);
  const todos = [...new Set([...repos, repoPropio()].filter((r): r is string => !!r))];
  const porRepo = await Promise.all(
    todos.map(async (repo) => {
      const publico = (await pedirConCache(`/repos/${repo}`, 300).catch(() => ({ private: true }))).private === false;
      return { repo, publico, ...minutosDeEjecuciones(publico ? [] : await delMes(repo, mes).catch(() => []), mes, publico) };
    }),
  );
  return { mes, total: porRepo.reduce((n, r) => n + r.total, 0), porRepo: porRepo.sort((a, b) => b.total - a.total) };
}
