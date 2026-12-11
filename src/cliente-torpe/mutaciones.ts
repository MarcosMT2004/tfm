// Los «cambios raros»: lo que un cliente torpe (o con prisa) puede hacer desde el panel.
//
// Cada cambio dice si es REALISTA: si el panel (Pages CMS) dejaría guardarlo. Desde diciembre de 2026
// Pages CMS no deja guardar si falta un campo obligatorio («required») o si no se cumple su
// «pattern», «minlength», «maxlength», «min» o «max». Lo que el panel ya impide se prueba igual (por si
// alguien edita el archivo a mano o el panel cambia), pero se cuenta aparte.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { Campo, Ruta, rutaTexto } from "./panel.js";
import { FOTOS_RARAS, FotoRara } from "./imagenes.js";
import { escribirDatos, Formato, leerDatos } from "./datos.js";

export interface Mutacion {
  id: string; // inicio.frase · larguisimo
  campo: string; // inicio.frase
  tipoCampo: string;
  cambio: string; // larguisimo
  explicacion: string; // en palabras normales
  realista: boolean;
  /** Aplica el cambio en la copia de trabajo. */
  aplicar(carpeta: string, fotosRaras: string): void;
}

export const BORRAR = Symbol("borrar");

export function cambiarDatos(carpeta: string, archivo: string, formato: Formato, ruta: Ruta, nuevo: (actual: any) => any) {
  const ruta_ = join(carpeta, archivo);
  const datos = leerDatos(ruta_, formato);
  let o = datos;
  for (const p of ruta.slice(0, -1)) {
    if (o[p] === undefined || o[p] === null) o[p] = {}; // el panel crea el bloque al rellenar un campo de dentro
    o = o[p];
  }
  const ultimo = ruta[ruta.length - 1];
  const v = nuevo(o[ultimo]);
  if (v === BORRAR) {
    if (Array.isArray(o)) o.splice(Number(ultimo), 1);
    else delete o[ultimo];
  } else o[ultimo] = v;
  escribirDatos(ruta_, formato, datos);
}

const FRASE = "Exposición colectiva en la sala municipal de cultura con obras de gran formato ";
const ENLACE = "https://www.ayuntamiento-de-madridejos.es/exposiciones/2026/obra-seleccionada-certamen-provincial";
// Un correo largo pegado en un texto: el navegador no puede partirlo (no tiene guiones ni barras), a
// diferencia de un enlace. Lo descubrió la comparación con el azar (11-12-2026): las «palabras» largas al
// azar se salían de la pantalla en campos donde el enlace sí se partía.
/** Texto pegado desde Word o WhatsApp: los espacios son «duros» (U+00A0) y la línea no se puede partir. */
export const PEGADO_DE_WORD = "Exposición colectiva de pintura y fotografía en la sala de cultura".replace(/ /g, "\u00A0");
/** Tres espacios de ancho cero: no se ven, pero JavaScript no los quita con trim(): el campo parece relleno. */
export const SOLO_INVISIBLE = "\u200B\u200B\u200B";
const CORREO = "informacion.asociacion.productores@federaciondeasociacionesdeproductores.org";
export const HTML = '<img src=x onerror="alert(1)"><b>Título</b> & "comillas"';

/** ¿Dejaría el panel guardar este valor en este campo? */
export function panelLoDeja(c: Campo, v: any): boolean {
  const d = c.def;
  if ((d as any).readonly) return false; // un campo de solo lectura no se puede cambiar desde el panel
  // Pages CMS 3.2.1 (leído en su código, 2026-12-11): al guardar quita «», null, listas vacías y bloques
  // vacíos (sanitizeStructuredContent). Vaciar algo es, por tanto, quitarlo del archivo (BORRAR).
  if (v === "" || v === null || (Array.isArray(v) && v.length === 0)) return false;
  // no deja guardar un elemento vacío en una lista, tenga o no campos obligatorios dentro
  const vacio = (x: any) => x === undefined || x === null || x === "" || (typeof x === "object" && !Array.isArray(x) && Object.values(x).every(vacio));
  if (d.list && Array.isArray(v) && v.some(vacio)) return false;
  // casillas y fechas se eligen con un control del panel: no se puede escribir texto libre
  if (d.type === "boolean" && v !== BORRAR && typeof v !== "boolean") return false;
  if (d.type === "date" && typeof v === "string" && !/^\d{4}-\d{2}-\d{2}/.test(v)) return false;
  // quitar el valor: no si es obligatorio (en un bloque, «required» en el propio bloque; los obligatorios de
  // dentro solo cuentan si el bloque tiene algo) ni si la lista exige un mínimo
  if (v === BORRAR) return !d.required && !(typeof d.list === "object" && (d.list.min ?? 0) > 0);
  // un campo de texto guarda siempre texto (nunca un número)
  if (["string", "text", "rich-text"].includes(d.type) && !d.list && typeof v !== "string") return false;
  if (typeof v === "string" && ["string", "text", "rich-text"].includes(d.type)) {
    if (d.options?.maxlength && v.length > d.options.maxlength) return false;
    if (d.options?.minlength && v.trim().length < d.options.minlength) return false;
    const re = typeof d.pattern === "string" ? d.pattern : d.pattern?.regex;
    if (re && !new RegExp(re).test(v)) return false;
  }
  if (d.type === "number") {
    if (typeof v !== "number") return false;
    if (d.options?.min !== undefined && v < d.options.min) return false;
    if (d.options?.max !== undefined && v > d.options.max) return false;
  }
  if (d.type === "select") {
    const vals = (d.options?.values ?? []).map((x) => (typeof x === "string" ? x : x.value));
    return vals.includes(v);
  }
  if (typeof d.list === "object" && Array.isArray(v) && d.list.max !== undefined && v.length > d.list.max) return false;
  return true;
}

