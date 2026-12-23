// Ampliación 6: reglas sacadas de lo que el cliente ya tiene puesto (cuarta fuente de reglas).
// Si todos los títulos de las obras miden entre 8 y 40 letras, un título de 300 es raro: no se frena
// (la web puede aguantarlo), pero se avisa. Es la idea de Daikon (reglas que «siempre se cumplen» vistas
// en los datos), aplicada al contenido de una web. Solo textos y números: es lo que se puede medir bien.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { formatoDe, leerDatos } from "./datos.js";
import { archivoDelPanel, type CampoPanel, type Ruta } from "./panel.js";

export const MIN_EJEMPLOS = 3; // con menos, cualquier «regla» es casualidad
// Holgura fija, además del margen: con 3 títulos de 17 a 20 letras, uno de 32 es normal (caso ajat-titulo)
export const HOLGURA_LETRAS = 15;
const PARRAFO = 80; // letras: a partir de aquí no es un rótulo ni un título, son frases
/** Cuánto puede medir un texto si el más largo que hay mide «max»: la mitad más, o el doble si son frases (solo ocupan una línea más). */
export const topeDeLetras = (max: number, margen = 0.5) => Math.max(max * (1 + (max >= PARRAFO ? margen * 2 : margen)), max + HOLGURA_LETRAS);
export const CABE_SIEMPRE = 30; // letras: un texto así de corto cabe en casi cualquier hueco (webs nuevas, 22-12: «Material», de 9 a 25)
export const HOLGURA_PALABRA = 5;

export interface Valor {
  archivo: string;
  ruta: Ruta;
  valor: any;
}
export interface ValoresDeCampo {
  etiqueta: string; // «Obras › Fotos › Pie»
  tipo: string; // el «type» del panel
  valores: Valor[];
}

const TEXTOS = ["string", "text"];

/**
 * Todos los valores de cada campo del panel, en todas las entradas de cada colección y en todos los
 * elementos de cada lista. La clave es «posición en content:nombres» (0:fotos.pie), la misma para la
 * primera foto que para la décima.
 */
export function valoresDelContenido(carpeta: string, archivoPanel: string): Map<string, ValoresDeCampo> {
  const panel = archivoDelPanel(join(carpeta, archivoPanel));
  const limpia = (p: string) => String(p).replace(/^\/+|\/+$/g, "");
  const salida = new Map<string, ValoresDeCampo>();
  for (const [n, entrada] of (panel.content ?? []).entries()) {
    let archivos: string[] = [];
    if (entrada.type === "file") archivos = [limpia(entrada.path)];
    else if (entrada.type === "collection" && existsSync(join(carpeta, limpia(entrada.path))))
      archivos = readdirSync(join(carpeta, limpia(entrada.path))).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).sort().map((f) => `${limpia(entrada.path)}/${f}`);
    for (const archivo of archivos.filter((a) => existsSync(join(carpeta, a)))) {
      const datos = leerDatos(join(carpeta, archivo), formatoDe(archivo, entrada.format));
      // un archivo que es una lista entera (noticias.json = [ … ]): cada elemento con sus campos
      if (Array.isArray(datos)) datos.forEach((x, i) => recorrer(entrada.fields ?? [], x, [i], `${n}:`, entrada.label ?? entrada.name, archivo, salida));
      else recorrer(entrada.fields ?? [], datos, [], `${n}:`, entrada.label ?? entrada.name, archivo, salida);
    }
  }
  return salida;
}

function recorrer(defs: CampoPanel[], obj: any, ruta: Ruta, clave: string, etiqueta: string, archivo: string, salida: Map<string, ValoresDeCampo>) {
  if (!obj || typeof obj !== "object") return;
  for (const d of defs) {
    const k = clave.endsWith(":") ? clave + d.name : `${clave}.${d.name}`;
    const e = `${etiqueta} › ${d.label ?? d.name}`;
    const v = obj[d.name];
    if (v === undefined || v === null) continue;
    if (d.type === "object" && d.fields) {
      if (Array.isArray(v)) v.forEach((x, i) => recorrer(d.fields!, x, [...ruta, d.name, i], k, e, archivo, salida));
      else recorrer(d.fields, v, [...ruta, d.name], k, e, archivo, salida);
      continue;
    }
    if (!salida.has(k)) salida.set(k, { etiqueta: e, tipo: d.type, valores: [] });
    const lista = salida.get(k)!.valores;
    if (Array.isArray(v)) v.forEach((x, i) => lista.push({ archivo, ruta: [...ruta, d.name, i], valor: x }));
    else lista.push({ archivo, ruta: [...ruta, d.name], valor: v });
  }
}

export interface ReglaDeContenido {
  tipo: "largo" | "palabra" | "rango" | "entero";
  min?: number;
  max?: number;
  ejemplos: number;
}

