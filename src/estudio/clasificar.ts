// Ampliación 1: estudio de cambios reales hechos desde Pages CMS en webs públicas de GitHub.
// Aquí solo hay funciones puras (sin red): leer el mensaje del cambio, decidir si se publicó,
// clasificar los archivos tocados, ver cómo se arregló un fallo y sacar las cifras.

/** Lo que Pages CMS escribe en cada cambio (src/lib/commit-message.ts de pages-cms, v3). */
const MENSAJE = /^(Create|Update|Delete) (.+) \(via Pages CMS\)$/;
const RENOMBRAR = /^Rename (.+) to (.+) \(via Pages CMS\)$/;
const ACCIONES = { Create: "crear", Update: "modificar", Delete: "borrar" } as const;

export type Accion = "crear" | "modificar" | "borrar" | "renombrar";

/** Lee la primera línea del mensaje. Devuelve null si no es un cambio de contenido hecho desde el panel. */
export function leerMensaje(mensaje: string): { accion: Accion; rutas: string[] } | null {
  const linea = mensaje.split("\n")[0].trim();
  let r: { accion: Accion; rutas: string[] } | null = null;
  const m = MENSAJE.exec(linea);
  if (m) r = { accion: ACCIONES[m[1] as keyof typeof ACCIONES], rutas: [m[2]] };
  const n = RENOMBRAR.exec(linea);
  if (n) r = { accion: "renombrar", rutas: [n[1], n[2]] };
  // La configuración del panel la cambia quien programa la web, no el cliente.
  if (r && r.rutas.some((x) => x.endsWith(".pages.yml"))) return null;
  return r;
}

// ---------------------------------------------------------------------------------------------
// ¿Se publicó? GitHub guarda dos cosas por cambio: «statuses» (Netlify, Vercel, Cloudflare…)
// y «check runs» (GitHub Actions, GitHub Pages).

export interface Estado {
  context: string;
  state: string; // success | failure | error | pending
}
export interface Comprobacion {
  app: string; // p. ej. github-actions, vercel, netlify
  name: string;
  conclusion: string | null; // null = sigue en marcha
}
export type Publicacion = "publicado" | "fallo" | "pendiente" | "sin-dato";

function plataforma(texto: string): string {
  const t = texto.toLowerCase();
  if (t.includes("netlify")) return "netlify";
  if (t.includes("vercel")) return "vercel";
  if (t.includes("cloudflare")) return "cloudflare";
  if (t.includes("pages build and deployment")) return "github-pages";
  if (t.includes("github-actions")) return "github-actions";
  return "otra";
}

/** Nombres de comprobaciones de GitHub Actions que generan o publican la web (no lint, tests, lighthouse…). */
const PUBLICA = /build|deploy|publish|pages|jekyll|hugo|astro|eleventy|11ty|gatsby|vercel|netlify|cloudflare/i;

/** `soloPublicar`: ignora las comprobaciones de GitHub Actions que no generan ni publican la web. */
export function resultadoPublicacion(estados: Estado[], comprobaciones: Comprobacion[], soloPublicar = false): { estado: Publicacion; plataformas: string[] } {
  const pasos: { plataforma: string; r: "bien" | "mal" | "enMarcha" | "nada" }[] = [];
  for (const e of estados) {
    const r = e.state === "success" ? "bien" : e.state === "failure" || e.state === "error" ? "mal" : "enMarcha";
    pasos.push({ plataforma: plataforma(e.context), r });
  }
  for (const c of comprobaciones) {
    if (soloPublicar && c.app === "github-actions" && !PUBLICA.test(c.name)) continue;
    // GitHub Pages sale como una comprobación de github-actions con ese nombre.
    const p = plataforma(c.name) === "github-pages" ? "github-pages" : plataforma(c.app);
    const r = c.conclusion === null ? "enMarcha" : c.conclusion === "success" ? "bien" : ["failure", "timed_out", "startup_failure"].includes(c.conclusion) ? "mal" : "nada";
    pasos.push({ plataforma: p, r });
  }
  const contados = pasos.filter((p) => p.r !== "nada"); // cancelado, omitido o neutro no dicen nada
  const plataformas = [...new Set(contados.map((p) => p.plataforma))];
  let estado: Publicacion = "sin-dato";
  if (contados.some((p) => p.r === "mal")) estado = "fallo";
  else if (contados.some((p) => p.r === "enMarcha")) estado = "pendiente";
  else if (contados.some((p) => p.r === "bien")) estado = "publicado";
  return { estado, plataformas };
}

// ---------------------------------------------------------------------------------------------
// Qué archivos tocó el cambio.

const FOTOS = new Set(["jpg", "jpeg", "png", "gif", "webp", "avif", "svg", "heic", "heif", "tif", "tiff", "bmp"]);

export interface Archivo {
  filename: string;
  status: string; // added | modified | removed | renamed
  additions: number;
  deletions: number;
}
export interface Foto {
  formato: string;
  bytes?: number;
}

function extension(ruta: string): string {
  const punto = ruta.lastIndexOf(".");
  return punto < 0 ? "" : ruta.slice(punto + 1).toLowerCase();
}

