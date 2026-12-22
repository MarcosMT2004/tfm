// Ronda 9, función 1: la «Máquina del tiempo». GitHub guarda todas las versiones de lo que escribe el cliente.
// Aquí se elige un día, se compara lo que decía la web entonces con lo que dice hoy y se recupera solo lo que
// se marque: un texto, un plato borrado de la carta o una página entera. Lo nuevo no se pierde: recuperar
// nunca quita nada. («Deshacer», en cambio, quita los últimos cambios enteros.)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { archivosDelPanel, type ArchivoDeDatos } from "../guardian/cambios.js";
import { escribirDatos, leerDatos, type Formato } from "../cliente-torpe/datos.js";
import type { CampoPanel, Ruta } from "../cliente-torpe/panel.js";

export interface Recuperable {
  tipo: "cambiado" | "borrado" | "pagina"; // un valor distinto, un elemento que ya no está, un archivo que ya no está
  archivo: string;
  formato: Formato;
  /** Dónde se pone, en los datos de HOY. En «borrado», la lista. */
  ruta: Ruta;
  /** En «borrado»: en qué puesto estaba. */
  puesto?: number;
  etiqueta: string;
  valor: unknown; // lo que había
  antes: string; // en palabras, para enseñarlo
  ahora: string;
}

const esObjeto = (x: unknown): x is Record<string, any> => x !== null && typeof x === "object" && !Array.isArray(x);
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const nada = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);

/** El primer texto de un elemento («Migas»): es como lo reconoce quien lo escribió. */
const nombreDe = (x: unknown): string => (esObjeto(x) ? String(Object.values(x).find((v) => typeof v === "string" && v.trim()) ?? "") : String(x ?? ""));

function enPalabras(v: unknown): string {
  if (nada(v)) return "(vacío)";
  if (typeof v === "boolean") return v ? "sí" : "no";
  if (Array.isArray(v)) return v.map((x) => (esObjeto(x) ? nombreDe(x) : String(x))).join(", ");
  if (esObjeto(v)) return Object.values(v).filter((x) => (typeof x === "string" && x && !/^\S+\.(jpe?g|png|webp|avif|gif|svg)$/i.test(x)) || typeof x === "number").join(" · ");
  return String(v);
}

/** Con qué elemento de hoy se corresponde cada uno de entonces (o -1): primero los iguales, luego los del mismo nombre. */
function parejas(antes: unknown[], ahora: unknown[]): number[] {
  const libres = new Set(ahora.keys());
  const salida = antes.map(() => -1);
  const buscar = (vale: (a: unknown, b: unknown) => boolean) =>
    antes.forEach((a, i) => {
      if (salida[i] >= 0) return;
      const j = [...libres].find((k) => vale(a, ahora[k]));
      if (j !== undefined) {
        salida[i] = j;
        libres.delete(j);
      }
    });
  buscar(igual);
  buscar((a, b) => !!nombreDe(a) && nombreDe(a) === nombreDe(b));
  // si hoy hay tantos como entonces, al que queda en el mismo puesto le han cambiado el nombre
  if (antes.length === ahora.length) antes.forEach((_, i) => salida[i] < 0 && libres.has(i) && ((salida[i] = i), libres.delete(i)));
  return salida;
}

export function loQueHabia(carpetaAntes: string, carpetaAhora: string): Recuperable[] {
  const salida: Recuperable[] = [];
  const deHoy = archivosDelPanel(carpetaAhora, ".pages.yml");
  const hoy = new Set(deHoy.map((a) => a.archivo));
  const existe = (f: ArchivoDeDatos) => existsSync(join(carpetaAhora, f.archivo));
  for (const f of archivosDelPanel(carpetaAntes, ".pages.yml")) {
    if (!existsSync(join(carpetaAntes, f.archivo))) continue;
    const antes = leerDatos(join(carpetaAntes, f.archivo), f.formato);
    const base = { archivo: f.archivo, formato: f.formato };
    if (!hoy.has(f.archivo) || !existe(f)) {
      // si solo le cambiaron el nombre al archivo, la página sigue ahí
      if (deHoy.some((h) => existe(h) && h.formato === f.formato && igual(leerDatos(join(carpetaAhora, h.archivo), h.formato), antes))) continue;
      salida.push({ ...base, tipo: "pagina", ruta: [], etiqueta: f.etiqueta, valor: antes, antes: enPalabras(antes), ahora: "" });
      continue;
    }
    const comparar = (a: any, b: any, campos: CampoPanel[] | undefined, ruta: Ruta, etiqueta: string) => {
      if (igual(a, b) || nada(a)) return; // si entonces estaba vacío, no hay nada que recuperar
      if (Array.isArray(a) && a.some(esObjeto)) {
        const lista = Array.isArray(b) ? b : [];
        parejas(a, lista).forEach((j, i) => {
          if (j >= 0) return comparar(a[i], lista[j], campos, [...ruta, j], `${etiqueta} «${nombreDe(a[i]) || `nº ${i + 1}`}»`);
          salida.push({ ...base, tipo: "borrado", ruta, puesto: i, etiqueta, valor: a[i], antes: enPalabras(a[i]), ahora: "" });
        });
      } else if (esObjeto(a) && esObjeto(b)) {
        for (const k of Object.keys(a)) {
          const def = campos?.find((c) => c.name === k);
          comparar(a[k], b[k], def?.fields, [...ruta, k], `${etiqueta} › ${def?.label ?? k}`);
        }
      } else salida.push({ ...base, tipo: "cambiado", ruta, etiqueta, valor: a, antes: enPalabras(a), ahora: enPalabras(b) });
    };
    comparar(antes, leerDatos(join(carpetaAhora, f.archivo), f.formato), f.campos, [], f.etiqueta);
  }
  return salida;
}