type Plan = [cambio: string, explicacion: string, valor: (actual: any) => any];

function textos(c: Campo): Plan[] {
  const max = c.def.options?.maxlength;
  // si el panel pone un máximo de letras, se prueba justo en el máximo: es lo peor que el cliente puede hacer
  const largo = max ? FRASE.repeat(Math.ceil(max / FRASE.length)).slice(0, max) : FRASE.repeat(5).trim();
  return [
    ["vaciar", "deja el campo vacío (Pages CMS lo borra del archivo)", () => BORRAR],
    ["nulo", "el campo queda guardado como «null»", () => null],
    ["numero", "escribe solo un número (2026) y se guarda como número", () => 2026],
    ["solo-espacios", "escribe solo espacios", () => "   "],
    ["larguisimo", max ? `escribe el máximo que deja el panel (${max} letras)` : "pega un texto de 400 letras", () => largo],
    ["palabra-sin-espacios", "pega un enlace largo sin espacios", () => ENLACE],
    ["correo-largo", "pega un correo electrónico largo (no se puede partir)", () => CORREO],
    ["codigo-html", "pega texto con código HTML", () => HTML],
    // tercera ronda, idea 3: lo que se cuela al copiar y pegar
    ["pegado-de-word", "pega desde Word una frase con espacios que no dejan partir la línea", () => (max ? PEGADO_DE_WORD.slice(0, max) : PEGADO_DE_WORD)],
    ["solo-invisible", "pega un carácter invisible: el campo parece relleno pero sale vacío", () => SOLO_INVISIBLE],
  ];
}

function planes(c: Campo): Plan[] {
  const d = c.def;
  if (d.type === "object" && d.list)
    return [
      ["quitar-lista", "borra todos los elementos (Pages CMS quita la lista del archivo)", () => BORRAR],
      ["lista-vacia", "deja la lista vacía", () => []],
      ["entrada-vacia", "añade un elemento y lo guarda sin rellenar", (a) => [...(Array.isArray(a) ? a : []), {}]],
      ["una-sola", "deja un único elemento", (a) => (Array.isArray(a) ? a.slice(0, 1) : a)],
      ["sesenta", "repite elementos hasta tener 60", (a) => (Array.isArray(a) && a.length ? Array.from({ length: 60 }, (_, i) => a[i % a.length]) : a)],
    ];
  if (d.type === "object") return [["vaciar", "deja todo el bloque vacío", () => BORRAR]];
  if (d.list)
    return [
      ["quitar-lista", "borra la lista", () => BORRAR],
      ["valor-raro", d.type === "number" ? "escribe algo que no es un número («tres»)" : "deja un elemento vacío", () => (d.type === "number" ? ["tres"] : [""])],
      ["sesenta", "repite elementos hasta tener 60", (a) => (Array.isArray(a) && a.length ? Array.from({ length: 60 }, (_, i) => a[i % a.length]) : a)],
    ];
  switch (d.type) {
    case "image":
    case "file":
      return [
        ["vaciar", d.type === "image" ? "quita la foto (Pages CMS borra el campo)" : "quita el archivo", () => BORRAR],
        ["foto-borrada", "el archivo se ha borrado del panel pero sigue puesto", () => `${c.medio.output}/foto-que-ya-no-existe.jpg`],
      ];
    case "select":
      return [
        ["vaciar", "no elige ninguna opción", () => BORRAR],
        ["opcion-rara", "queda una opción que no está en la lista", () => "Otra"],
      ];
    case "number":
      return [
        ["vaciar", "deja el número vacío", () => BORRAR],
        ["texto", "escribe letras", () => "tres"],
        ["negativo", "pone un número negativo (-1)", () => -1],
        ["enorme", "pone un número enorme", () => 999999999],
        ["decimal", "pone un decimal (2,5)", () => 2.5],
      ];
    case "boolean":
      return [
        ["vaciar", "deja la casilla sin valor", () => BORRAR],
        ["texto", "queda guardado como texto («sí»)", () => "sí"],
      ];
    case "date":
      return [
        ["vaciar", "deja la fecha vacía", () => BORRAR],
        ["fecha-imposible", "pone una fecha que no existe (30 de febrero)", () => "2026-02-30"],
        ["fecha-lejana", "pone una fecha muy lejana (año 2099)", () => "2099-01-01"],
        ["fecha-texto", "escribe la fecha con palabras («mañana»)", () => "mañana"],
      ];
    case "reference":
      return [
        ["vaciar", "no elige nada", () => BORRAR],
        ["referencia-rota", "apunta a algo que ya se ha borrado", () => "ya-no-existe"],
      ];
    default:
      return textos(c);
  }
}

