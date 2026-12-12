// Ampliación 1: recoge de GitHub cambios hechos desde Pages CMS en webs públicas y mira si se publicaron.
// Solo LEE repositorios públicos. Uso: npm run estudio -- [--desde 2026-01] [--hasta 2026-12] [--webs 150] [--cambios 40] [--por-dia]
//
// Todo lo que se pide a GitHub se guarda en datos/estudio/ (no se sube: son datos de webs de otras
// personas), así que si se corta se puede volver a lanzar y sigue donde iba. Al final escribe solo
// cifras agregadas, sin nombres de webs, en resultados/estudio/resumen.json.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { token } from "../app/github.js";
import { clasificarArchivos, leerMensaje, resultadoPublicacion, resumir, type Registro } from "./clasificar.js";

const API = "https://api.github.com";
const DIR = join("datos", "estudio");
const SALIDA = join("resultados", "estudio");

/** "2026-10".."2026-12" → un rango de fechas por mes, en el formato de la búsqueda de GitHub. */
export function meses(desde: string, hasta: string): string[] {
  const out: string[] = [];
  let [a, m] = desde.split("-").map(Number);
  const [af, mf] = hasta.split("-").map(Number);
  while (a < af || (a === af && m <= mf)) {
    const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate(); // día 0 del mes siguiente = último de este
    const mm = String(m).padStart(2, "0");
    out.push(`${a}-${mm}-01..${a}-${mm}-${ultimo}`);
    m++;
    if (m > 12) (m = 1), a++;
  }
  return out;
}

/** "2026-02" → cada día del mes ("2026-02-01", …). Para la búsqueda por días. */
export function dias(mes: string): string[] {
  const [a, m] = mes.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return Array.from({ length: ultimo }, (_, i) => `${mes}-${String(i + 1).padStart(2, "0")}`);
}

/** Milisegundos que hay que esperar para no gastar las consultas de la hora. `reinicio` en segundos. */
export function esperaPorLimite(l: { restantes: number; reinicio: number }, ahora = Date.now()): number {
  if (l.restantes > 20) return 0;
  return Math.max(0, l.reinicio * 1000 - ahora + 1000);
}

/** Tramos de 7 días a partir de `fecha`. GitHub da la lista de cambios de más nuevo a más viejo,
 *  así que para ver los que vinieron justo después de un fallo hay que pedirlos por tramos. */
export function ventanasDespues(fecha: string, n: number): { desde: string; hasta: string }[] {
  const semana = 7 * 24 * 3600 * 1000;
  const t = Date.parse(fecha);
  return Array.from({ length: n }, (_, i) => ({ desde: new Date(t + i * semana).toISOString(), hasta: new Date(t + (i + 1) * semana).toISOString() }));
}

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Pide a GitHub con reintentos. Devuelve null si el recurso no existe o no se puede leer. */
async function api(ruta: string): Promise<any> {
  const t = token();
  for (let intento = 0; intento < 6; intento++) {
    const r = await fetch(API + ruta, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "tfm-estudio", "X-GitHub-Api-Version": "2022-11-28", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    }).catch(() => undefined);
    if (!r) {
      await dormir(5000);
      continue;
    }
    const restantes = Number(r.headers.get("x-ratelimit-remaining") ?? 100);
    const reinicio = Number(r.headers.get("x-ratelimit-reset") ?? 0);
    if (r.ok) {
      const espera = esperaPorLimite({ restantes, reinicio });
      if (espera) {
        console.log(`  límite de GitHub: espero ${Math.round(espera / 60000)} min`);
        await dormir(espera);
      }
      return r.json();
    }
    if (r.status === 403 || r.status === 429) {
      // límite «secundario» (pedir muy deprisa) o el de la hora
      const s = Number(r.headers.get("retry-after") ?? 0) * 1000 || esperaPorLimite({ restantes, reinicio }) || 60_000;
      console.log(`  GitHub pide esperar ${Math.round(s / 1000)} s`);
      await dormir(s);
      continue;
    }
    if ([404, 409, 410, 422, 451].includes(r.status)) return null; // borrado, vacío o bloqueado
    await dormir(5000);
  }
  return null;
}

/** Igual que api(), pero guardando la respuesta en datos/estudio/cache/ para no pedirla dos veces. */
async function apiGuardada(ruta: string): Promise<any> {
  const archivo = join(DIR, "cache", createHash("sha1").update(ruta).digest("hex") + ".json");
  if (existsSync(archivo)) return JSON.parse(readFileSync(archivo, "utf-8"));
  const v = await api(ruta);
  mkdirSync(join(DIR, "cache"), { recursive: true });
  writeFileSync(archivo, JSON.stringify(v));
  return v;
}

