// Ronda 8, función 4: cargar contenido desde Excel. Cuando un cliente manda la carta, el catálogo o las
// noticias en una hoja de cálculo, hoy hay que copiarlo a mano, campo a campo. Aquí se pega la tabla, se
// emparejan sus columnas con los campos del panel, se revisa cada celda con las mismas reglas que tiene el
// panel y se prepara todo junto. No escribe en la web: la app lo propone en GitHub.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { escribirDatos, formatoDe, leerDatos, type Formato } from "../cliente-torpe/datos.js";
import { archivoDelPanel, type CampoPanel } from "../cliente-torpe/panel.js";

/** Una tabla pegada: de Excel o Google Sheets llega separada por tabuladores; un CSV, por «;» o «,». */
export function leerTabla(texto: string): string[][] {
  const primera = texto.split("\n", 1)[0];
  const separador = primera.includes("\t") ? "\t" : (primera.match(/;/g)?.length ?? 0) >= (primera.match(/,/g)?.length ?? 0) ? ";" : ",";
  const filas: string[][] = [[""]];
  let entreComillas = false;
  const t = texto.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < t.length; i++) {
    const fila = filas[filas.length - 1];
    const c = t[i];
    if (entreComillas) {
      if (c !== '"') fila[fila.length - 1] += c;
      else if (t[i + 1] === '"') fila[fila.length - 1] += t[i++]; // "" dentro de una celda es una comilla
      else entreComillas = false;
    } else if (c === '"' && fila[fila.length - 1] === "") entreComillas = true;
    else if (c === separador) fila.push("");
    else if (c === "\n") filas.push([""]);
    else fila[fila.length - 1] += c;
  }
  return filas.map((f) => f.map((c) => c.trim())).filter((f) => f.some((c) => c));
}

const normal = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\([^)]*\)/g, " ").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** A qué campo va cada columna (su nombre interno), o undefined si no se reconoce. Un campo, una sola columna. */
export function emparejarColumnas(cabecera: string[], campos: CampoPanel[]): (string | undefined)[] {
  const usados = new Set<string>();
  return cabecera.map((c) => {
    const n = normal(c);
    const campo = n ? campos.find((x) => !usados.has(x.name) && (normal(x.label ?? "") === n || normal(x.name) === n)) : undefined;
    if (campo) usados.add(campo.name);
    return campo?.name;
  });
}

/** El texto de una celda como lo guardaría el panel, o por qué no vale. */
export function convertir(celda: string, campo: CampoPanel): { valor?: unknown; fallo?: string } {
  const t = celda.trim();
  const o = (campo.options ?? {}) as Record<string, any>;
  if (!t) return campo.required ? { fallo: "falta, y es obligatorio" } : {};
  if (campo.type === "number") {
    const limpio = t.replace(/[€$\s]/g, "");
    // «1.234,50» es español; «12.5», inglés
    const n = Number(limpio.includes(",") ? limpio.replace(/\./g, "").replace(",", ".") : limpio);
    if (!Number.isFinite(n)) return { fallo: `«${t}» no es un número` };
    if (o.min !== undefined && n < o.min) return { fallo: `${t} es menos que el mínimo (${o.min})` };
    if (o.max !== undefined && n > o.max) return { fallo: `${t} es más que el máximo (${o.max})` };
    return { valor: n };
  }
  if (campo.type === "boolean") {
    if (/^(s[ií]|true|verdadero|x|1)$/i.test(t)) return { valor: true };
    if (/^(no|false|falso|0)$/i.test(t)) return { valor: false };
    return { fallo: `«${t}» tiene que ser «sí» o «no»` };
  }
  if (campo.type === "date") {
    const m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    const iso = m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : t.slice(0, 10);
    const d = new Date(`${iso}T00:00:00Z`);
    // «31/02» se convierte solo en marzo: si al volver a escribirla cambia, la fecha no existe
    if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) return { fallo: `«${t}» no es una fecha (día/mes/año)` };
    return { valor: iso };
  }
  if (campo.type === "select") {
    const opciones: string[] = (o.values ?? []).map((v: any) => String(v?.value ?? v));
    const etiquetas: string[] = (o.values ?? []).map((v: any) => String(v?.label ?? v?.value ?? v));
    const i = etiquetas.findIndex((x, k) => normal(x) === normal(t) || normal(opciones[k]) === normal(t));
    return i >= 0 ? { valor: opciones[i] } : { fallo: `«${t}» no es una de las opciones: ${etiquetas.join(", ")}` };
  }
  if (o.maxlength && t.length > o.maxlength) return { fallo: `tiene ${t.length} letras y caben ${o.maxlength}` };
  const patron = typeof campo.pattern === "string" ? { regex: campo.pattern } : (campo.pattern as { regex: string; message?: string } | undefined);
  if (patron?.regex && !new RegExp(patron.regex).test(t)) return { fallo: patron.message ? `no cumple la regla del panel: ${patron.message.toLowerCase()}` : "no cumple la regla del panel" };
  return { valor: campo.list ? t.split(/\s*[;\n]\s*/).filter(Boolean) : t };
}

export interface FalloDeCelda {
  fila: number; // la que ve en Excel: la cabecera es la 1
  columna: string;
  que: string;
}

