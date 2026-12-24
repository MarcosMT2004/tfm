// Un mes usando el Guardián (23-12). Hasta aquí se había medido con cambios sueltos; esto pasa un mes seguido sobre la
// misma web: 40 sesiones encadenadas, buenas y malas, con lo que se acumula entre unas y otras. Es una SIMULACIÓN: el
// mesón y sus clientes son inventados, no usuarios de verdad.
//
//   npx tsx src/estudio/mes.ts [--cliente atento|boton|despistado] [--hasta 10] [--salida resultados/mes] [--uno-a-uno]
//
// El mismo guion (mes-guion.ts) se pasa con tres clientes, que solo se distinguen en lo que hacen cuando algo se frena:
//   atento     · lee el correo y lo arregla a la media hora
//   boton      · pulsa «Deshacer mi último cambio» hasta que el correo deja de llegar (tres veces como mucho)
//   despistado · no hace caso y sigue con lo suyo; al tercer cambio frenado seguido pulsa el botón y, si no basta, llama a Marcos
// --uno-a-uno: el caso peor de publicar sin esperar (24-12). El Guardián revisa cada guardado antes de que llegue el siguiente:
// lo que está bien se publica ya; lo demás no se dice, porque el cliente todavía está guardando.
// Marcos da el visto bueno a lo delicado a las 9 de la mañana siguiente.
//
// No se imita lo que hacen los flujos: se ejecutan los mismos pasos («run») de plantillas/guardian.yml y deshacer.yml
// sobre repositorios de Git de verdad, y el Guardián de verdad con el reloj puesto en noviembre.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import YAML from "yaml";
import { conExif, prepararFotosRaras } from "../cliente-torpe/imagenes.js";
import { contarMes, type Revision, type Tipo } from "./mes-cuentas.js";
import { GUION, type Guardado, type Sesion } from "./mes-guion.js";
import { crearMeson } from "./mes-web.js";

const CLIENTES = ["atento", "boton", "despistado"] as const;
type Cliente = (typeof CLIENTES)[number];
const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
const UNO_A_UNO = process.argv.includes("--uno-a-uno");
const TSX = resolve("node_modules/tsx/dist/cli.mjs");
const GUARDIAN = resolve("src/guardian/main.ts");
const flujo = (f: string) => YAML.parse(readFileSync(`plantillas/${f}.yml`, "utf-8"));
const FLUJOS: Record<string, any> = { guardian: flujo("guardian"), deshacer: flujo("deshacer") };

/** Doce fotos distintas de verdad (formas y colores), de 1600 × 1000, como las de un móvil ya reducidas. */
async function hacerFotos(cuantas: number): Promise<Buffer[]> {
  const b = await chromium.launch();
  try {
    const page = await b.newPage();
    const fotos: Buffer[] = [];
    for (let n = 0; n < cuantas; n++)
      fotos.push(Buffer.from((await page.evaluate(`(() => { const c = document.createElement("canvas"); c.width = 1600; c.height = 1000; const x = c.getContext("2d"); let s = ${n + 1} * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const g = x.createLinearGradient(0, 0, 1600, 1000); g.addColorStop(0, "hsl(" + ${n} * 47 + ",35%,30%)"); g.addColorStop(1, "hsl(" + (${n} * 47 + 60) + ",45%,65%)"); x.fillStyle = g; x.fillRect(0, 0, 1600, 1000); for (let i = 0; i < 120; i++) { x.fillStyle = "hsla(" + r() * 360 + ",40%,50%,.35)"; x.beginPath(); x.arc(r() * 1600, r() * 1000, 20 + r() * 160, 0, 7); x.fill(); } return c.toDataURL("image/jpeg", .8).split(",")[1]; })()`)) as string, "base64"));
    return fotos;
  } finally {
    await b.close();
  }
}