function mutacionesDe(c: Campo): Mutacion[] {
  const campo = rutaTexto(c);
  const tipoCampo = c.def.list && c.def.type !== "object" ? `${c.def.type}[]` : c.def.type;
  const base = (cambio: string, explicacion: string, realista: boolean, aplicar: Mutacion["aplicar"]): Mutacion => ({
    id: `${campo} · ${cambio}`, campo, tipoCampo, cambio, explicacion, realista, aplicar,
  });
  // «realista» se calcula con el valor nuevo: ¿lo dejaría guardar el panel?
  // Un número o un «null» donde va texto solo los hemos visto en JSON (Víctor, noviembre de 2026); en YAML
  // no lo hemos comprobado, así que allí no se cuentan como realistas.
  // En un texto con formato (rich-text) el panel tiene un editor visual: si el cliente escribe código, se
  // guarda como texto normal, no como código. Por eso ahí el código HTML no cuenta como realista.
  const realista = (cambio: string, v: any) =>
    panelLoDeja(c, v) && !(["numero", "nulo"].includes(cambio) && c.formato !== "json") && !(cambio === "codigo-html" && c.def.type === "rich-text");
  // para saber si el panel deja guardar 60 elementos hace falta una lista de 60 de muestra
  const muestra = (cambio: string, valor: (a: any) => any) => (cambio === "sesenta" ? valor(Array.from({ length: 60 }, () => ({}))) : valor(undefined));
  const lista = planes(c).map(([cambio, explicacion, valor]) =>
    base(cambio, explicacion, realista(cambio, muestra(cambio, valor)), (carpeta) => cambiarDatos(carpeta, c.archivo, c.formato, c.ruta, valor)),
  );
  if (c.def.type === "image" && !c.def.list) {
    for (const nombre of Object.keys(FOTOS_RARAS) as FotoRara[]) {
      // el panel deja subir un PNG de 14.000 px o de 27 MB; el archivo que no es una foto lleva extensión .jpg
      // si el panel pone un tamaño máximo de foto (options.maxsize), no deja subir una más grande
      const cabe = !c.def.options?.maxsize || TAMANO_FOTO[nombre] <= aBytes(String(c.def.options.maxsize));
      lista.push(base(`sube-${nombre.replace(/\..*/, "")}`, `sube ${FOTOS_RARAS[nombre]}`, cabe && !(c.def as any).readonly, (carpeta, fotos) => {
        const destino = `torpe-${nombre}`;
        mkdirSync(join(carpeta, c.medio.input), { recursive: true });
        copyFileSync(join(fotos, nombre), join(carpeta, c.medio.input, destino));
        cambiarDatos(carpeta, c.archivo, c.formato, c.ruta, () => `${c.medio.output}/${destino}`);
      }));
    }
  }
  return lista;
}

/** Tamaño aproximado de cada foto rara, en bytes. */
const TAMANO_FOTO: Record<FotoRara, number> = {
  "no-es-imagen.jpg": 40, "cortada.png": 600_000, "pesada.png": 27_000_000, "gigante.png": 24_000, "transparente.png": 2_000, "alargada.png": 2_000, "vertical.png": 10_000,
};
function aBytes(t: string): number {
  const m = t.trim().match(/^([\d.]+)\s*(B|KB|MB|GB)?$/i);
  if (!m) return Infinity;
  return Number(m[1]) * ({ B: 1, KB: 1e3, MB: 1e6, GB: 1e9 } as Record<string, number>)[(m[2] ?? "B").toUpperCase()];
}

export function generarMutaciones(campos: Campo[]): Mutacion[] {
  return campos.flatMap(mutacionesDe);
}