interface Encontrado {
  repo: string;
  sha: string;
  fecha: string;
  mensaje: string;
}

/** Paso 1: busca los cambios «(via Pages CMS)» mes a mes. */
async function buscar(rangos: string[], paginas = 10): Promise<Encontrado[]> {
  const todos = new Map<string, Encontrado>();
  for (const rango of rangos) {
    for (let pagina = 1; pagina <= paginas; pagina++) {
      const q = encodeURIComponent(`"(via Pages CMS)" committer-date:${rango}`);
      const r = await apiGuardada(`/search/commits?q=${q}&sort=committer-date&order=desc&per_page=100&page=${pagina}`);
      await dormir(2500); // la búsqueda admite 30 por minuto, y frena antes si se va deprisa
      const items: any[] = r?.items ?? [];
      for (const it of items) {
        if (!leerMensaje(it.commit.message)) continue;
        todos.set(it.sha, { repo: it.repository.full_name, sha: it.sha, fecha: it.commit.committer.date, mensaje: it.commit.message });
      }
      if (pagina === 1) console.log(`${rango}: ${r?.total_count ?? 0} resultados`);
      if (items.length < 100) break;
    }
  }
  return [...todos.values()];
}

/** Paso 2: cómo acabó la publicación de un cambio. `todas` cuenta cualquier comprobación (también
 *  lint, tests o lighthouse); la cifra principal es la otra, solo lo que genera o publica la web. */
async function publicacion(repo: string, sha: string) {
  const st = await apiGuardada(`/repos/${repo}/commits/${sha}/status`);
  const ck = await apiGuardada(`/repos/${repo}/commits/${sha}/check-runs?per_page=100`);
  const estados = (st?.statuses ?? []).map((s: any) => ({ context: s.context, state: s.state }));
  const comprobaciones = (ck?.check_runs ?? []).map((c: any) => ({ app: c.app?.slug ?? "", name: c.name, conclusion: c.conclusion }));
  return { ...resultadoPublicacion(estados, comprobaciones, true), todas: resultadoPublicacion(estados, comprobaciones).estado };
}

/** Cómo estaba la web justo antes del cambio: la publicación del cambio anterior en Git (el «padre»). */
async function antes(repo: string, sha: string) {
  const c = await apiGuardada(`/repos/${repo}/commits/${sha}`);
  const padre = c?.parents?.[0]?.sha;
  return padre ? (await publicacion(repo, padre)).estado : "sin-dato";
}

/** Paso 3: tamaño de una foto subida (GitHub lo da al pedir el archivo en ese cambio). */
async function tamano(repo: string, ruta: string, sha: string): Promise<number | undefined> {
  const r = await apiGuardada(`/repos/${repo}/contents/${ruta.split("/").map(encodeURIComponent).join("/")}?ref=${sha}`);
  return typeof r?.size === "number" ? r.size : undefined;
}

function argumento(nombre: string, porDefecto: string): string {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : porDefecto;
}

