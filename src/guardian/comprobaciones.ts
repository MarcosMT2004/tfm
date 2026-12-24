// Comprobaciones rápidas, sin generar la web: lo que el panel de Pages CMS no puede impedir.
//   - una foto elegida que no existe (se borró) o que no es una foto de verdad
//   - una foto borrada que se sigue usando en otro sitio
//   - una foto más pesada de lo que la web acepta
//   - un número con decimales donde la web exige un número entero (si la web lo declara en su esquema)
// Cada aviso dice qué campo es y qué hacer, en palabras normales.
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from "node:fs";
import { join } from "node:path";
import { leerDatos } from "../cliente-torpe/datos.js";
import { archivoDelPanel, type CampoPanel, type Medio } from "../cliente-torpe/panel.js";
import { bajar, esquemaDeEntrada, esquemasAstro } from "../cliente-torpe/esquema.js";
import { Cambio, corto, Diferencias } from "./cambios.js";
import { clavesSinCampo } from "../cliente-torpe/ocultos.js";

export interface Aviso {
  grave: boolean; // grave = la web no se puede publicar así
  donde: string; // el campo, como lo ve el cliente
  que: string; // qué pasa
  hacer: string; // qué hacer
  general?: boolean; // no se sabe el campo exacto: «donde» son todos los cambios
}

const EXT_FOTO = /\.(jpe?g|png|gif|webp|avif|svg)$/i;

/** Mira los primeros bytes: una foto de verdad empieza siempre igual según su tipo. */
export function esFotoDeVerdad(ruta: string): boolean {
  const fd = openSync(ruta, "r");
  const b = Buffer.alloc(32);
  const n = readSync(fd, b, 0, 32, 0);
  closeSync(fd);
  const c = b.subarray(0, n);
  const hex = c.toString("hex");
  if (hex.startsWith("ffd8ff")) return true; // jpg
  if (hex.startsWith("89504e470d0a1a0a")) return true; // png
  if (c.toString("ascii", 0, 4) === "GIF8") return true;
  if (c.toString("ascii", 0, 4) === "RIFF" && c.toString("ascii", 8, 12) === "WEBP") return true;
  if (c.toString("ascii", 4, 8) === "ftyp") return true; // avif / heic
  if (/^\s*(<\?xml|<svg)/i.test(c.toString("utf-8"))) return true;
  return false;
}

/** Una subida a medias (se cortó la conexión) deja el principio bien y le falta el final. */
export function fotoCompleta(ruta: string): boolean {
  const tam = statSync(ruta).size;
  const fd = openSync(ruta, "r");
  const b = Buffer.alloc(Math.min(64, tam));
  readSync(fd, b, 0, b.length, tam - b.length);
  const ini = Buffer.alloc(8);
  readSync(fd, ini, 0, 8, 0);
  closeSync(fd);
  if (ini.toString("hex").startsWith("89504e47")) return b.includes(Buffer.from("IEND"));
  if (ini.toString("hex").startsWith("ffd8ff")) return b.includes(Buffer.from([0xff, 0xd9]));
  return true; // otros formatos: no se mira
}

/** «5MB», «500KB» o un número de bytes → bytes. */
function aBytes(t: string | number): number {
  if (typeof t === "number") return t;
  const m = String(t).trim().match(/^([\d.]+)\s*(B|KB|MB|GB)?$/i);
  if (!m) return Infinity;
  const k = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 }[(m[2] ?? "B").toUpperCase() as "B"];
  return Number(m[1]) * k;
}

/**
 * Ruta escrita en los datos → archivo dentro de la web. Puede venir como «/assets/images/x.jpg»
 * (salida de la biblioteca), «assets/images/x.jpg» o solo «x.jpg» (Ajat). Se prueban las bibliotecas
 * de fotos, empezando por la del campo, y se devuelve la primera que existe (o la más probable).
 */
