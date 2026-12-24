// ¿Ve el Guardián los errores que comete la gente de verdad? En las otras medidas los errores los inventamos nosotros.
// Aquí salen del historial de webs públicas con Pages CMS: alguien publicó algo mal, lo arregló después y lo dijo al
// guardar («fix typo», «broken link», «corrige el título»). Se le da al Guardián el texto con el error como si se acabara
// de escribir, y cuenta como visto si dice algo que ya no dice con el texto arreglado.
// Solo se miran las comprobaciones de texto: los enlaces rotos los ve al generar la web, y aquí no se genera ninguna.
//
//   npx tsx src/estudio/correcciones.ts <lista de webs «dueño/repositorio», una por línea> <carpeta para bajarlas> [--salida f.json]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avisosDeDespistes } from "../guardian/despistes.js";
import { avisosDeImposibles } from "../guardian/imposibles.js";
import { avisosDeInvisibles } from "../guardian/invisibles.js";
import { avisosDeOrtografia } from "../guardian/ortografia.js";
import { avisosDeCosasRaras } from "../guardian/raros.js";

/** Lo que se escribe al arreglar un error de contenido… */
const ARREGLO = "typo|misspel|spelling|errata|(broken|wrong|dead|bad) (link|url|date|name|title|text|email|image|price|number|info)|(fix|correct|update wrong)[a-z]* (the |a |some )?(link|url|text|copy|date|name|title|wording|email|phone|content|grammar|caption|price|year|address)|placeholder|correg|corrig|corrección|duplicate[d]? (text|entry|paragraph|post|content)|accident";
/** … y lo que se escribe al arreglar el diseño o el programa, que no es del cliente. */
const DE_PROGRAMA = /\b(css|style|layout|build|deps?|workflow|script|test|lint|type ?error|component|ci)\b/i;
const DE_CONTENIDO = /\.(mdx?|markdown|ya?ml|json|toml)$/i;
const NO_ES_CONTENIDO = /(^|\/)(readme|changelog|contributing|license|agents|claude|package|package-lock|tsconfig|_config|\.pages|config|docs?\/|\.github|node_modules|todo|skill|vendor|\.[a-z])/i;

export interface Correccion {
  repo: string;
  commit: string;
  archivo: string;
  antes: string; // las líneas con el error
  despues: string; // las mismas, arregladas
}

/** De qué iba el arreglo, mirando qué palabras cambian. Es aproximado: sirve para contar por grupos. */
export function claseDe(antes: string, despues: string): string {
  const [a, b] = [antes.split(/\s+/).filter(Boolean), despues.split(/\s+/).filter(Boolean)];
  if (a.join(" ") === b.join(" ")) return "espacios o saltos de línea";
  const resto = (x: string[], y: string[]) => x.filter((p) => !y.includes(p)); // las palabras que solo están en uno
  const [quita, pone] = [resto(a, b), resto(b, a)];
  const todo = [...quita, ...pone].join(" ");
  if (/https?:|www\.|\]\(|\/[\w-]+\/|\.(png|jpe?g|webp|pdf|svg|html)\b/.test(todo)) return "enlace, foto o dirección";
  if (/\d/.test(todo) && quita.join(" ").replace(/\d/g, "") === pone.join(" ").replace(/\d/g, "")) return "número o fecha";
  if (quita.length && quita.length === pone.length && quita.length <= 3 && quita.every((p, i) => parecidas(p, pone[i]))) return "una letra o una tilde";
  if (!pone.length) return "sobraba un trozo";
  if (!quita.length) return "faltaba un trozo";
  return "otras palabras o datos";
}
/** Mismo principio y mismo final, y en medio dos letras distintas como mucho. */
function parecidas(a: string, b: string): boolean {
  let i = 0, j = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++;
  return i + j > 0 && Math.max(a.length, b.length) - i - j <= 2;
}

const git = (dir: string, ...orden: string[]) => execFileSync("git", ["-C", dir, ...orden], { encoding: "utf-8", maxBuffer: 2 ** 28, stdio: ["ignore", "pipe", "ignore"] });

