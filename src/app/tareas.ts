// Tareas largas en segundo plano (preparar una web tarda minutos). Cada tarea es una lista de pasos;
// cada paso es una orden que se lanza como proceso aparte. Lo que escribe se guarda línea a línea, y la
// pantalla lo va enseñando en directo (Server-Sent Events: el navegador deja una conexión abierta y
// el servidor le manda cada línea nueva).
import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { token } from "./github.js";
import { guardarJson } from "./guardar.js";

export interface Paso {
  titulo: string;
  orden: string;
  args: string[];
  cwd?: string;
  /** Códigos de salida que no son un error (el Guardián sale con 1 cuando frena un cambio). */
  codigosBien?: number[];
  /** Este paso lee GitHub y necesita el token. Los demás no lo reciben: pueden ejecutar código de una web ajena. */
  conToken?: boolean;
}

export type EstadoTarea = "esperando" | "en-curso" | "bien" | "mal";

export interface Tarea {
  id: string;
  titulo: string;
  webId: string;
  pasos: Paso[];
  pasoActual: number;
  estado: EstadoTarea;
  lineas: string[];
  inicio: number;
  fin?: number;
  /** Se llama al acabar bien (p. ej. para apuntar la web en el registro). */
  alAcabar?: () => void;
  /** Aviso del Guardián para enseñarlo al acabar (pantalla «Probar un cambio»). */
  aviso?: string;
  /** A dónde ir al acabar, si no es la ficha de una web (Herramientas). */
  resultado?: { url: string; texto: string };
  /** Si sale mal, a dónde volver para intentarlo otra vez (con el formulario ya relleno). */
  volver?: string;
}

const CARPETA = "datos/tareas";
const tareas = new Map<string, Tarea>();

// Las tareas terminadas se guardan en disco (datos/tareas/<id>.json y .log) para verlas tras reiniciar.
if (existsSync(CARPETA))
  for (const f of readdirSync(CARPETA).filter((x) => x.endsWith(".json"))) {
    try {
      const t: Tarea = JSON.parse(readFileSync(join(CARPETA, f), "utf-8"));
      const log = join(CARPETA, `${t.id}.log`);
      t.lineas = existsSync(log) ? readFileSync(log, "utf-8").replace(/\n$/, "").split("\n").slice(-5000) : [];
      if (t.estado === "en-curso") {
        // la app se cerró mientras trabajaba: ya no hay nadie haciéndola
        t.estado = "mal";
        t.fin = t.inicio;
        t.lineas.push("La app se cerró antes de acabar.", "Qué hacer: vuelve a empezarla. Se hace en una copia, así que no se ha estropeado nada.", "Se ha parado.");
      }
      tareas.set(t.id, t);
    } catch {
      /* un archivo dañado no impide arrancar */
    }
  }
export const avisos = new EventEmitter(); // «linea:<id>» y «fin:<id>»
avisos.setMaxListeners(100);

export function tarea(id: string) {
  return tareas.get(id);
}

export function todas(): Tarea[] {
  return [...tareas.values()].sort((a, b) => b.inicio - a.inicio);
}

/** La tarea en curso de una web, si la hay (no se lanzan dos a la vez sobre la misma copia). */
export function enCurso(webId: string) {
  return todas().find((t) => t.webId === webId && t.estado === "en-curso");
}

function escribir(t: Tarea, linea: string) {
  t.lineas.push(linea);
  if (t.lineas.length > 5000) t.lineas.splice(0, t.lineas.length - 5000);
  try {
    appendFileSync(join(CARPETA, `${t.id}.log`), linea + "\n");
  } catch {
    /* el registro en disco es solo una copia */
  }
  avisos.emit(`linea:${t.id}`, linea);
}

export function lanzar(datos: Omit<Tarea, "id" | "pasoActual" | "estado" | "lineas" | "inicio">): Tarea {
  mkdirSync(CARPETA, { recursive: true });
  const id = `${new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14)}-${datos.webId}`;
  const t: Tarea = { ...datos, id, pasoActual: 0, estado: "en-curso", lineas: [], inicio: Date.now() };
  tareas.set(id, t);
  guardar(t); // ya al empezar: si la app se cierra a mitad, al volver se ve que se quedó sin acabar
  void correr(t);
  return t;
}

async function correr(t: Tarea) {
  for (let i = 0; i < t.pasos.length; i++) {
    t.pasoActual = i;
    const p = t.pasos[i];
    escribir(t, `== ${p.titulo}`);
    const codigo = await new Promise<number>((ok) => {
      const { GITHUB_TOKEN, GH_TOKEN, ...sinToken } = process.env;
      const hijo = spawn(p.orden, p.args, { cwd: p.cwd, env: { ...sinToken, FORCE_COLOR: "0", ...(p.conToken ? { GITHUB_TOKEN: token() ?? "" } : {}) } });
      // un lector para cada salida: junta los trozos hasta tener la línea entera (y no parte las tildes)
      for (const salida of [hijo.stdout, hijo.stderr]) createInterface({ input: salida }).on("line", (l) => escribir(t, l.replace(/\x1b\[[0-9;]*m/g, "")));
      hijo.on("error", (e) => {
        escribir(t, `No se pudo lanzar «${p.orden}»: ${e.message}`);
        ok(127);
      });
      hijo.on("close", (c) => ok(c ?? 1));
    });
    if (codigo !== 0 && !(p.codigosBien ?? []).includes(codigo)) {
      escribir(t, `✗ «${p.titulo}» ha fallado (código ${codigo}).`);
      return terminar(t, "mal");
    }
  }
  try {
    t.alAcabar?.();
  } catch (e: any) {
    escribir(t, `✗ ${e.message}`);
    return terminar(t, "mal");
  }
  terminar(t, "bien");
}

function guardar(t: Tarea) {
  const { lineas, alAcabar, ...datos } = t;
  try {
    guardarJson(join(CARPETA, `${t.id}.json`), datos);
  } catch {
    /* disco lleno o archivo bloqueado: la tarea sigue igual, y la app no se puede caer por esto */
  }
}

function terminar(t: Tarea, estado: EstadoTarea) {
  t.estado = estado;
  t.fin = Date.now();
  escribir(t, estado === "bien" ? "✓ Terminado." : "Se ha parado.");
  guardar(t);
  avisos.emit(`fin:${t.id}`, estado);
}
