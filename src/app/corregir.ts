// Corregir en la app un cambio que ha frenado el Guardián (24-12), sin abrir el panel: se leen los campos que el
// cliente ha cambiado, se cambia lo que haga falta y se guarda como lo guardaría el panel. La pantalla está en
// paginas/corregir.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { escribirDatos, leerDatos } from "../cliente-torpe/datos.js";
import type { CampoPanel } from "../cliente-torpe/panel.js";
import { type Cambio, diferencias, textosDelPanel } from "../guardian/cambios.js";
import type { Resultado } from "../guardian/resultado.js";
import { porQueNoCabe } from "./buscar.js";

type Aviso = Resultado["avisos"][number];

export interface CampoACorregir extends Pick<Cambio, "archivo" | "formato" | "ruta" | "etiqueta" | "def"> {
  clave: string;
  valor: string; // lo que ha puesto el cliente
  publicado?: string; // lo que se ve hoy en la web; nada si es nuevo o si ya es lo mismo
  aviso?: Aviso;
}

// de un solo valor, como en «Probar un cambio»: las listas y los bloques se cambian mejor en el panel
const SENCILLOS = new Set(["string", "text", "rich-text", "code", "number", "date", "select", "boolean", "image", "file"]);
const sencillo = (v: unknown) => v === undefined || v === null || ["string", "number", "boolean"].includes(typeof v);

/** El valor tal como se escribe en la casilla. */
export const textoDeValor = (v: unknown): string => (v === undefined || v === null ? "" : typeof v === "boolean" ? (v ? "sí" : "no") : typeof v === "number" ? String(v).replace(".", ",") : String(v));

/** Lo escrito en la casilla, como lo guardaría el panel; o por qué no lo dejaría guardar. */
export function leerValor(texto: string, def: CampoPanel | undefined): { valor?: unknown; error?: string } {
  if (!texto.trim()) return def?.required ? { error: "no puede quedarse vacío" } : { valor: def?.type === "string" || def?.type === "text" ? "" : undefined };
  if (def?.type === "number") {
    const escrito = texto.trim();
    // «1.200» son mil doscientos para quien lo escribe y 1,2 para el ordenador: se pregunta
    if (/^[1-9]\d{0,2}\.\d{3}$/.test(escrito)) return { error: `no se sabe si es ${escrito.replace(".", "")} o ${String(Number(escrito)).replace(".", ",")}: escríbelo sin punto` };
    const n = Number(escrito.replace(",", "."));
    return !Number.isFinite(n) ? { error: "tiene que ser un número" } : { valor: n };
  }
  if (def?.type === "boolean") return { valor: /^(sí|si|true|1)$/i.test(texto.trim()) };
  if (def?.type === "string") texto = texto.replace(/\s*\n\s*/g, " ").trim(); // en el panel es una sola línea
  const error = porQueNoCabe(texto, def);
  return error ? { error } : { valor: texto };
}

/**
 * Los campos que se pueden corregir, comparando lo publicado con lo que ha guardado el cliente: primero los que ha
 * señalado el Guardián. Si ya se publicó con un aviso no hay diferencia, y el campo se busca por su nombre.
 */
export function camposPorCorregir(publicada: string, delCliente: string, avisos: Aviso[]): { frenados: CampoACorregir[]; otros: CampoACorregir[] } {
  const dif = diferencias(publicada, delCliente, ".pages.yml");
  const deAviso = (etiqueta: string) => avisos.filter((a) => a.donde === etiqueta).sort((a, b) => Number(b.grave) - Number(a.grave))[0];
  const campo = (c: Omit<Cambio, "antes" | "despues">, valor: unknown, publicado?: unknown): CampoACorregir => ({
    archivo: c.archivo, formato: c.formato, ruta: c.ruta, etiqueta: c.etiqueta, def: c.def,
    clave: `${c.archivo}|${JSON.stringify(c.ruta)}`, valor: textoDeValor(valor),
    publicado: publicado === undefined || publicado === null ? undefined : textoDeValor(publicado), aviso: deAviso(c.etiqueta),
  });
  const campos = dif.cambios
    .filter((c) => !c.quitado && c.def && !c.def.list && SENCILLOS.has(c.def.type) && sencillo(c.antes) && sencillo(c.despues))
    .map((c) => campo(c, c.despues, c.antes));
  const vistos = new Set(campos.map((c) => c.clave));
  const publicados = textosDelPanel(delCliente, dif.archivos).map((t) => campo(t, t.valor)).filter((c) => c.aviso && !vistos.has(c.clave));
  return { frenados: [...campos.filter((c) => c.aviso), ...publicados], otros: campos.filter((c) => !c.aviso) };
}

/** Pone un valor en un sitio de los datos («servicios», 2, «nombre»). */
export function ponerValor(datos: any, ruta: (string | number)[], valor: unknown) {
  let o = datos;
  for (const k of ruta.slice(0, -1)) o = o[k];
  o[ruta[ruta.length - 1]] = valor;
}

const igual = (a: string, b: string) => a.replace(/\r\n/g, "\n") === b.replace(/\r\n/g, "\n"); // el formulario manda los saltos de línea como Windows

/**
 * Escribe en la carpeta lo que se ha corregido. `v` trae, por campo, «v|clave» (lo escrito) y «era|clave» (lo que
 * había al abrir la pantalla): si ya no es lo que hay, el cliente ha vuelto a guardar y no se pisa.
 */
export function aplicarCorrecciones(carpeta: string, campos: CampoACorregir[], v: Record<string, string>) {
  const cambiados = campos.filter((c) => v[`v|${c.clave}`] !== undefined && !igual(v[`v|${c.clave}`], v[`era|${c.clave}`] ?? ""));
  if (cambiados.some((c) => !igual(v[`era|${c.clave}`] ?? "", c.valor))) throw new Error("El cliente ha vuelto a guardar mientras lo corregías. Ábrelo otra vez: saldrá lo último.");
  const errores: Record<string, string> = {};
  const nuevos = cambiados.map((c) => {
    const { valor, error } = leerValor(v[`v|${c.clave}`].replace(/\r\n/g, "\n"), c.def);
    if (error) errores[c.clave] = error;
    return { ...c, nuevo: valor };
  });
  const archivos = new Map<string, Buffer>();
  if (Object.keys(errores).length) return { cambiados, errores, archivos };
  for (const archivo of new Set(nuevos.map((c) => c.archivo))) {
    const suyos = nuevos.filter((c) => c.archivo === archivo);
    const datos = leerDatos(join(carpeta, archivo), suyos[0].formato);
    for (const c of suyos) ponerValor(datos, c.ruta, c.nuevo);
    escribirDatos(join(carpeta, archivo), suyos[0].formato, datos);
    archivos.set(archivo, readFileSync(join(carpeta, archivo)));
  }
  return { cambiados, errores, archivos };
}