function archivoDeRuta(valor: string, carpeta: string, medios: Medio[], preferido?: string): string | undefined {
  if (/^(https?:)?\/\//.test(valor) || valor.startsWith("data:")) return undefined; // foto de fuera: no es nuestra
  // un «%» suelto en la ruta (texto pegado) no se puede decodificar: se mira tal cual
  let v = valor.split(/[?#]/)[0];
  try {
    v = decodeURI(v);
  } catch {
    /* se queda tal cual */
  }
  const orden = [...medios.filter((m) => (m as any).name === preferido), ...medios];
  const candidatos: string[] = [];
  for (const m of orden) {
    const salida = m.output.replace(/\/+$/, "");
    const sinBarra = salida.replace(/^\//, "");
    if (salida && v.startsWith(salida + "/")) candidatos.push(m.input + v.slice(salida.length));
    else if (sinBarra && v.startsWith(sinBarra + "/")) candidatos.push(m.input + v.slice(sinBarra.length));
    else if (!v.startsWith("/")) candidatos.push(`${m.input}/${v}`);
  }
  candidatos.push(v.replace(/^\//, ""), `public/${v.replace(/^\//, "")}`);
  return candidatos.find((c) => existsSync(join(carpeta, c))) ?? candidatos[0];
}

function comprobarFoto(c: Cambio, valor: string, carpeta: string, medios: Medio[], avisos: Aviso[]) {
  if (!valor) return;
  const rel = archivoDeRuta(valor, carpeta, medios, c.def?.options?.media);
  if (!rel) return;
  const ruta = join(carpeta, rel);
  // en una foto que falta, o si solo queda la carpeta («/img/») o un «#», se dice lo que hay escrito
  const esArchivo = existsSync(ruta) && statSync(ruta).isFile();
  const nombre = existsSync(ruta) && !esArchivo ? valor : rel.split("/").pop();
  if (!esArchivo) {
    avisos.push({ grave: true, donde: c.etiqueta, que: `la foto o archivo «${nombre}» no existe (puede que se haya borrado de la biblioteca de fotos)`, hacer: "vuelve a elegir o subir la foto en ese campo" });
    return;
  }
  if (c.def?.type === "image" || EXT_FOTO.test(rel)) {
    if (!esFotoDeVerdad(ruta))
      avisos.push({ grave: true, donde: c.etiqueta, que: `«${nombre}» no es una foto (o está dañada), aunque el nombre lo parezca`, hacer: "sube la foto otra vez en JPG o PNG; si viene del móvil, ábrela y guárdala de nuevo antes" });
    else if (!fotoCompleta(ruta))
      avisos.push({ grave: true, donde: c.etiqueta, que: `«${nombre}» se subió a medias (le falta el final y se verá cortada o no se verá)`, hacer: "súbela otra vez con buena conexión" });
  }
  const max = c.def?.options?.maxsize;
  if (max !== undefined && statSync(ruta).size > aBytes(max))
    avisos.push({ grave: true, donde: c.etiqueta, que: `«${nombre}» pesa ${(statSync(ruta).size / 1048576).toFixed(1)} MB y la web acepta como mucho ${max}`, hacer: "reduce la foto (por ejemplo, a 2000 píxeles de ancho) y súbela otra vez" });
}

/** Recorre los datos con las definiciones del panel y llama a «cb» en cada campo «reference». */
function referencias(datos: any, defs: CampoPanel[], etiqueta: string, cb: (d: CampoPanel, v: any, etiqueta: string) => void) {
  if (!datos || typeof datos !== "object") return;
  // un archivo que es una lista entera: cada elemento con sus campos
  if (Array.isArray(datos)) return datos.forEach((x, i) => referencias(x, defs, `${etiqueta} (nº ${i + 1})`, cb));
  for (const d of defs) {
    const v = datos[d.name];
    const e = `${etiqueta} › ${d.label ?? d.name}`;
    if (d.type === "reference") cb(d, v, e);
    else if (d.type === "object" && d.fields) {
      if (Array.isArray(v)) v.forEach((x, i) => referencias(x, d.fields!, `${e} (nº ${i + 1})`, cb));
      else referencias(v, d.fields, e, cb);
    }
  }
}

/** Referencias que apuntan a una entrada que no existe (por ejemplo, un producto de una asociación borrada). */
function referenciasRotas(dif: Diferencias, despues: string, archivoPanel: string): Aviso[] {
  const avisos: Aviso[] = [];
  const panel = archivoDelPanel(join(despues, archivoPanel));
  const colecciones = new Map<string, string>();
  for (const e of panel.content ?? []) if (e.type === "collection") colecciones.set(e.name, String(e.path).replace(/^\/+|\/+$/g, ""));
  const nombres = (dir: string) => (existsSync(join(despues, dir)) ? readdirSync(join(despues, dir)).map((f) => f.replace(/\.\w+$/, "")) : []);
  const borradas = new Set(dif.entradasBorradas.map((e) => e.split("/").pop()!.replace(/\.\w+$/, "")));
  const cambiados = new Set(dif.cambios.map((c) => c.archivo));
  for (const f of dif.archivos) {
    const datos = leerDatos(join(despues, f.archivo), f.formato);
    referencias(datos, f.campos, f.etiqueta, (d, v, etiqueta) => {
      const dir = colecciones.get((d as any).options?.collection);
      // si la carpeta no existe (p. ej. los autores están en un solo archivo), no se sabe qué hay: no se avisa
      if (!dir || !existsSync(join(despues, dir))) return;
      const existen = new Set(nombres(dir));
      for (const x of (Array.isArray(v) ? v : [v]).filter((x) => typeof x === "string" && x)) {
        const clave = x.split("/").pop()!.replace(/\.\w+$/, "");
        if (existen.has(clave)) continue;
        // solo se avisa si tiene que ver con este cambio: se borró lo que apunta, o se cambió el campo
        if (!borradas.has(clave) && !cambiados.has(f.archivo)) continue;
        avisos.push({ grave: true, donde: etiqueta, que: borradas.has(clave) ? `apunta a «${clave}», que se ha borrado` : `apunta a «${clave}», que no existe`, hacer: "elige otra en ese campo, o recupera la que se borró" });
      }
    });
  }
  return avisos;
}

export function comprobacionesRapidas(dif: Diferencias, despues: string, conEsquema?: string, archivoPanel = ".pages.yml"): Aviso[] {
  const avisos: Aviso[] = [];
  if (!conEsquema) avisos.push(...referenciasRotas(dif, despues, archivoPanel));
  // 1. Fotos y archivos elegidos en los campos que han cambiado
  for (const c of dif.cambios) {
    if (!c.def || !["image", "file"].includes(c.def.type)) continue;
    const valores = Array.isArray(c.despues) ? c.despues : [c.despues];
    for (const v of valores) if (typeof v === "string") comprobarFoto(c, v, despues, dif.medios, avisos);
  }
  // 2. Fotos borradas que se siguen usando en algún sitio
  if (dif.fotosBorradas.length) {
    const textos = dif.archivos.map((f) => ({ f, texto: readFileSync(join(despues, f.archivo), "utf-8") }));
    for (const foto of dif.fotosBorradas) {
      const nombre = foto.split("/").pop()!;
      // el nombre entero, no dentro de otro: borrar «1.jpg» no afecta a «obra-1.jpg»
      const usado = new RegExp(`(^|[/"'\\s(=:])${nombre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|["'\\s)?#,])`, "m");
      const usan = textos.filter(({ texto }) => usado.test(texto)).map(({ f }) => f.etiqueta);
      if (usan.length)
        avisos.push({ grave: true, donde: usan.join(", "), que: `se ha borrado la foto «${nombre}», pero se sigue usando ahí`, hacer: "elige otra foto en ese campo o recupera la borrada" });
    }
  }
  // 3. Números enteros, si la web lo declara (esquemas de Astro, que están en la versión ya generada)
  if (conEsquema) {
    const esquemas = esquemasAstro(conEsquema);
    for (const c of dif.cambios) {
      if (typeof c.despues !== "number" || Number.isInteger(c.despues)) continue;
      const e = [...esquemas].find(([ruta]) => c.archivo === ruta || c.archivo.startsWith(ruta + "/"))?.[1];
      if (!e) continue;
      let s: any = esquemaDeEntrada(e);
      for (const p of c.ruta) if (typeof p === "string") s = bajar(s, p).hijo;
      if (s?.type === "integer")
        avisos.push({ grave: true, donde: c.etiqueta, que: `tiene que ser un número entero y pone ${corto(c.despues)}`, hacer: "quita los decimales" });
    }
  }
  return avisos;
}

/**
 * Datos que el panel no muestra y que se han perdido al guardar. Pages CMS reescribe el archivo solo con
 * los campos del panel (salvo con «settings.content.merge: true»), así que un dato oculto como «kind: legal»
 * desaparece sin que el cliente lo haya tocado. La web suele generarse igual, pero puede verse distinta
 * (en Ajat, la página legal pierde el bloque de contacto). No se frena: el cliente no puede arreglarlo
 * desde el panel. Se avisa para que Marcos ajuste el panel (ver cliente-torpe/ocultos.ts).
 */
export function datosOcultosBorrados(antes: string, despues: string, dif: Diferencias): Aviso[] {
  const avisos: Aviso[] = [];
  for (const f of dif.archivos) {
    if (!existsSync(join(antes, f.archivo))) continue; // entrada nueva: no había nada que perder
    const datosA = leerDatos(join(antes, f.archivo), f.formato);
    const datosB = leerDatos(join(despues, f.archivo), f.formato);
    const quedan = new Set(clavesSinCampo(datosB, f.campos));
    for (const clave of clavesSinCampo(datosA, f.campos).filter((k) => !quedan.has(k))) {
      const valor = clave.includes(".") ? undefined : datosA[clave];
      avisos.push({
        grave: false,
        donde: f.etiqueta,
        que: `al guardar se ha borrado «${clave}»${valor !== undefined ? ` (valía ${corto(valor)})` : ""}, un dato que el panel no muestra; la página puede verse distinta`,
        hacer: "no tienes que hacer nada: avisa a quien te lleva la web para que el panel lo conserve",
      });
    }
  }
  return avisos;
}