/** El reloj de los programas, en noviembre: el Guardián mira qué día es (avisos con fechas, años raros). */
function reloj(dir: string): string {
  const f = join(dir, "reloj.mjs");
  writeFileSync(f, `const D = Date, salto = Number(process.env.RELOJ) - D.now();\nif (salto) globalThis.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + salto); } static now() { return D.now() + salto; } };\n`);
  return f;
}

async function pasarMes(cliente: Cliente, sesiones: Sesion[], foto: (cual: string) => Buffer, salida: string): Promise<Revision[]> {
  const dir = mkdtempSync(join(tmpdir(), `mes-${cliente}-`));
  const RELOJ = reloj(dir);
  let ahora = Date.parse("2026-11-01T09:00Z"); // en noviembre España va una hora por delante; aquí basta con el orden y las horas entre cambios
  const hora = () => new Date(ahora).toISOString().slice(0, 16);
  const env = (extra: Record<string, string> = {}) => ({
    ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_AUTHOR_NAME: "Rosa (cliente)", GIT_AUTHOR_EMAIL: "rosa@example.com", GIT_COMMITTER_NAME: "Pages CMS", GIT_COMMITTER_EMAIL: "panel@example.com",
    GIT_AUTHOR_DATE: `${ahora / 1000 | 0} +0000`, GIT_COMMITTER_DATE: `${ahora / 1000 | 0} +0000`, ...extra,
  });
  const git = (cwd: string, ...a: string[]) => execFileSync("git", a, { cwd, encoding: "utf-8", env: env(), stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1e9 }).trim();
  const panel = join(dir, "panel"); // lo que ve el cliente
  const origen = join(dir, "origen.git");
  crearMeson(panel, (n) => foto(`buena-${n + 1}`));
  git(dir, "init", "-q", "--bare", "-b", "main", origen);
  git(panel, "init", "-q", "-b", "main");
  git(panel, "remote", "add", "origin", origen);
  git(panel, "add", "-A");
  git(panel, "commit", "-qm", "Primera versión");
  git(panel, "push", "-q", "origin", "main", "main:contenido");

  const revisiones: Revision[] = [];
  const guardados = new Map<string, string[]>(); // sesión → sus cambios en Git, sin los que se han deshecho
  const tipos = new Map<string, Tipo>();
  let publicadas = new Set<string>();
  let malas: string[] = []; // lo que está guardado, rompe y nadie ha arreglado
  let ultimo = "";

  /** Ejecuta un paso del flujo tal como está escrito en la plantilla. */
  const paso = (f: string, trabajo: string, cual: (s: any) => boolean, cwd: string, extra: Record<string, string> = {}) => {
    const run = FLUJOS[f].jobs[trabajo].steps.find(cual).run as string;
    const out = join(dir, "out");
    writeFileSync(out, "");
    const suyo: NodeJS.ProcessEnv = env({ GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: join(dir, "resumen.md"), FLUJO_PUBLICAR: "", ...extra });
    // aquí firma quien diga el flujo (git config), no el cliente: «Deshacer» distingue así lo que ya deshizo
    for (const quien of ["AUTHOR", "COMMITTER"]) for (const que of ["NAME", "EMAIL"]) delete suyo[`GIT_${quien}_${que}`];
    execFileSync("bash", ["-e", "-o", "pipefail", "-c", `gh() { :; }\n${run}`], { cwd, stdio: ["ignore", "pipe", "pipe"], env: suyo });
    return Object.fromEntries(readFileSync(out, "utf-8").trim().split("\n").map((l) => l.split("=")));
  };
  const clonar = (rama: string, base: string) => {
    const r = join(dir, "run");
    rmSync(r, { recursive: true, force: true });
    mkdirSync(r);
    git(r, "clone", "-q", "-b", rama, origen, "despues");
    git(join(r, "despues"), "worktree", "add", "-q", "--detach", "../antes", base);
    return r;
  };

  /** Una revisión entera, como en GitHub: el Guardián y, según lo que diga, el paso de publicar. */
  async function revisar(accion: Revision["accion"], s: { id: string; que: string; tipo: Tipo }, o: { aprobado?: boolean; pierde?: string[]; directo?: boolean; aMedias?: boolean } = {}) {
    let base = "origin/main";
    const rama = o.directo ? "main" : "contenido";
    if (o.directo) base = paso("guardian", "directos", (x) => x.id === "mirar", clonar("main", "origin/main") + "/despues", { GITHUB_SHA: git(origen, "rev-parse", "main") }).base;
    const r = clonar(rama, base);
    const lanzar = ["--web", "../despues/.guardian.json", "--antes", "../antes", "--despues", "../despues", "--informe", "../aviso.md", "--correo", "../correo.html", "--json", "../resultado.json", "--capturas", "../capturas", "--arreglo", "../arreglo", ...(o.aprobado ? ["--aprobado"] : [])];
    mkdirSync(join(r, "tfm"));
    const registro = await new Promise<string>((ok) => {
      let t = "";
      const p = spawn(process.execPath, [TSX, GUARDIAN, ...lanzar], { cwd: join(r, "tfm"), env: { ...env(), GITHUB_REPOSITORY: "meson/web", RELOJ: String(ahora), NODE_OPTIONS: `--import=file://${RELOJ}` } });
      p.stdout.on("data", (d) => (t += d));
      p.stderr.on("data", (d) => (t += d));
      p.on("close", () => ok(t));
    });
    if (existsSync(join(r, "resultado.json")) && o.aMedias && paso("guardian", "revisar", (x) => x.id === "veredicto", r).seguro !== "si") return;
    if (!existsSync(join(r, "resultado.json"))) throw new Error(`${cliente} · ${s.id}: el Guardián no ha terminado\n${registro.slice(-1500)}`);
    const res = JSON.parse(readFileSync(join(r, "resultado.json"), "utf-8"));
    const sha = git(join(r, "despues"), "rev-parse", "HEAD");
    const bien = ["publicado", "publicado-con-avisos", "sin-cambios"].includes(res.veredicto);
    if (bien) paso("guardian", "publicar", (x) => (o.directo ? /^Pasar a contenido lo/ : /^Publicar/).test(x.name ?? ""), r, { BASE: base, GITHUB_SHA: sha });
    else if (o.directo) paso("guardian", "publicar", (x) => /^Quitar de main/.test(x.name ?? ""), r, { BASE: base, GITHUB_SHA: sha });
    if (o.aMedias) return;
    ultimo = res.veredicto;
    // es culpa de este cambio si trae un aviso grave que no estaba en la revisión anterior (si no, solo arrastra el de otro)
    const graves = (as: { grave: boolean; que: string }[] = []) => as.filter((a) => a.grave).map((a) => a.que);
    const yaEstaban = graves(revisiones.at(-1)?.avisos);
    if (accion === "guardar" && s.tipo !== "bueno" && graves(res.avisos).some((q) => !yaEstaban.includes(q))) malas.push(s.id);
    if (bien) malas = [];
    const enLaWeb = new Set([...guardados].filter(([, cs]) => cs.length && cs.every((c) => esta(c))).map(([id]) => id));
    const publica = bien ? [...enLaWeb].filter((id) => !publicadas.has(id)) : [];
    publicadas = new Set([...publicadas, ...publica]);
    const rev: Revision = { dia: hora(), accion, sesion: s.id, que: s.que, tipo: s.tipo, veredicto: res.veredicto, avisos: res.avisos.map((a: any) => ({ grave: a.grave, donde: a.donde, que: a.que })), correo: existsSync(join(r, "correo.html")), pendientes: [...malas], publica, pierde: o.pierde ?? [], segundos: res.segundos };
    revisiones.push(rev);
    const n = String(revisiones.length).padStart(2, "0");
    const detalle = resolve("resultados/tmp/mes", cliente);
    mkdirSync(detalle, { recursive: true });
    for (const [de, a] of [["aviso.md", "md"], ["correo.txt", "correo.txt"], ["correo.html", "correo.html"], ["resultado.json", "json"]]) if (existsSync(join(r, de))) writeFileSync(join(detalle, `${n}-${s.id}.${a}`), readFileSync(join(r, de)));
    writeFileSync(join(salida, `${cliente}.json`), JSON.stringify(revisiones, null, 1) + "\n");
    console.log(`${cliente} · ${hora()} · ${accion} ${s.id} (${s.tipo}) → ${res.veredicto}${rev.avisos.length ? ` [${rev.avisos.map((a) => (a.grave ? "!" : "") + a.que.slice(0, 70)).join(" | ")}]` : ""}${rev.pendientes.length ? ` · sin arreglar: ${rev.pendientes}` : ""}${rev.pierde.length ? ` · PERDIDO: ${rev.pierde}` : ""}`);
  }
  const esta = (sha: string) => {
    try {
      git(origen, "merge-base", "--is-ancestor", sha, "main");
      return true;
    } catch {
      return false;
    }
  };

  /** El cliente guarda en su panel: Pages CMS hace un cambio por archivo. */
  async function guardar(s: Sesion, pasos: Guardado[]) {
    const rama = s.directo || s.marcos ? "main" : "contenido";
    git(panel, "fetch", "-q", "origin");
    git(panel, "checkout", "-q", "-B", rama, `origin/${rama}`);
    for (const p of pasos) {
      p({ carpeta: panel, foto });
      git(panel, "add", "-A");
      const que = git(panel, "diff", "--cached", "--name-status");
      if (!que) continue; // ya estaba así
      const [letra, archivo] = que.split("\n")[0].split("\t");
      git(panel, "commit", "-qm", s.marcos ? "Color de las rayas" : `${{ A: "Create", D: "Delete" }[letra] ?? "Update"} ${archivo} (via Pages CMS)`);
      guardados.set(s.id, [...(guardados.get(s.id) ?? []), git(panel, "rev-parse", "HEAD")]);
      if (UNO_A_UNO && !s.marcos && p !== pasos.at(-1)) {
        git(panel, "push", "-q", "origin", rama);
        await revisar("guardar", s, { directo: s.directo, aMedias: true });
        git(panel, "fetch", "-q", "origin");
        git(panel, "merge", "-q", "--ff-only", `origin/${rama}`); // si el Guardián ha añadido una redirección, el panel la ve
      }
      ahora += 40e3; // entre guardado y guardado pasan unos segundos: no da tiempo a que se revise lo de en medio
    }
    git(panel, "push", "-q", "origin", rama);
    tipos.set(s.id, s.tipo);
  }

  async function deshacer(): Promise<boolean> {
    ahora += 30 * 60e3;
    const r = clonar("contenido", "origin/main");
    const antes = git(join(r, "despues"), "rev-parse", "HEAD");
    try {
      paso("deshacer", "deshacer", (x) => x.name === "Deshacer", join(r, "despues"), { HASTA: "ultimo" });
    } catch {
      console.log(`${cliente} · ${hora()} · Deshacer no ha podido`);
      return false;
    }
    git(panel, "fetch", "-q", "origin");
    const quitados = [...git(panel, "log", `${antes}..origin/contenido`, "--format=%b").matchAll(/This reverts commit ([0-9a-f]{40})/g)].map((m) => m[1]);
    if (!quitados.length) return false;
    const pierde: string[] = [];
    for (const [id, cs] of guardados) {
      const quedan = cs.filter((c) => !quitados.includes(c));
      if (quedan.length === cs.length) continue;
      guardados.set(id, quedan);
      if (tipos.get(id) === "bueno") pierde.push(id);
      else if (!quedan.length) malas = malas.filter((m) => m !== id);
    }
    await revisar("deshacer", { id: pierde[0] ?? "deshacer", que: "pulsa «Deshacer mi último cambio»", tipo: "bueno" }, { pierde });
    return true;
  }

  async function arreglar() {
    ahora += 30 * 60e3;
    const pendientes = [...malas];
    for (const id of pendientes) await guardar({ ...sesiones.find((s) => s.id === id)!, directo: undefined }, sesiones.find((s) => s.id === id)!.arreglo!);
    malas = [];
    await revisar("arreglo", { ...sesiones.find((s) => s.id === pendientes.at(-1))!, que: "arregla lo que dice el correo" });
  }

  let seguidos = 0; // cambios frenados seguidos sin que el despistado haga nada
  for (const s of sesiones) {
    const cuando = Date.parse(`2026-11-${s.dia}Z`);
    // Marcos mira la app a las 9 de cada mañana
    const nueve = Math.ceil((ahora - 9 * 3600e3) / 86400e3) * 86400e3 + 9 * 3600e3;
    if (ultimo === "esperando" && nueve < cuando) {
      ahora = nueve;
      await revisar("visto-bueno", { id: "", que: "Marcos da el visto bueno", tipo: "bueno" }, { aprobado: true });
    }
    ahora = Math.max(ahora + 60e3, cuando);
    await guardar(s, s.pasos);
    if (s.marcos) {
      paso("guardian", "sincronizar", (x) => x.name === "Pasar main a contenido", clonar("main", "origin/main") + "/despues");
      guardados.delete(s.id);
      continue;
    }
    await revisar("guardar", s, { directo: s.directo });
    if (s.directo && (ultimo === "frenado" || ultimo === "esperando")) {
      // el flujo lo quita de la web y lanza la revisión normal, que es la que escribe al cliente
      revisiones.pop();
      malas = malas.filter((m) => m !== s.id);
      await revisar("guardar", s);
    }
    if (ultimo !== "frenado") {
      seguidos = 0;
      continue;
    }
    seguidos++;
    const boton = async () => {
      for (let i = 0; i < 3 && ultimo === "frenado"; i++) if (!(await deshacer())) break;
    };
    if (cliente === "atento") await (malas.length ? arreglar() : boton());
    if (cliente === "boton" || (cliente === "despistado" && seguidos >= 3)) {
      await boton();
      if (ultimo === "frenado" && malas.length) await arreglar(); // no hay manera: llama a Marcos
      seguidos = 0;
    }
  }
  rmSync(dir, { recursive: true, force: true });
  return revisiones;
}

