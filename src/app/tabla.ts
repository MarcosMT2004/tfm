// Ronda 8, función 4: cargar contenido desde Excel. Cuando un cliente manda la carta, el catálogo o las
// noticias en una hoja de cálculo, hoy hay que copiarlo a mano, campo a campo. Aquí se pega la tabla, se
// emparejan sus columnas con los campos del panel, se revisa cada celda con las mismas reglas que tiene el
// panel y se prepara todo junto. No escribe en la web: la app lo propone en GitHub.
// Ronda 15: también cambia lo que ya está (los precios nuevos de la carta). Cada fila se busca en la web por su
// nombre y se enseña qué cambia, celda a celda, antes de proponerlo.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { escribirDatos, formatoDe, leerDatos, type Formato } from "../cliente-torpe/datos.js";
import { conMiles } from "../presupuesto/presupuesto.js";
import { archivoDelPanel, type CampoPanel } from "../cliente-torpe/panel.js";

/** Una tabla pegada: de Excel o Google Sheets llega separada por tabuladores; un CSV, por «;» o «,». */
export function leerTabla(texto: string): string[][] {
  const primera = texto.split("\n", 10).join("\n"); // unas cuantas: arriba puede haber un rótulo suelto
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
    const n = Number(limpio.includes(",") || conMiles(limpio) ? limpio.replace(/\./g, "").replace(",", ".") : limpio);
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

/** Muchas hojas llevan arriba el nombre del negocio o la fecha: los títulos son la fila que más columnas reconoce. */
export function desdeLosTitulos(tabla: string[][], campos: CampoPanel[]): string[][] {
  const reconoce = tabla.slice(0, 10).map((f) => emparejarColumnas(f, campos).filter(Boolean).length);
  const mejor = Math.max(0, ...reconoce);
  return tabla.slice(mejor ? reconoce.indexOf(mejor) : 0);
}

/** Una tabla otra vez en texto, como la copiaría Excel, para llevarla de una pantalla a otra. */
export const aTexto = (tabla: string[][]) => tabla.map((f) => f.map((c) => (/["\t\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join("\t")).join("\n");

/** Un valor de la web como se escribiría en la hoja: «sí», «12,5», «05/08/2026». */
export function comoTexto(valor: unknown, campo?: CampoPanel): string {
  if (valor === undefined || valor === null) return "";
  if (Array.isArray(valor)) return valor.join("; ");
  if (typeof valor === "boolean") return valor ? "sí" : "no";
  if (typeof valor === "number") return String(valor).replace(".", ",");
  const fecha = campo?.type === "date" && String(valor).match(/^(\d{4})-(\d\d)-(\d\d)/);
  if (fecha) return `${fecha[3]}/${fecha[2]}/${fecha[1]}`;
  const opcion = ((campo?.options as any)?.values ?? []).find((v: any) => v?.value !== undefined && String(v.value) === String(valor));
  return String(opcion?.label ?? valor).trim();
}

/** ¿Dicen lo mismo? «12 €» y «12,00 €» sí; y una casilla sin poner es lo mismo que «no». */
function mismo(antes: unknown, despues: unknown): boolean {
  const [a, b] = [comoTexto(antes), comoTexto(despues)];
  if (a === b || (despues === false && !a)) return true;
  const precio = (t: string) => (/^\d+([.,]\d+)?\s*€?$/.test(t) ? Number(t.replace(/[€\s]/g, "").replace(",", ".")) : NaN);
  return precio(a) === precio(b); // NaN no es igual a nada, ni a sí mismo
}

export interface FilaDeLaCarga {
  n: number; // su sitio en la tabla: 1 es la primera después de los títulos
  estado: "nueva" | "cambia" | "igual" | "mal" | "fuera";
  valores: Record<string, unknown>;
  /** Con qué entrada de la web se ha emparejado. */
  actual?: number;
  /** Lo que decía la web en cada campo que cambia. */
  antes: Record<string, string>;
  /** Lo que no vale, por columna de la tabla (-1: la fila entera). */
  fallos: { columna: number; que: string }[];
}

export interface Carga {
  filas: FilaDeLaCarga[];
  clave?: string; // el campo por el que se reconoce cada entrada
  /** Las entradas de la web que no están en la hoja. */
  noEstan: number[];
  /** Cuántas habrá al final, si se quitan o no las que no están. */
  quedan: number;
}

export interface OpcionesDeCarga {
  clave?: string;
  /** Todo es nuevo, aunque el nombre ya esté. */
  soloAnadir?: boolean;
  quitar?: boolean;
  fuera?: Set<number>; // las filas que se han desmarcado
}

/** Por qué campo se reconoce cada entrada: el primer texto de la hoja que en la web no se repite (el nombre, el título…). */
function claveDe(columnas: (string | undefined)[], d: Pick<Destino, "campos" | "actuales">): string | undefined {
  const textos = d.campos.filter((c) => c.type === "string" && columnas.includes(c.name));
  return textos.find((c) => {
    const valores = d.actuales.map((a) => normal(comoTexto(a[c.name]))).filter(Boolean);
    return valores.length > 0 && new Set(valores).size === valores.length;
  })?.name;
}

/** Compara la hoja con la web: qué fila es nueva, cuál cambia algo, cuál está igual y qué celdas no valen. */
export function prepararCarga(tabla: string[][], columnas: (string | undefined)[], d: Pick<Destino, "campos" | "actuales">, o: OpcionesDeCarga = {}): Carga {
  const clave = o.soloAnadir ? undefined : d.campos.some((c) => c.name === o.clave) && columnas.includes(o.clave) ? o.clave : claveDe(columnas, d);
  const enLaWeb = new Map<string, number[]>();
  if (clave) d.actuales.forEach((a, i) => enLaWeb.set(normal(comoTexto(a[clave])), [...(enLaWeb.get(normal(comoTexto(a[clave]))) ?? []), i]));
  const yaUsada = new Map<number, number>();
  const filas = tabla.slice(1).map((celdas, i): FilaDeLaCarga => {
    const fila: FilaDeLaCarga = { n: i + 1, estado: "nueva", valores: {}, antes: {}, fallos: [] };
    if (o.fuera?.has(fila.n)) return { ...fila, estado: "fuera" };
    const nombre = clave ? normal(celdas[columnas.indexOf(clave)] ?? "") : "";
    const suyas = (nombre && enLaWeb.get(nombre)) || [];
    if (suyas.length > 1) fila.fallos.push({ columna: columnas.indexOf(clave), que: `en la web hay ${suyas.length} que se llaman así: no se sabe cuál es` });
    else if (suyas.length && yaUsada.has(suyas[0])) fila.fallos.push({ columna: columnas.indexOf(clave), que: `está repetida: ya sale en la fila ${yaUsada.get(suyas[0])}` });
    else if (suyas.length) yaUsada.set((fila.actual = suyas[0]), fila.n);
    const actual = fila.actual === undefined ? undefined : d.actuales[fila.actual];
    for (const campo of d.campos) {
      const k = columnas.indexOf(campo.name);
      const celda = k < 0 ? "" : celdas[k] ?? "";
      // de una entrada que ya está, lo que la hoja no dice se queda como está
      if (!celda && (actual || !campo.required)) continue;
      const { valor, fallo } = convertir(celda, campo);
      if (fallo) fila.fallos.push({ columna: k, que: k < 0 ? `falta «${campo.label ?? campo.name}», que es obligatorio` : fallo });
      else if (!actual) fila.valores[campo.name] = valor;
      // el nombre en mayúsculas en la hoja no es un cambio; una tilde que faltaba, sí
      else if (campo.name === clave && comoTexto(actual[clave]).toLowerCase() === comoTexto(valor).toLowerCase()) continue;
      else if (!mismo(actual[campo.name], valor)) [fila.valores[campo.name], fila.antes[campo.name]] = [valor, comoTexto(actual[campo.name], campo)];
    }
    fila.estado = fila.fallos.length ? "mal" : !actual ? "nueva" : Object.keys(fila.valores).length ? "cambia" : "igual";
    return fila;
  });
  // una fila desmarcada o mal también cuenta como «está en la hoja»: no se propone quitarla
  const nombradas = new Set(clave ? tabla.slice(1).map((f) => normal(f[columnas.indexOf(clave)] ?? "")) : []);
  const noEstan = clave ? d.actuales.flatMap((a, i) => (nombradas.has(normal(comoTexto(a[clave]))) ? [] : [i])) : [];
  return { filas, clave, noEstan, quedan: d.actuales.length + filas.filter((f) => f.estado === "nueva").length - (o.quitar ? noEstan.length : 0) };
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
  /** Lo que hay ahora en la web. */
  actuales: Record<string, unknown>[];
  /** En una colección, el archivo de cada una. */
  archivos?: string[];
}

const SENCILLOS = new Set(["string", "text", "rich-text", "number", "boolean", "date", "select", "image", "file", "code"]);
const limpia = (p: string) => String(p).replace(/^\/+|\/+$/g, "");

/** Dónde se pueden cargar filas en una web: las listas de bloques y las colecciones de su panel. */
export function destinos(carpeta: string, archivoPanel: string): Destino[] {
  const salida: Destino[] = [];
  const sencillos = (campos: CampoPanel[] = []) => campos.filter((c) => SENCILLOS.has(c.type) && !(c as any).hidden && !(c as any).readonly);
  for (const e of archivoDelPanel(join(carpeta, archivoPanel)).content ?? []) {
    const base = limpia(e.path);
    const nombre = e.label ?? e.name;
    if (e.type === "collection") {
      const dentro = existsSync(join(carpeta, base)) ? readdirSync(join(carpeta, base)).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).sort() : [];
      const formato = formatoDe(dentro[0] ?? "x.md", e.format);
      if (sencillos(e.fields).length) salida.push({ id: `${base}/`, etiqueta: nombre, archivo: base, formato, ruta: [], coleccion: true, campos: sencillos(e.fields), hay: dentro.length, actuales: dentro.map((f) => leerDatos(join(carpeta, base, f), formato) ?? {}), archivos: dentro });
      continue;
    }
    if (e.type !== "file" || !existsSync(join(carpeta, base))) continue;
    const formato = formatoDe(base, e.format);
    const datos = leerDatos(join(carpeta, base), formato);
    const lista = (campos: CampoPanel[] | undefined, valor: any, ruta: string[], etiqueta: string, list: any) =>
      sencillos(campos).length && salida.push({ id: `${base}:${ruta.join(".")}`, etiqueta, archivo: base, formato, ruta, coleccion: false, campos: sencillos(campos), hay: Array.isArray(valor) ? valor.length : 0, maximo: list?.max, actuales: Array.isArray(valor) ? valor.map((x) => x ?? {}) : [] });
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

/** Pone la hoja en los archivos de `carpeta` y dice cuáles ha escrito y cuáles sobran. `quitar`: borrar lo que no está en la hoja. */
export function aplicarCarga(carpeta: string, d: Destino, carga: Carga, quitar = false): { escritos: string[]; borrados: string[] } {
  const nuevas = carga.filas.filter((f) => f.estado === "nueva").map((f) => f.valores);
  const cambian = carga.filas.filter((f) => f.estado === "cambia");
  const sobran = new Set(quitar ? carga.noEstan : []);
  if (d.maximo && carga.quedan > d.maximo) throw new Error(`En «${d.etiqueta}» caben ${d.maximo} y se quedarían ${carga.quedan}.`);
  if (d.coleccion) {
    const extension = d.formato === "json" ? "json" : d.formato === "yaml" ? "yml" : "md";
    const cambiados = cambian.map((f) => {
      const archivo = `${d.archivo}/${d.archivos![f.actual!]}`;
      escribirDatos(join(carpeta, archivo), d.formato, { ...d.actuales[f.actual!], ...f.valores });
      return archivo;
    });
    const creados = nuevas.map((fila) => {
      const base = nombreDeArchivo(String(fila[d.campos.find((c) => c.type === "string" && fila[c.name])?.name ?? ""] ?? ""));
      let nombre = base;
      for (let n = 2; existsSync(join(carpeta, d.archivo, `${nombre}.${extension}`)); n++) nombre = `${base}-${n}`;
      const archivo = `${d.archivo}/${nombre}.${extension}`;
      escribirDatos(join(carpeta, archivo), d.formato, fila);
      return archivo;
    });
    return { escritos: [...cambiados, ...creados], borrados: [...sobran].map((i) => `${d.archivo}/${d.archivos![i]}`) };
  }
  const deLaHoja = new Map(cambian.map((f) => [f.actual!, f.valores]));
  const lista = [...d.actuales.map((a, i) => ({ ...a, ...deLaHoja.get(i) })).filter((_a, i) => !sobran.has(i)), ...nuevas];
  let datos = leerDatos(join(carpeta, d.archivo), d.formato);
  if (!d.ruta.length) datos = lista;
  else {
    let o = datos;
    for (const k of d.ruta.slice(0, -1)) o = o[k] ??= {};
    o[d.ruta[d.ruta.length - 1]] = lista;
  }
  escribirDatos(join(carpeta, d.archivo), d.formato, datos);
  return { escritos: [d.archivo], borrados: [] };
}