/** Cada fila de la tabla convertida en una entrada, y lo que no vale. `columnas`: el campo de cada columna. */
export function revisarTabla(tabla: string[][], columnas: (string | undefined)[], campos: CampoPanel[]): { filas: Record<string, unknown>[]; fallos: FalloDeCelda[] } {
  const fallos: FalloDeCelda[] = [];
  const filas = tabla.slice(1).map((celdas, i) => {
    const entrada: Record<string, unknown> = {};
    for (const campo of campos) {
      const k = columnas.indexOf(campo.name);
      if (k < 0 && !campo.required) continue;
      const { valor, fallo } = convertir(k < 0 ? "" : celdas[k] ?? "", campo);
      if (fallo) fallos.push({ fila: i + 2, columna: k < 0 ? campo.label ?? campo.name : tabla[0][k], que: fallo });
      if (valor !== undefined) entrada[campo.name] = valor;
    }
    return entrada;
  });
  return { filas, fallos };
}

export interface Destino {
  id: string;
  etiqueta: string;
  archivo: string; // el archivo de la lista, o la carpeta de la colección
  formato: Formato;
  ruta: string[]; // dónde está la lista dentro del archivo ([]: el archivo entero, o una colección)
  coleccion: boolean;
  campos: CampoPanel[];
  hay: number;
  maximo?: number;
}

const SENCILLOS = new Set(["string", "text", "rich-text", "number", "boolean", "date", "select", "image", "file", "code"]);
const limpia = (p: string) => String(p).replace(/^\/+|\/+$/g, "");

/** Dónde se pueden cargar filas en una web: las listas de bloques y las colecciones de su panel. */
export function destinos(carpeta: string, archivoPanel: string): Destino[] {
  const salida: Destino[] = [];
  const sencillos = (campos: CampoPanel[] = []) => campos.filter((c) => SENCILLOS.has(c.type));
  for (const e of archivoDelPanel(join(carpeta, archivoPanel)).content ?? []) {
    const base = limpia(e.path);
    const nombre = e.label ?? e.name;
    if (e.type === "collection") {
      const dentro = existsSync(join(carpeta, base)) ? readdirSync(join(carpeta, base)).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)) : [];
      if (sencillos(e.fields).length) salida.push({ id: `${base}/`, etiqueta: nombre, archivo: base, formato: formatoDe(dentro[0] ?? "x.md", e.format), ruta: [], coleccion: true, campos: sencillos(e.fields), hay: dentro.length });
      continue;
    }
    if (e.type !== "file" || !existsSync(join(carpeta, base))) continue;
    const formato = formatoDe(base, e.format);
    const datos = leerDatos(join(carpeta, base), formato);
    const lista = (campos: CampoPanel[] | undefined, valor: any, ruta: string[], etiqueta: string, list: any) =>
      sencillos(campos).length && salida.push({ id: `${base}:${ruta.join(".")}`, etiqueta, archivo: base, formato, ruta, coleccion: false, campos: sencillos(campos), hay: Array.isArray(valor) ? valor.length : 0, maximo: list?.max });
    if (e.list) lista(e.fields, datos, [], nombre, e.list);
    const recorrer = (campos: CampoPanel[], obj: any, ruta: string[], etiqueta: string) => {
      for (const c of campos) {
        if (c.type !== "object" || !c.fields) continue;
        const [r, et] = [[...ruta, c.name], `${etiqueta} › ${c.label ?? c.name}`];
        if (c.list) lista(c.fields, obj?.[c.name], r, et, c.list);
        else recorrer(c.fields, obj?.[c.name], r, et);
      }
    };
    if (!e.list) recorrer(e.fields ?? [], datos, [], nombre);
  }
  return salida;
}

const nombreDeArchivo = (t: string) => normal(t).replace(/ /g, "-").slice(0, 60) || "entrada";

/** Pone las filas en los archivos de `carpeta` y dice cuáles ha cambiado. */
export function aplicarTabla(carpeta: string, d: Destino, filas: Record<string, unknown>[]): string[] {
  if (d.coleccion) {
    const extension = d.formato === "json" ? "json" : d.formato === "yaml" ? "yml" : "md";
    return filas.map((fila) => {
      const base = nombreDeArchivo(String(fila[d.campos.find((c) => c.type === "string" && fila[c.name])?.name ?? ""] ?? ""));
      let nombre = base;
      for (let n = 2; existsSync(join(carpeta, d.archivo, `${nombre}.${extension}`)); n++) nombre = `${base}-${n}`;
      const archivo = `${d.archivo}/${nombre}.${extension}`;
      escribirDatos(join(carpeta, archivo), d.formato, fila);
      return archivo;
    });
  }
  const datos = leerDatos(join(carpeta, d.archivo), d.formato);
  const lista = d.ruta.reduce((o, k) => o?.[k], datos);
  const hay = Array.isArray(lista) ? lista.length : 0;
  if (d.maximo && hay + filas.length > d.maximo) throw new Error(`En «${d.etiqueta}» caben ${d.maximo} y ya hay ${hay}: solo se pueden añadir ${Math.max(0, d.maximo - hay)}.`);
  if (!d.ruta.length) escribirDatos(join(carpeta, d.archivo), d.formato, [...(Array.isArray(datos) ? datos : []), ...filas]);
  else {
    let o = datos;
    for (const k of d.ruta.slice(0, -1)) o = o[k] ??= {};
    const ultimo = d.ruta[d.ruta.length - 1];
    o[ultimo] = [...(Array.isArray(o[ultimo]) ? o[ultimo] : []), ...filas];
    escribirDatos(join(carpeta, d.archivo), d.formato, datos);
  }
  return [d.archivo];
}