async function main() {
  const salida = resolve(arg("salida") ?? "resultados/mes");
  mkdirSync(salida, { recursive: true });
  // hacerlas tarda un par de minutos: si ya están de otra vez, se usan
  const raras = existsSync("resultados/tmp/fotos-raras/pesada.png") ? resolve("resultados/tmp/fotos-raras") : await prepararFotosRaras(resolve("resultados/tmp/fotos-raras"));
  const buenas = await hacerFotos(12);
  const foto = (cual: string): Buffer => {
    if (cual.startsWith("buena-")) return buenas[Number(cual.slice(6)) - 1];
    if (cual === "gps") return conExif(buenas[9], { lat: 39.86, lon: -4.02 });
    if (cual === "heic") return readFileSync("src/guardian/fotos-de-prueba/iphone.heic");
    return readFileSync(join(raras, `${cual}.png`));
  };
  const hasta = Number(arg("hasta") ?? GUION.length);
  const clientes = CLIENTES.filter((c) => !arg("cliente") || arg("cliente") === c);
  const todo = await Promise.all(clientes.map((c) => pasarMes(c, GUION.slice(0, hasta), foto, salida)));
  console.table(Object.fromEntries(clientes.map((c, i) => { const { sinPublicar, perdidos, ...k } = contarMes(todo[i]); return [c, { ...k, sinPublicar: sinPublicar.join(" "), perdidos: perdidos.join(" ") }]; })));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
