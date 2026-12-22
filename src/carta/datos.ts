// Ronda 10, función 2: de las listas del panel (platos, servicios, obras…) a algo que se pueda imprimir. Si el
// cliente cambia un precio en su panel, se vuelve a sacar el PDF y listo: la carta y la web no se contradicen.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { formatoDe, leerDatos } from "../cliente-torpe/datos.js";
import { archivoDelPanel, type CampoPanel } from "../cliente-torpe/panel.js";

export interface Lista {
  id: string;
  etiqueta: string;
  campos: CampoPanel[];
  filas: Record<string, unknown>[]; // con «@grupo» si la lista va dentro de otra («Postres»)
}
export interface Columnas {
  titulo?: string;
  precio?: string;
  texto?: string;
  foto?: string;
  grupo?: string;
}
export interface Grupo {
  nombre: string;
  filas: { titulo: string; precio: string; texto: string; foto?: string }[];
}

const ES_TITULO = /^(t[ií]tulo|title|nombre|name|plato|producto|servicio)$/;
/** Cómo se llama el apartado: su título, si lo tiene (hay webs que guardan antes un nombre interno). */
const primerTexto = (campos: CampoPanel[], fila: any) =>
  String([...campos].sort((a, b) => Number(ES_TITULO.test(b.name)) - Number(ES_TITULO.test(a.name))).map((c) => (c.type === "string" ? fila?.[c.name] : undefined)).find(Boolean) ?? "");

export function listasDelPanel(carpeta: string, panel = ".pages.yml"): Lista[] {
  const salida: Lista[] = [];
  const poner = (id: string, etiqueta: string, campos: CampoPanel[], filas: any[]) => {
    const suyos = campos.filter((c) => !["object", "block"].includes(c.type) && !(c as { hidden?: boolean }).hidden);
    if (filas.length && suyos.some((c) => /string|text/.test(c.type))) salida.push({ id, etiqueta, campos: suyos, filas });
    // una lista dentro de cada elemento: «Secciones › Platos»
    for (const c of campos)
      if (c.type === "object" && c.fields && c.list) {
        const dentro = filas.flatMap((f) => (Array.isArray(f?.[c.name]) ? f[c.name].map((x: any) => ({ ...x, "@grupo": primerTexto(campos, f) })) : []));
        poner(`${id}.${c.name}`, `${etiqueta} › ${c.label ?? c.name}`, c.fields, dentro);
      }
  };
  const bajar = (campos: CampoPanel[], datos: any, id: string, etiqueta: string) => {
    for (const c of campos) {
      if (c.type !== "object" || !c.fields) continue;
      const [otroId, otra, valor] = [`${id}.${c.name}`, `${etiqueta} › ${c.label ?? c.name}`, datos?.[c.name]];
      if (c.list) poner(otroId, otra, c.fields, Array.isArray(valor) ? valor : []);
      else bajar(c.fields, valor, otroId, otra);
    }
  };
  for (const e of archivoDelPanel(join(carpeta, panel)).content ?? []) {
    const ruta = join(carpeta, String(e.path).replace(/^\/+|\/+$/g, ""));
    const nombre = e.label ?? e.name;
    if (!existsSync(ruta)) continue;
    if (e.type === "collection") {
      const archivos = readdirSync(ruta).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f));
      poner(e.name, nombre, e.fields ?? [], archivos.map((f) => leerDatos(join(ruta, f), formatoDe(f, e.format))));
    } else if (e.type === "file") {
      const datos: any = leerDatos(ruta, formatoDe(e.path, e.format));
      if (e.list) poner(e.name, nombre, e.fields ?? [], Array.isArray(datos) ? datos : []);
      else bajar(e.fields ?? [], datos, e.name, nombre);
    }
  }
  return salida;
}

/** Qué campo es cada cosa, por su nombre y su tipo. Marcos lo puede cambiar en la pantalla. */
export function adivinarColumnas(l: Lista): Columnas {
  const nombre = (c: CampoPanel) => `${c.name} ${c.label ?? ""}`.toLowerCase();
  const usado = new Set<string>();
  const coger = (f: (c: CampoPanel) => boolean) => {
    const c = l.campos.find((x) => !usado.has(x.name) && f(x));
    if (c) usado.add(c.name);
    return c?.name;
  };
  const foto = coger((c) => c.type === "image");
  const precio = coger((c) => /preci|price|tarifa|pvp/.test(nombre(c)));
  const grupo = l.filas.some((f) => f["@grupo"]) ? "@grupo" : coger((c) => c.type === "select" || /categor|secci[oó]n|apartado/.test(c.name));
  const titulo = coger((c) => ES_TITULO.test(c.name)) ?? coger((c) => c.type === "string" && !!c.required) ?? coger((c) => c.type === "string");
  // «Qué se ve en la foto» no es para imprimir
  const texto = coger((c) => /string|text/.test(c.type) && /descri|ingred|texto|ficha|detalle|alerg/.test(c.name) && !/foto|alt/.test(c.name)) ?? coger((c) => c.type === "text");
  return Object.fromEntries(Object.entries({ titulo, precio, texto, foto, grupo }).filter(([, v]) => v));
}

const enTexto = (v: unknown) => (v === undefined || v === null ? "" : Array.isArray(v) ? v.join(", ") : String(v).replace(/\*\*/g, "").trim());
/** 6.5 → «6,50 €». Si el cliente ya escribe el símbolo, se deja como lo puso. */
const precioBonito = (v: unknown) => {
  const t = enTexto(v);
  return /^\d+([.,]\d{1,2})?$/.test(t) ? `${/[.,]/.test(t) ? Number(t.replace(",", ".")).toFixed(2).replace(".", ",") : t} €` : t;
};

export function paraImprimir(l: Lista, col: Columnas): Grupo[] {
  const grupos = new Map<string, Grupo>();
  for (const f of l.filas) {
    const titulo = enTexto(col.titulo && f[col.titulo]);
    if (!titulo) continue;
    const nombre = enTexto(col.grupo && f[col.grupo]);
    if (!grupos.has(nombre)) grupos.set(nombre, { nombre, filas: [] });
    grupos.get(nombre)!.filas.push({ titulo, precio: precioBonito(col.precio && f[col.precio]), texto: enTexto(col.texto && f[col.texto]), ...(col.foto && f[col.foto] ? { foto: enTexto(f[col.foto]) } : {}) });
  }
  return [...grupos.values()];
}