/** `tamanos`: bytes de cada foto subida, si se conocen (se leen aparte). */
export function clasificarArchivos(archivos: Archivo[], tamanos: Record<string, number> = {}) {
  const fotos: Foto[] = [];
  const contenido: string[] = [];
  for (const a of archivos) {
    const ext = extension(a.filename);
    if (FOTOS.has(ext)) {
      if (a.status !== "removed") fotos.push(tamanos[a.filename] !== undefined ? { formato: ext === "jpeg" ? "jpg" : ext, bytes: tamanos[a.filename] } : { formato: ext === "jpeg" ? "jpg" : ext });
    } else contenido.push(ext || "sin-extension");
  }
  const tipo = fotos.length && contenido.length ? "mixto" : fotos.length ? "foto" : contenido.length ? "contenido" : "otro";
  return { tipo: tipo as "mixto" | "foto" | "contenido" | "otro", fotos, contenido: [...new Set(contenido)] };
}

// ---------------------------------------------------------------------------------------------
// Un registro por cambio (de una web, ordenados por fecha).

export interface Registro {
  repo: string;
  sha: string;
  fecha: string;
  panel: boolean; // true si lo hizo el panel (cliente); false si fue otra persona (programador)
  antes?: Publicacion; // cómo estaba la publicación del cambio anterior (el «padre» en Git)
  extra?: boolean; // true: no es de la muestra, solo se añade para ver cómo se arregló un fallo
  accion?: Accion;
  estado: Publicacion;
  plataformas: string[];
  tipo?: "mixto" | "foto" | "contenido" | "otro";
  fotos?: Foto[];
  contenido?: string[];
}

/** Tras el fallo en `i`, ¿se volvió a publicar? ¿quién lo arregló, cuánto tardó y cuántos cambios fallidos seguidos hubo? */
export function recuperacion(regs: Registro[], i: number) {
  let intentos = 0;
  for (let j = i; j < regs.length; j++) {
    if (regs[j].estado === "fallo") intentos++;
    if (regs[j].estado === "publicado") {
      const minutos = Math.round((Date.parse(regs[j].fecha) - Date.parse(regs[i].fecha)) / 60000);
      return { arreglado: true, porPanel: regs[j].panel, minutos, intentos };
    }
  }
  return { arreglado: false, porPanel: false, minutos: null, intentos };
}

function mediana(xs: number[]): number | null {
  if (!xs.length) return null;
  const o = [...xs].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : Math.round((o[m - 1] + o[m]) / 2);
}

/** Cifras para la memoria. `regs` puede mezclar webs; dentro de cada web se ordenan por fecha. */
export function resumir(regs: Registro[]) {
  const porWeb = new Map<string, Registro[]>();
  for (const r of regs) porWeb.set(r.repo, [...(porWeb.get(r.repo) ?? []), r]);
  const panel = regs.filter((r) => r.panel && !r.extra);
  const conDato = panel.filter((r) => r.estado === "publicado" || r.estado === "fallo");
  const fallos = conDato.filter((r) => r.estado === "fallo");

  const fotosPorFormato: Record<string, number> = {};
  let fotosDeMasDe5MB = 0;
  for (const f of panel.flatMap((r) => r.fotos ?? [])) {
    fotosPorFormato[f.formato] = (fotosPorFormato[f.formato] ?? 0) + 1;
    if ((f.bytes ?? 0) > 5 * 1024 * 1024) fotosDeMasDe5MB++;
  }

  // Cada racha de fallos se cuenta una vez: desde el primer fallo hasta que se vuelve a publicar.
  const arreglos = { rachas: 0, sinArreglar: 0, porPanel: 0, porProgramador: 0, medianaMinutos: null as number | null };
  const minutos: number[] = [];
  let websConAlgunFallo = 0;
  for (const lista of porWeb.values()) {
    lista.sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha));
    let hubo = false;
    for (let i = 0; i < lista.length; i++) {
      const empieza = lista[i].panel && !lista[i].extra && lista[i].estado === "fallo" && (i === 0 || lista[i - 1].estado !== "fallo");
      if (!empieza) continue;
      hubo = true;
      arreglos.rachas++;
      const r = recuperacion(lista, i);
      if (!r.arreglado) arreglos.sinArreglar++;
      else {
        if (r.porPanel) arreglos.porPanel++;
        else arreglos.porProgramador++;
        minutos.push(r.minutos!);
      }
    }
    if (hubo) websConAlgunFallo++;
  }
  arreglos.medianaMinutos = mediana(minutos);

  const contar = (xs: string[]) => xs.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {});
  return {
    webs: porWeb.size,
    cambiosPanel: panel.length,
    conDato: conDato.length,
    fallos: fallos.length,
    rompen: fallos.filter((r) => r.antes === "publicado").length, // la web iba bien y este cambio la rompió
    llegaYaRota: fallos.filter((r) => r.antes === "fallo").length, // ya fallaba antes de este cambio
    // la tasa buena: de los cambios hechos con la web funcionando, cuántos la rompen (hace falta «antes» en todos)
    tasaRompe: (() => {
      const conWebBien = conDato.filter((r) => r.antes === "publicado");
      const rompen = conWebBien.filter((r) => r.estado === "fallo").length;
      return { conWebBien: conWebBien.length, rompen, porcentaje: conWebBien.length ? Math.round((1000 * rompen) / conWebBien.length) / 10 : null };
    })(),
    porcentajeFallos: conDato.length ? Math.round((1000 * fallos.length) / conDato.length) / 10 : null,
    websConAlgunFallo,
    porAccion: contar(panel.map((r) => r.accion ?? "?")),
    porTipo: contar(panel.map((r) => r.tipo ?? "?")),
    fallosPorTipo: contar(fallos.map((r) => r.tipo ?? "?")),
    plataformas: contar(conDato.flatMap((r) => r.plataformas)),
    fotosPorFormato,
    fotosDeMasDe5MB,
    arreglos,
  };
}