async function main() {
  const desde = argumento("desde", "2026-01");
  const hasta = argumento("hasta", "2026-12");
  const maxWebs = Number(argumento("webs", "150"));
  const maxCambios = Number(argumento("cambios", "40"));
  if (!token()) console.log("Aviso: sin token de GitHub solo hay 60 consultas por hora. Pon uno en la app (pantalla Token).");

  // Con --por-dia se toman los 100 cambios más recientes de cada día: la muestra se reparte por todo
  // el año en vez de quedarse con los últimos días de cada mes (un mes puede tener más de 20.000).
  const porDia = process.argv.includes("--por-dia");
  const rangos = porDia ? meses(desde, hasta).flatMap((r) => dias(r.slice(0, 7))) : meses(desde, hasta);
  const encontrados = await buscar(rangos, porDia ? 1 : 10);
  mkdirSync(DIR, { recursive: true });
  writeFileSync(join(DIR, `encontrados${porDia ? "-por-dia" : ""}.json`), JSON.stringify(encontrados, null, 1));

  // Se dejan fuera el propio Pages CMS y las webs con menos de 3 cambios (pruebas de un día).
  const porWeb = new Map<string, Encontrado[]>();
  for (const e of encontrados) if (!e.repo.startsWith("pages-cms/")) porWeb.set(e.repo, [...(porWeb.get(e.repo) ?? []), e]);
  const webs = [...porWeb.entries()].filter(([, l]) => l.length >= 3).sort((a, b) => b[1].length - a[1].length).slice(0, maxWebs);
  console.log(`${encontrados.length} cambios en ${porWeb.size} webs; se estudian ${webs.length} webs (con 3 cambios o más)`);

  const registros: Registro[] = [];
  const conTodas: Registro[] = []; // los mismos cambios, contando cualquier comprobación (para comparar)
  let n = 0;
  for (const [repo, lista] of webs) {
    n++;
    const recientes = lista.sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha)).slice(0, maxCambios);
    const propios: Registro[] = [];
    for (const e of recientes) {
      const m = leerMensaje(e.mensaje)!;
      const p = await publicacion(repo, e.sha);
      const archivos = m.rutas.slice(-1).map((f) => ({ filename: f, status: m.accion === "borrar" ? "removed" : "added", additions: 0, deletions: 0 }));
      const c = clasificarArchivos(archivos);
      if (c.fotos.length && m.accion !== "borrar") c.fotos[0].bytes = await tamano(repo, m.rutas.slice(-1)[0], e.sha);
      const r: Registro = { repo, sha: e.sha, fecha: e.fecha, panel: true, accion: m.accion, estado: p.estado, plataformas: p.plataformas, ...c };
      // «antes» en todos los cambios con dato (no solo en los fallos): así sale la tasa de los que rompen
      // una web que iba bien. Si el cambio anterior también está en la muestra, ya está en la caché.
      if (p.estado === "fallo" || p.estado === "publicado") r.antes = await antes(repo, e.sha);
      propios.push(r);
      conTodas.push({ ...r, estado: p.todas, antes: undefined });
    }
    // Paso 4: tras cada fallo, los cambios que vinieron después (de quien sea) hasta que se vuelve a publicar.
    for (const f of propios.filter((r) => r.estado === "fallo")) {
      let arreglado = false;
      for (const v of ventanasDespues(f.fecha, 4)) {
        const tramo: any[] = (await apiGuardada(`/repos/${repo}/commits?since=${encodeURIComponent(v.desde)}&until=${encodeURIComponent(v.hasta)}&per_page=100`)) ?? [];
        for (const s of tramo.reverse()) {
          if (s.sha === f.sha || Date.parse(s.commit.committer.date) <= Date.parse(f.fecha)) continue;
          const ya = propios.find((r) => r.sha === s.sha) ?? registros.find((r) => r.sha === s.sha);
          if (ya) {
            if (ya.estado === "publicado") arreglado = true;
            if (arreglado) break;
            continue;
          }
          const p = await publicacion(repo, s.sha);
          registros.push({ repo, sha: s.sha, fecha: s.commit.committer.date, panel: !!leerMensaje(s.commit.message), extra: true, estado: p.estado, plataformas: p.plataformas });
          if (p.estado === "publicado") {
            arreglado = true;
            break;
          }
        }
        if (arreglado) break;
      }
    }
    registros.push(...propios);
    console.log(`[${n}/${webs.length}] ${propios.length} cambios, ${propios.filter((r) => r.estado === "fallo").length} con fallo`);
  }

  // Los registros completos se quedan en el ordenador; fuera solo salen cifras sin nombres.
  writeFileSync(join(DIR, `registros${porDia ? "-por-dia" : ""}.json`), JSON.stringify(registros, null, 1));
  const resumen = { fecha: new Date().toISOString(), periodo: `${desde}..${hasta}`, muestra: porDia ? "100 más recientes de cada día" : "1000 más recientes de cada mes", cambiosEncontrados: encontrados.length, websEncontradas: porWeb.size, limites: { maxWebs, maxCambios }, ...resumir(registros), contandoCualquierComprobacion: (({ conDato, fallos, porcentajeFallos, websConAlgunFallo }) => ({ conDato, fallos, porcentajeFallos, websConAlgunFallo }))(resumir(conTodas)) };
  mkdirSync(SALIDA, { recursive: true });
  writeFileSync(join(SALIDA, `resumen${porDia ? "-por-dia" : ""}.json`), JSON.stringify(resumen, null, 2));
  console.log(JSON.stringify(resumen, null, 2));
}

if (process.argv[1]?.endsWith("recoger.ts")) main();