/** Las correcciones de una web: cambios pequeños de contenido, 12 como mucho para que ninguna web pese de más. */
export function correccionesDe(dir: string, repo: string): Correccion[] {
  const salida: Correccion[] = [];
  const registro = git(dir, "log", "--no-merges", "-n", "4000", "-i", "-E", `--grep=${ARREGLO}`, "--format=%x01%H%x02%s", "--name-only");
  for (const trozo of registro.split("\x01").slice(1)) {
    const [cabecera, ...lineas] = trozo.trim().split("\n");
    const [commit, asunto] = cabecera.split("\x02");
    const archivos = lineas.filter(Boolean);
    if (DE_PROGRAMA.test(asunto) || archivos.length > 4) continue;
    for (const archivo of archivos.filter((f) => DE_CONTENIDO.test(f) && !NO_ES_CONTENIDO.test(f))) {
      let dif = "";
      try {
        dif = git(dir, "diff", "-U0", "--no-color", `${commit}^`, commit, "--", archivo);
      } catch {
        continue; // el primer cambio de la web no tiene uno anterior
      }
      const con = (signo: string) => dif.split("\n").filter((l) => l.startsWith(signo) && !l.startsWith(signo.repeat(3))).map((l) => l.slice(1));
      const [quita, pone] = [con("-"), con("+")];
      if (!quita.length || quita.length > 6 || pone.length > 6) continue;
      salida.push({ repo, commit: commit.slice(0, 10), archivo, antes: quita.join("\n"), despues: pone.join("\n") });
    }
  }
  return salida.slice(0, 12);
}

/** Lo que dice el Guardián de un texto recién escrito, sabiendo lo que ya pone la web. */
function dice(texto: string, web: string): string[] {
  const c = [{ etiqueta: "x", antes: undefined, despues: texto }];
  return [...avisosDeDespistes(c, web), ...avisosDeInvisibles(c), ...avisosDeOrtografia(c, web), ...avisosDeCosasRaras(c, web), ...avisosDeImposibles(c, web)].map((a) => a.que);
}

function main() {
  const [lista, carpeta] = process.argv.slice(2);
  const i = process.argv.indexOf("--salida");
  mkdirSync(carpeta, { recursive: true });
  const filas: { repo: string; commit: string; clase: string; visto: string | undefined }[] = [];
  const yaMiradas = new Set<string>(); // la misma corrección repetida en varios idiomas o copias cuenta una vez
  for (const repo of readFileSync(lista, "utf-8").split("\n").map((l) => l.trim()).filter(Boolean)) {
    const dir = join(carpeta, repo.replace("/", "+"));
    try {
      // sin los archivos: se bajan solo los que hagan falta
      if (!existsSync(dir)) execFileSync("git", ["clone", "-q", "--bare", "--filter=blob:none", "--single-branch", `https://github.com/${repo}`, dir], { stdio: "ignore", timeout: 120_000 });
      for (const c of correccionesDe(dir, repo)) {
        const clave = `${c.antes}→${c.despues}`;
        if (yaMiradas.has(clave)) continue;
        yaMiradas.add(clave);
        const fin = c.archivo.split(".").pop();
        const otros = git(dir, "ls-tree", "-r", "--name-only", `${c.commit}^`).split("\n").filter((f) => f.endsWith(`.${fin}`) && f !== c.archivo && !NO_ES_CONTENIDO.test(f)).slice(0, 250);
        const web = otros.map((f) => git(dir, "show", `${c.commit}^:${f}`)).join("\n");
        const bien = dice(git(dir, "show", `${c.commit}:${c.archivo}`), web);
        const visto = dice(git(dir, "show", `${c.commit}^:${c.archivo}`), web).find((q) => !bien.includes(q));
        filas.push({ repo, commit: c.commit, clase: claseDe(c.antes, c.despues), visto: visto?.replace(/«[^»]*»/g, "«…»") });
      }
    } catch {
      console.error(`no se ha podido mirar ${repo}`);
    }
  }
  if (i > 0) writeFileSync(process.argv[i + 1], `[\n${filas.map((f) => JSON.stringify(f)).join(",\n")}\n]\n`);
  for (const clase of [...new Set(filas.map((f) => f.clase))]) {
    const suyas = filas.filter((f) => f.clase === clase);
    console.log(`${suyas.length} · vistas ${suyas.filter((f) => f.visto).length} · ${clase}`);
  }
  console.log(`${filas.length} correcciones de ${new Set(filas.map((f) => f.repo)).size} webs · vistas ${filas.filter((f) => f.visto).length}`);
}
if (process.argv[1]?.endsWith("correcciones.ts")) main();
