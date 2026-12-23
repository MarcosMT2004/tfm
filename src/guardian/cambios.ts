// Qué ha cambiado el cliente entre dos versiones de la web (la publicada y la nueva), campo a campo,
// con los nombres que ve en el panel. Ejemplo: «Pintura › Series (nº 2) › Título: "Mar" → "Marina"».
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { Formato, formatoDe, leerDatos } from "../cliente-torpe/datos.js";
import { archivoDelPanel, CampoPanel, leerPanel, Medio, Ruta } from "../cliente-torpe/panel.js";

export interface ArchivoDeDatos {
  archivo: string;
  formato: Formato;
  campos: CampoPanel[];
  etiqueta: string; // nombre de la sección en el panel («Noticias»), y el archivo si es una colección
}

export interface Cambio {
  archivo: string;
  formato: Formato;
  ruta: Ruta;
  etiqueta: string; // «Pintura › Series (nº 2) › Título»
  def?: CampoPanel;
  antes: any;
  despues: any;
  quitado?: boolean; // era de un elemento de una lista que se ha quitado entero
}

export interface Diferencias {
  archivos: ArchivoDeDatos[]; // los de la versión nueva
  cambios: Cambio[];
  entradasNuevas: string[];
  entradasBorradas: string[];
  renombradas: { de: string; a: string }[]; // entradas a las que solo se ha cambiado el nombre (están también en nuevas y borradas)
  fotosNuevas: string[]; // rutas dentro de la web (assets/images/x.jpg)
  fotosBorradas: string[];
  medios: Medio[];
}

const limpia = (p: string) => String(p).replace(/^\/+|\/+$/g, "");

/** Todos los archivos que edita el panel: los «file» y cada entrada de cada colección. */
export function archivosDelPanel(carpeta: string, archivoPanel: string): ArchivoDeDatos[] {
  const panel = archivoDelPanel(join(carpeta, archivoPanel));
  const salida: ArchivoDeDatos[] = [];
  for (const entrada of panel.content ?? []) {
    const nombre = entrada.label ?? entrada.name;
    if (entrada.type === "file") {
      const archivo = limpia(entrada.path);
      if (!existsSync(join(carpeta, archivo))) continue; // el panel nombra un archivo que aún no existe: se crea al guardar
      salida.push({ archivo, formato: formatoDe(archivo, entrada.format), campos: entrada.fields ?? [], etiqueta: nombre });
    } else if (entrada.type === "collection") {
      const dir = join(carpeta, limpia(entrada.path));
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).sort()) {
        const archivo = `${limpia(entrada.path)}/${f}`;
        salida.push({ archivo, formato: formatoDe(archivo, entrada.format), campos: entrada.fields ?? [], etiqueta: `${nombre} «${f.replace(/\.\w+$/, "")}»` });
      }
    }
  }
  return salida;
}

/** Todas las fotos y archivos subidos (rutas relativas a la web). */
function listarSubidas(carpeta: string, medios: Medio[]): Set<string> {
  const salida = new Set<string>();
  const recorrer = (rel: string) => {
    const dir = join(carpeta, rel);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) recorrer(`${rel}/${e.name}`);
      else salida.add(`${rel}/${e.name}`);
    }
  };
  for (const m of medios) recorrer(m.input);
  return salida;
}

const esObjeto = (x: any) => x !== null && typeof x === "object" && !Array.isArray(x);
const nombreDe = (d: CampoPanel | undefined, clave: string) => d?.label ?? clave;

function comparar(a: any, b: any, defs: CampoPanel[] | undefined, def: CampoPanel | undefined, ruta: Ruta, etiqueta: string, base: Omit<Cambio, "ruta" | "etiqueta" | "def" | "antes" | "despues">, salida: Cambio[]) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  // lista: se compara elemento a elemento
  if ((Array.isArray(a) || Array.isArray(b)) && (def?.list || def?.type === "object" || Array.isArray(b))) {
    const xa = Array.isArray(a) ? a : [];
    const xb = Array.isArray(b) ? b : [];
    // un archivo que es una lista entera («list: true» en el panel): sus campos son los del archivo
    const campos = def ? def.fields : defs;
    if (!campos) {
      // lista de textos, fotos…: se informa como un solo cambio
      salida.push({ ...base, ruta, etiqueta, def, antes: a, despues: b });
      return;
    }
    for (let i = 0; i < Math.max(xa.length, xb.length); i++)
      comparar(xa[i], xb[i], campos, undefined, [...ruta, i], `${etiqueta} (nº ${i + 1})`, i >= xb.length ? { ...base, quitado: true } : base, salida);
    return;
  }
  // bloque con campos dentro
  if (esObjeto(a) || esObjeto(b)) {
    const hijos = def?.fields ?? defs;
    if (hijos || !def) {
      const oa = esObjeto(a) ? a : {};
      const ob = esObjeto(b) ? b : {};
      for (const k of new Set([...Object.keys(oa), ...Object.keys(ob)])) {
        const d = hijos?.find((x) => x.name === k);
        comparar(oa[k], ob[k], undefined, d, [...ruta, k], etiqueta ? `${etiqueta} › ${nombreDe(d, k)}` : nombreDe(d, k), base, salida);
      }
      return;
    }
  }
  salida.push({ ...base, ruta, etiqueta, def, antes: a, despues: b });
}

/**
 * Entradas a las que el cliente solo ha cambiado el nombre del archivo («Rename» en Pages CMS): una que
 * desaparece y otra que aparece en la misma carpeta con los mismos datos. Si en esa carpeta solo se ha ido
 * una y ha llegado una, basta con que se parezcan (la mitad de sus datos iguales): puede que además la editase.
 */
