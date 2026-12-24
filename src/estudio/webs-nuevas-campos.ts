// Webs nuevas: qué campo del panel se cambia en cada caso. Lo elige el programa, con las mismas reglas en todas
// las webs, para que nadie pueda escoger los que mejor salen. Solo valen textos que se ven en la web publicada.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { archivoDelPanel, leerPanel, type Campo, type CampoPanel } from "../cliente-torpe/panel.js";
import { formatoDe, leerDatos } from "../cliente-torpe/datos.js";
import { fragmento } from "../guardian/visible.js";

export interface Elegido {
  campo: Campo;
  valor: any;
}
export interface Coleccion {
  carpeta: string;
  campos: CampoPanel[];
  entradas: string[]; // rutas de sus archivos
  titulo: string; // nombre del campo que hace de título
  texto?: string; // el del texto largo
  fecha?: string;
}
export interface Campos {
  titulo?: Elegido;
  parrafo?: Elegido;
  corto?: Elegido;
  foto?: Elegido;
  enlace?: Elegido;
  dato?: Elegido;
  fecha?: Elegido;
  lista?: Elegido;
  coleccion?: Coleccion;
}

const TEXTO = ["string", "text", "rich-text", "code", "markdown"];
const TITULO = /^(title|titulo|título|heading|headline|name|nombre|hero_?title)$/i;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
const TELEFONO = /^\+?[\d\s().-]{9,20}$/;
const PRECIO = /^(?:[€$£]\s?)?\d+(?:[.,]\d{1,2})?\s*(?:€|euros?|eur|\$|£)?$/i;
const normal = (t: string) => t.replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").toLowerCase();

const valorDe = (carpeta: string, c: Campo) => c.ruta.reduce((o: any, k) => o?.[k], leerDatos(join(carpeta, c.archivo), c.formato));

/** «textoWeb» es todo lo que se lee en la web publicada, y «html», su código. */
export function elegirCampos(carpeta: string, archivoPanel: string, textoWeb: string, html: string): Campos {
  const panel = leerPanel(carpeta, archivoPanel);
  const enWeb = normal(textoWeb);
  const seVe = (v: unknown) => typeof v === "string" && fragmento(v).length >= 3 && enWeb.includes(normal(fragmento(v)));
  const todos: Elegido[] = panel.campos.filter((c) => !(c.def as any).hidden && !c.def.readonly).map((campo) => ({ campo, valor: valorDe(carpeta, campo) }));
  const textos = todos.filter((e) => TEXTO.includes(e.campo.def.type) && !e.campo.def.list && !e.campo.def.options?.values && seVe(e.valor));
  const nombre = (e: Elegido) => String(e.campo.ruta.at(-1));
  const largos = textos.filter((e) => fragmento(e.valor).length && e.valor.trim().split(/\s+/).length >= 12);
  const parrafo = [...largos].sort((a, b) => b.valor.length - a.valor.length)[0];
  const cortos = textos.filter((e) => e !== parrafo && e.valor.length <= 80 && !CORREO.test(e.valor) && !/^https?:/.test(e.valor) && !TELEFONO.test(e.valor) && /[a-záéíóú]{3}/i.test(e.valor));
  const titulo = cortos.find((e) => TITULO.test(nombre(e))) ?? cortos.find((e) => /tit(le|ulo)|heading/i.test(nombre(e))) ?? cortos[0];
  const enlaces = todos.filter((e) => typeof e.valor === "string" && !e.campo.def.list && ["string", "text"].includes(e.campo.def.type) && html.includes(e.valor.trim()));
  const col = colecciones(carpeta, archivoPanel, seVe);
  return {
    titulo,
    parrafo,
    corto: cortos.find((e) => e !== titulo),
    // una foto de la propia web que está puesta y existe
    foto: todos.find((e) => e.campo.def.type === "image" && !e.campo.def.list && typeof e.valor === "string" && /\.\w+$/.test(e.valor) && !/^https?:/.test(e.valor) && archivoDeLaFoto(carpeta, e)),
    enlace: enlaces.find((e) => CORREO.test(e.valor.trim())) ?? enlaces.find((e) => /^https?:\/\/\S+$/.test(e.valor.trim())),
    dato: todos.find((e) => ["string", "text"].includes(e.campo.def.type) && !e.campo.def.list && typeof e.valor === "string" && e.valor.trim().length >= 9 && TELEFONO.test(e.valor.trim()) && !/^\d{4}-\d{2}/.test(e.valor) && seVe(e.valor)) ?? todos.find((e) => /pre(cio|ço)|price/i.test(nombre(e)) && !e.campo.def.list && PRECIO.test(String(e.valor ?? ""))),
    fecha: todos.find((e) => e.campo.def.type === "date" && /^\d{4}-\d{2}-\d{2}/.test(e.valor instanceof Date ? e.valor.toISOString() : String(e.valor ?? ""))),
    lista: todos.find((e) => e.campo.def.list && e.campo.def.type === "object" && Array.isArray(e.valor) && e.valor.length >= 2 && JSON.stringify(e.valor[0]) !== JSON.stringify(e.valor[1]) && Object.values(e.valor[0] ?? {}).some(seVe)),
    coleccion: col,
  };
}

/** Dónde está en la web la foto que hay puesta. */
export function archivoDeLaFoto(carpeta: string, e: Elegido): string | undefined {
  const { input, output } = e.campo.medio;
  const v = String(e.valor);
  return [v.startsWith(output) ? input + v.slice(output.length) : "", v.replace(/^\//, ""), `public${v}`, `${input}/${v.split("/").pop()}`, `src${v}`].filter(Boolean).find((f) => existsSync(join(carpeta, f)));
}

/** La primera colección del panel con dos entradas o más, título y texto largo, cuyo título se ve en la web. */
function colecciones(carpeta: string, archivoPanel: string, seVe: (v: unknown) => boolean): Coleccion | undefined {
  for (const e of archivoDelPanel(join(carpeta, archivoPanel)).content ?? []) {
    if (e.type !== "collection") continue;
    const dir = String(e.path).replace(/^\/+|\/+$/g, "");
    if (!existsSync(join(carpeta, dir))) continue;
    const entradas = readdirSync(join(carpeta, dir)).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).sort().map((f) => `${dir}/${f}`);
    if (entradas.length < 2) continue;
    const campos: CampoPanel[] = e.fields ?? [];
    const titulo = campos.find((c) => TITULO.test(c.name) && c.type === "string")?.name;
    if (!titulo) continue;
    const datos = leerDatos(join(carpeta, entradas[0]), formatoDe(entradas[0], e.format));
    if (!seVe(datos?.[titulo])) continue;
    return { carpeta: dir, campos, entradas, titulo, texto: [...campos].sort((a, b) => Number(b.name === "body") - Number(a.name === "body")).find((c) => ["rich-text", "text", "code"].includes(c.type) && String(datos?.[c.name] ?? "").length > 60)?.name, fecha: campos.find((c) => c.type === "date")?.name };
  }
  return undefined;
}
