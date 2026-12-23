// Idea 5 de la ronda 4: elegir las reglas una a una. El panel propuesto era todo o nada; ahora cada regla
// se puede aceptar o no, se ve cuáles están ya puestas en el panel de la web, y con las elegidas se
// propone el nuevo .pages.yml en una pull request. Las decisiones se apuntan (datos/decisiones-reglas.json)
// para medir en el TFM cuántas reglas acepta de verdad quien hace la web, y cuáles no.
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import { aplicarReglas, sinLasQueYaSeIncumplen, type Regla } from "../cliente-torpe/reglas.js";
import { leerReglas } from "./explicar.js";
import type { Web } from "./registro.js";

/** La regla con la sección del panel buscada por su nombre (el orden del panel puede haber cambiado). */
function situar(doc: YAML.Document, r: Regla): Regla {
  const items = ((doc.get("content") as any)?.items ?? []) as any[];
  const nombre = r.campo.split(/[.›\s«[]/)[0];
  const i = items.findIndex((x) => x.get?.("name") === nombre);
  return i >= 0 && i !== r.defRuta.entrada ? { ...r, defRuta: { ...r.defRuta, entrada: i } } : r;
}

function nodoDe(doc: YAML.Document, r: Regla): any {
  let nodo: any = (doc.get("content") as any)?.items?.[situar(doc, r).defRuta.entrada];
  for (const n of r.defRuta.nombres) nodo = (nodo?.get("fields") as any)?.items?.find((f: any) => f.get("name") === n);
  return nodo;
}

const megas = (v: unknown) => (typeof v === "number" ? v : Number(String(v).replace(/MB$/i, "")));

// leer el panel (YAML) es lento y se mira una vez por regla: se guarda el último leído
let ultimoPanel: { texto: string; doc: ReturnType<typeof YAML.parseDocument> } | undefined;

/** ¿El panel de la web ya tiene esta regla (o una más estricta)? */
export function reglaPuesta(textoPanel: string, r: Regla): boolean {
  if (ultimoPanel?.texto !== textoPanel) ultimoPanel = { texto: textoPanel, doc: YAML.parseDocument(textoPanel) };
  const doc = ultimoPanel.doc;
  if (r.clave === "merge") return doc.getIn(["settings", "content", "merge"]) === true;
  const nodo = nodoDe(doc, r);
  if (!nodo) return false;
  const js = nodo.toJSON();
  switch (r.clave) {
    case "required":
    case "readonly":
      return js[r.clave] === true;
    case "pattern": {
      const actual = typeof js.pattern === "string" ? js.pattern : js.pattern?.regex;
      return typeof actual === "string" && actual.includes(String(r.valor).replace(/^\^|\$$/g, ""));
    }
    case "list.min":
    case "list.max": {
      const v = typeof js.list === "object" ? js.list?.[r.clave.slice(5)] : undefined;
      return v !== undefined && (r.clave === "list.max" ? v <= r.valor : v >= r.valor);
    }
    default: {
      const v = js.options?.[r.clave];
      if (v === undefined) return false;
      if (r.clave === "maxsize") return megas(v) <= megas(r.valor);
      return r.clave.startsWith("max") ? v <= r.valor : v >= r.valor;
    }
  }
}

/** El archivo del panel de la copia de prueba, si está en este ordenador. */
export function panelDeLaCopia(w: Pick<Web, "copia" | "config">): string | undefined {
  const panel = w.config && existsSync(w.config) ? JSON.parse(readFileSync(w.config, "utf-8")).panel ?? ".pages.yml" : ".pages.yml";
  return w.copia && existsSync(join(w.copia, panel)) ? panel : undefined;
}

const medidasLeidas = new Map<string, { hora: number; reglas: Regla[] }>();
/**
 * Las reglas que midió el Cliente Torpe, sin las que lo publicado ya incumple: el panel no dejaría guardar esa
 * página ni sin tocar el campo. Las pruebas de antes del 23-12 no las quitaban al medir, así que se quitan aquí.
 */
export function reglasMedidas(w: Pick<Web, "copia" | "config" | "resultados">): Regla[] {
  const archivo = w.resultados && join(w.resultados, "reglas", "reglas.json");
  if (!archivo || !existsSync(archivo)) return [];
  const hora = statSync(archivo).mtimeMs;
  const antes = medidasLeidas.get(archivo);
  if (antes?.hora === hora) return antes.reglas;
  let reglas = leerReglas(w.resultados!)?.reglas ?? [];
  try {
    const panel = panelDeLaCopia(w);
    if (panel) reglas = sinLasQueYaSeIncumplen(reglas, w.copia!, panel).reglas;
  } catch {
    /* unos datos que no se pueden leer: se enseñan todas */
  }
  medidasLeidas.set(archivo, { hora, reglas });
  return reglas;
}

/** El panel de la web con las reglas elegidas (por su posición en la lista) y nada más. */
export function aplicarElegidas(textoPanel: string, reglas: Regla[], elegidas: number[]): string {
  const doc = YAML.parseDocument(textoPanel);
  return aplicarReglas(textoPanel, elegidas.map((i) => reglas[i]).filter(Boolean).map((r) => situar(doc, r)));
}

/** Apunta qué reglas se aceptaron y cuáles no, para el TFM. */
export function apuntarDecision(web: string, reglas: Regla[], elegidas: number[], yaPuestas: number[], archivo = "datos/decisiones-reglas.jsonl") {
  mkdirSync("datos", { recursive: true });
  const fila = {
    web,
    fecha: new Date().toISOString(),
    aceptadas: elegidas.map((i) => reglas[i]?.campo + " · " + reglas[i]?.clave),
    rechazadas: reglas.map((_, i) => i).filter((i) => !elegidas.includes(i) && !yaPuestas.includes(i)).map((i) => reglas[i].campo + " · " + reglas[i].clave),
    yaPuestas: yaPuestas.length,
  };
  appendFileSync(archivo, JSON.stringify(fila) + "\n");
}
