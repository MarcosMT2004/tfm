// Mejora 3 de la ronda 6 (2026-12-16): «Está bien así».
//
// Un aviso leve que sale siempre (la foto recortada que al cliente le gusta así, un enlace a una red social
// que no contesta a los programas) se acaba ignorando, y con él los avisos de verdad. Como en Percy o
// Chromatic, Marcos lo da por bueno una vez y deja de salir en la app (historial, semáforo y Pendiente).
//   - Solo los leves: un aviso grave (la web se rompe) no se puede silenciar.
//   - La firma es el sitio y el texto exactos: si el cliente sube otra foto con otras medidas, es otro
//     aviso y vuelve a salir («mientras no cambie»).
//   - Se guarda en este ordenador (datos/aceptados.json), como las marcas de «¿Acertó el Guardián?», y se
//     puede deshacer con «Volver a avisar». El correo al cliente no cambia: solo se le escribe si se frena.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// GUARDIAN_ACEPTADOS solo se cambia en las pruebas, para no tocar el archivo de verdad
const ARCHIVO_POR_DEFECTO = "datos/aceptados.json";
const archivoAceptados = () => process.env.GUARDIAN_ACEPTADOS ?? ARCHIVO_POR_DEFECTO;

export interface AvisoAceptable {
  grave: boolean;
  donde: string;
  que: string;
}

/** Por web, las firmas de los avisos aceptados y cuándo. */
export type Aceptados = Record<string, Record<string, { fecha: string }>>;

export const firmaAviso = (a: Pick<AvisoAceptable, "donde" | "que">) => `${a.donde} · ${a.que}`;

export function leerAceptados(archivo = archivoAceptados()): Aceptados {
  if (!existsSync(archivo)) return {};
  try {
    return JSON.parse(readFileSync(archivo, "utf-8"));
  } catch {
    return {}; // archivo roto: se vuelve a avisar de todo, que es lo seguro
  }
}

function guardar(a: Aceptados, archivo: string) {
  mkdirSync(dirname(archivo), { recursive: true });
  writeFileSync(archivo, JSON.stringify(a, null, 2) + "\n");
}

export function aceptar(web: string, aviso: AvisoAceptable, archivo = archivoAceptados()) {
  if (aviso.grave) throw new Error("Un aviso grave no se puede dar por bueno: la web se rompería");
  const a = leerAceptados(archivo);
  (a[web] ??= {})[firmaAviso(aviso)] = { fecha: new Date().toISOString() };
  guardar(a, archivo);
}

export function quitarAceptado(web: string, firma: string, archivo = archivoAceptados()) {
  const a = leerAceptados(archivo);
  if (!a[web]?.[firma]) return;
  delete a[web][firma];
  guardar(a, archivo);
}

export function estaAceptado(web: string, aviso: AvisoAceptable, archivo = archivoAceptados()): boolean {
  return !aviso.grave && !!leerAceptados(archivo)[web]?.[firmaAviso(aviso)];
}

/** Los avisos que siguen saliendo y los que Marcos ya dio por buenos en esa web. */
export function separarAceptados<T extends AvisoAceptable>(web: string, avisos: T[], archivo = archivoAceptados()): { siguen: T[]; aceptados: T[] } {
  const delaWeb = leerAceptados(archivo)[web] ?? {};
  const aceptados = avisos.filter((a) => !a.grave && delaWeb[firmaAviso(a)]);
  return { siguen: avisos.filter((a) => !aceptados.includes(a)), aceptados };
}