const largo = (t: string) => Array.from(t).length;
const palabraMasLarga = (t: string) => Math.max(0, ...t.split(/\s+/).map(largo));

/** Lo que cumplen todos los valores de un campo. Sin ejemplos suficientes, nada. */
export function aprender(c: { tipo: string; valores: any[] }): ReglaDeContenido[] {
  const reglas: ReglaDeContenido[] = [];
  if (TEXTOS.includes(c.tipo)) {
    const t = c.valores.filter((v): v is string => typeof v === "string" && v.trim() !== "");
    if (t.length < MIN_EJEMPLOS) return [];
    const l = t.map(largo), p = t.map(palabraMasLarga);
    reglas.push({ tipo: "largo", min: Math.min(...l), max: Math.max(...l), ejemplos: t.length });
    reglas.push({ tipo: "palabra", min: Math.min(...p), max: Math.max(...p), ejemplos: t.length });
  } else if (c.tipo === "number") {
    const n = c.valores.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    if (n.length < MIN_EJEMPLOS) return [];
    reglas.push({ tipo: "rango", min: Math.min(...n), max: Math.max(...n), ejemplos: n.length });
    if (n.every(Number.isInteger)) reglas.push({ tipo: "entero", ejemplos: n.length });
  }
  return reglas;
}

/**
 * Si el valor se sale de lo aprendido, dice cómo (en palabras normales). El margen deja pasar lo que se
 * sale poco: con 0,5, un texto puede medir hasta un 50 % más que el más largo que hay.
 */
export function incumple(r: ReglaDeContenido, v: any, margen = 0.5): string | undefined {
  const min = r.min!, max = r.max!;
  if (r.tipo === "largo" && typeof v === "string" && v.trim()) {
    const n = largo(v);
    // solo «demasiado largo»: un texto corto casi nunca rompe una web (en Víctor daba falsas alarmas)
    if (n > topeDeLetras(max, margen) && n > CABE_SIEMPRE) return `mide ${n} letras y los demás, entre ${min} y ${max}`;
  }
  if (r.tipo === "palabra" && typeof v === "string") {
    const n = palabraMasLarga(v);
    if (n > max * (1 + margen) && n > max + HOLGURA_PALABRA) return `tiene una palabra de ${n} letras y en los demás la más larga tiene ${max}`;
  }
  if (r.tipo === "rango" && typeof v === "number") {
    const holgura = margen * (max - min);
    if (v > max + holgura || v < min - holgura) return `vale ${v} y los demás, entre ${min} y ${max}`;
  }
  if (r.tipo === "entero" && typeof v === "number" && !Number.isInteger(v)) return "tiene decimales y los demás son números enteros";
  return undefined;
}

/**
 * Para el Guardián: cada valor que ha cambiado se compara con lo que hay en el resto de la web publicada
 * (mismo campo, todas las entradas). Es un aviso leve: «es raro», no «está roto».
 */
export function avisosDelContenido(
  antes: string,
  despues: string,
  dif: { cambios: { archivo: string; ruta: Ruta; etiqueta: string; despues: any }[] },
  archivoPanel: string,
  margen = 0.5,
): import("../guardian/comprobaciones.js").Aviso[] {
  const avisos: import("../guardian/comprobaciones.js").Aviso[] = [];
  const publicado = valoresDelContenido(antes, archivoPanel);
  const nuevo = valoresDelContenido(despues, archivoPanel);
  const mismaRuta = (a: Ruta, b: Ruta) => a.length === b.length && a.every((p, i) => p === b[i]);
  for (const c of dif.cambios) {
    // ¿a qué campo del panel pertenece este valor? (la clave no depende de qué obra ni de qué foto sea)
    const clave = [...nuevo].find(([, v]) => v.valores.some((x) => x.archivo === c.archivo && mismaRuta(x.ruta, c.ruta)))?.[0];
    const antesDelCampo = clave && publicado.get(clave);
    if (!antesDelCampo) continue;
    for (const r of aprender({ tipo: antesDelCampo.tipo, valores: antesDelCampo.valores.map((x) => x.valor) })) {
      const por = incumple(r, c.despues, margen);
      if (por) avisos.push({ grave: false, donde: c.etiqueta, que: `es raro: ${por} (en ${r.ejemplos} sitios de la web)`, hacer: "mira en la vista previa que se ve bien; si es un error, corrígelo" });
    }
  }
  return avisos;
}

/** Quita los avisos de «es raro» de un campo que ya tiene otro aviso (más concreto): no se dice dos veces. */
export function sinRarosRepetidos<A extends { donde: string; que: string }>(avisos: A[]): A[] {
  const esRaro = (a: A) => a.que.startsWith("es raro:");
  return avisos.filter((a) => !esRaro(a) || !avisos.some((b) => b !== a && !esRaro(b) && b.donde === a.donde));
}