/** Para marcarlo en el formulario y volver a encontrarlo al proponerlo. */
export const claveRecuperable = (r: Recuperable) => JSON.stringify([r.tipo, r.archivo, r.ruta, r.puesto ?? "", r.antes.slice(0, 40)]);

/** Pone lo elegido en los archivos de hoy y dice cuáles ha tocado. */
export function recuperar(carpetaAhora: string, carpetaAntes: string, elegidos: Recuperable[]): string[] {
  const tocados = new Set<string>();
  for (const archivo of new Set(elegidos.map((e) => e.archivo))) {
    const suyos = elegidos.filter((e) => e.archivo === archivo);
    const destino = join(carpetaAhora, archivo);
    tocados.add(archivo);
    if (suyos[0].tipo === "pagina") {
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, readFileSync(join(carpetaAntes, archivo)));
      continue;
    }
    let datos = leerDatos(destino, suyos[0].formato);
    // primero los cambiados: al volver a meter elementos en una lista, los puestos de los demás se mueven
    for (const e of [...suyos.filter((x) => x.tipo === "cambiado"), ...suyos.filter((x) => x.tipo === "borrado")]) {
      let o = datos;
      for (const k of e.ruta.slice(0, -1)) o = o[k] ??= {};
      const ultimo = e.ruta[e.ruta.length - 1];
      if (e.tipo === "cambiado") {
        if (ultimo === undefined) datos = e.valor;
        else o[ultimo] = e.valor;
        continue;
      }
      if (ultimo === undefined) (datos = Array.isArray(datos) ? datos : []).splice(e.puesto!, 0, e.valor);
      else (o[ultimo] = Array.isArray(o[ultimo]) ? o[ultimo] : []).splice(e.puesto!, 0, e.valor);
    }
    escribirDatos(destino, suyos[0].formato, datos);
  }
  return [...tocados];
}

/** Fotos que usa lo recuperado y que se han borrado desde entonces: hay que devolverlas también. */
export function fotosQueFaltan(elegidos: Recuperable[], rutasAntes: string[], rutasAhora: string[]): string[] {
  const textos: string[] = [];
  const juntar = (v: unknown): void => (typeof v === "string" ? void textos.push(v) : v && typeof v === "object" ? Object.values(v).forEach(juntar) : undefined);
  elegidos.forEach((e) => juntar(e.valor));
  const hoy = new Set(rutasAhora);
  // «/img/azul.jpg» puede estar en «public/img/azul.jpg»: vale si la ruta acaba igual
  return rutasAntes.filter((r) => /\.(jpe?g|png|webp|gif|svg|avif|pdf)$/i.test(r) && !hoy.has(r) && textos.some((t) => t.length < 300 && `/${r}`.endsWith(`/${t.replace(/^\.?\//, "")}`)));
}

export interface Version {
  sha: string;
  fecha: string;
  titulo: string;
}
export interface Mes {
  mes: string; // «2026-12»
  hueco: number; // cuántos días de la semana hay antes del día 1 (empezando en lunes)
  dias: { dia: number; sha?: string; cambios: number }[];
}

/** El calendario: de cada día con cambios, cómo quedó la web al acabar. `versiones`, de la más nueva a la más vieja. */
export function meses(versiones: Version[]): Mes[] {
  const porDia = new Map<string, { sha: string; cambios: number }>();
  for (const v of versiones) {
    const dia = new Date(v.fecha).toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
    const ya = porDia.get(dia);
    if (ya) ya.cambios++;
    else porDia.set(dia, { sha: v.sha, cambios: 1 });
  }
  return [...new Set([...porDia.keys()].map((d) => d.slice(0, 7)))].map((mes) => {
    const [a, m] = mes.split("-").map(Number);
    return {
      mes,
      hueco: (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7,
      dias: Array.from({ length: new Date(Date.UTC(a, m, 0)).getUTCDate() }, (_, i) => ({ dia: i + 1, cambios: 0, ...porDia.get(`${mes}-${String(i + 1).padStart(2, "0")}`) })),
    };
  });
}