function buscarRenombradas(antes: string, despues: string, idas: ArchivoDeDatos[], nuevas: ArchivoDeDatos[]): { de: string; a: string }[] {
  const salida: { de: string; a: string }[] = [];
  const carpeta = (f: string) => f.split("/").slice(0, -1).join("/");
  const usadas = new Set<string>();
  for (const v of idas) {
    const a = leerDatos(join(antes, v.archivo), v.formato) ?? {};
    const mismas = nuevas.filter((n) => carpeta(n.archivo) === carpeta(v.archivo) && !usadas.has(n.archivo));
    const datosDe = (n: ArchivoDeDatos) => leerDatos(join(despues, n.archivo), n.formato) ?? {};
    let elegida = mismas.find((n) => JSON.stringify(datosDe(n)) === JSON.stringify(a));
    if (!elegida && mismas.length === 1 && idas.filter((x) => carpeta(x.archivo) === carpeta(v.archivo)).length === 1) {
      const b = datosDe(mismas[0]);
      const claves = Object.keys(a);
      const iguales = claves.filter((k) => JSON.stringify(a[k]) === JSON.stringify(b[k])).length;
      if (claves.length && iguales * 2 >= claves.length) elegida = mismas[0];
    }
    if (elegida) {
      usadas.add(elegida.archivo);
      salida.push({ de: v.archivo, a: elegida.archivo });
    }
  }
  return salida;
}

export function diferencias(antes: string, despues: string, archivoPanel: string): Diferencias {
  const archivosA = archivosDelPanel(antes, archivoPanel);
  const archivos = archivosDelPanel(despues, archivoPanel);
  const enA = new Set(archivosA.map((x) => x.archivo));
  const enB = new Set(archivos.map((x) => x.archivo));
  const cambios: Cambio[] = [];
  const renombradas = buscarRenombradas(antes, despues, archivosA.filter((x) => !enB.has(x.archivo)), archivos.filter((x) => !enA.has(x.archivo)));
  for (const f of archivos) {
    const datosB = leerDatos(join(despues, f.archivo), f.formato);
    // una entrada renombrada se compara con la de antes (si no, todos sus campos saldrían como nuevos)
    const viejo = renombradas.find((r) => r.a === f.archivo)?.de;
    const datosA = enA.has(f.archivo) ? leerDatos(join(antes, f.archivo), f.formato) : viejo ? leerDatos(join(antes, viejo), f.formato) : {};
    comparar(datosA, datosB, f.campos, undefined, [], f.etiqueta, { archivo: f.archivo, formato: f.formato }, cambios);
  }
  const medios = leerPanel(despues, archivoPanel).medios;
  const subidasA = listarSubidas(antes, medios);
  const subidasB = listarSubidas(despues, medios);
  return {
    archivos,
    cambios,
    entradasNuevas: [...enB].filter((x) => !enA.has(x)),
    entradasBorradas: [...enA].filter((x) => !enB.has(x)),
    renombradas,
    fotosNuevas: [...subidasB].filter((x) => !subidasA.has(x)),
    fotosBorradas: [...subidasA].filter((x) => !subidasB.has(x)),
    medios,
  };
}

/** Todos los textos que tiene ahora el panel, con el nombre que ve el cliente: es lo que «cambiaría» partiendo de nada. */
export function textosDelPanel(carpeta: string, archivos: ArchivoDeDatos[]): (Omit<Cambio, "antes" | "despues"> & { valor: string })[] {
  const todos: Cambio[] = [];
  for (const f of archivos) comparar(undefined, leerDatos(join(carpeta, f.archivo), f.formato), f.campos, undefined, [], f.etiqueta, { archivo: f.archivo, formato: f.formato }, todos);
  // una lista de textos (horarios, párrafos) llega entera: se baja hasta cada uno
  return todos.flatMap(({ antes: _antes, despues, ...c }) =>
    Array.isArray(despues) ? despues.flatMap((v, i) => (typeof v === "string" ? [{ ...c, ruta: [...c.ruta, i], etiqueta: `${c.etiqueta} (nº ${i + 1})`, valor: v }] : [])) : typeof despues === "string" ? [{ ...c, valor: despues }] : [],
  );
}

/** Un valor en pocas letras, para enseñarlo en el aviso. */
export function corto(v: any): string {
  if (v === undefined) return "(nada)";
  if (v === null || v === "") return "(vacío)";
  const t = typeof v === "string" ? v : JSON.stringify(v);
  const una = t.replace(/\s+/g, " ").trim();
  return una.length > 60 ? `«${una.slice(0, 57)}…»` : `«${una}»`;
}

/**
 * Antes y después en pocas letras. Si los dos son textos largos, se enseña el trozo donde empiezan a
 * ser distintos (con un poco de lo de antes para situarse): el principio suele ser igual y no dice nada.
 */
export function cambioCorto(antes: any, despues: any): [string, string] {
  if (typeof antes !== "string" || typeof despues !== "string") return [corto(antes), corto(despues)];
  const a = antes.replace(/\s+/g, " ").trim(), d = despues.replace(/\s+/g, " ").trim();
  if (a.length <= 60 && d.length <= 60) return [corto(a), corto(d)];
  let igual = 0;
  while (igual < a.length && igual < d.length && a[igual] === d[igual]) igual++;
  const desde = Math.max(0, igual - 20);
  const trozo = (t: string) => `«${desde ? "…" : ""}${t.slice(desde, desde + 55)}${t.length > desde + 55 ? "…" : ""}»`;
  return [trozo(a), trozo(d)];
}
