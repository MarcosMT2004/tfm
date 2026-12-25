// Lector de comprobadores propios: muchas webs traen un script que revisa los datos antes de generarse
// (el Portfolio: «npm run check:content» → scripts/validate-content.mjs) y para la publicación si algo
// no le gusta. Esas reglas están escritas en su código, así que se pueden leer sin probar a ciegas.
//
// Sin IA y sin entender JavaScript entero: se buscan unas pocas formas fijas, las que usa casi todo el
// mundo para comprobar datos (lista de obligatorios, expresión regular, «.length > N», tamaño en MB,
// «new Set([...]).has(...)»…). Lo que no encaja en ellas se ignora. Por eso cada regla leída se
// confirma después rompiéndola a propósito una vez (ver confirmar en reglas.ts): si el comprobador no
// la frena, se descarta.
import { execSync } from "node:child_process";
import { conLimites } from "../limites.js";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Campo, rutaTexto } from "./panel.js";
import { escribirDatos, leerDatos } from "./datos.js";
import type { NoSePuede, Regla } from "./reglas.js";

export interface Comprobador {
  archivo: string; // ruta del script, relativa a la web
  orden: string; // la orden que lo ejecuta (npm run check:content)
  codigo: string;
}

/** Una regla leída del código, todavía sin confirmar. «nombres» son los nombres de campo, como en el panel. */
export interface Pista {
  nombres: string[]; // ["photos", "alt"]; vacío en «maxsize» (vale para todas las fotos que lee)
  clave: "required" | "pattern" | "list.min" | "list.max" | "maxsize" | "valores" | "unico" | "igual-al-archivo";
  valor?: any;
  linea: number;
}

/**
 * Los comprobadores son los scripts de Node que la orden de generar ejecuta antes del generador:
 * «npm run check:content && npm run build» → package.json → «node scripts/validate-content.mjs».
 */
export function buscarComprobadores(carpeta: string, construir: string): Comprobador[] {
  const paquete = join(carpeta, "package.json");
  const scripts: Record<string, string> = existsSync(paquete) ? JSON.parse(readFileSync(paquete, "utf-8")).scripts ?? {} : {};
  const salida: Comprobador[] = [];
  for (const orden of construir.split("&&").map((o) => o.trim())) {
    const npm = orden.match(/^npm run ([\w:.-]+)$/);
    const real = npm ? scripts[npm[1]] ?? "" : orden;
    const archivo = real.match(/^node\s+(\S+\.(?:m?js|cjs))\b/)?.[1];
    if (archivo && existsSync(join(carpeta, archivo))) salida.push({ archivo, orden, codigo: readFileSync(join(carpeta, archivo), "utf-8") });
  }
  return salida;
}

export function leerComprobador(codigo: string): Pista[] {
  const pistas: Pista[] = [];
  const linea = (i: number) => codigo.slice(0, i).split("\n").length;
  const poner = (nombres: string[], clave: Pista["clave"], valor: any, i: number) => {
    if (!pistas.some((p) => p.nombres.join(".") === nombres.join(".") && p.clave === clave && JSON.stringify(p.valor) === JSON.stringify(valor))) pistas.push({ nombres, clave, valor, linea: linea(i) });
  };
  const textos = (lista: string) => [...lista.matchAll(/["'`]([^"'`]+)["'`]/g)].map((m) => m[1]);

  // 1. Qué variables son una entrada de datos y cuáles un elemento de una de sus listas
  //    project = JSON.parse(...)                        → project es la entrada: []
  //    for (const [i, photo] of project.photos.entries()) → photo es un elemento: ["photos"]
  const donde = new Map<string, string[]>();
  for (const m of codigo.matchAll(/(\w+)\s*=\s*(?:JSON|YAML|yaml)\.parse\(/g)) donde.set(m[1], []);
  for (const m of codigo.matchAll(/for\s*\(\s*(?:const|let)\s+(?:\[\s*\w+\s*,\s*(\w+)\s*\]|(\w+))\s+of\s+(\w+)\.(\w+)(?:\.entries\(\))?\s*\)/g)) {
    const base = donde.get(m[3]);
    if (base) donde.set(m[1] ?? m[2], [...base, m[4]]);
  }
  const campo = (variable: string, nombre: string) => (donde.has(variable) ? [...donde.get(variable)!, nombre] : undefined);
  const cada = (re: RegExp, hacer: (m: RegExpMatchArray, nombres: string[]) => void) => {
    for (const m of codigo.matchAll(re)) {
      const nombres = campo(m[1], m[2]);
      if (nombres) hacer(m, nombres);
    }
  };

  // 2. Obligatorios: const requiredFields = ["title", ...]  y  if (!photo.alt)
  for (const m of codigo.matchAll(/const\s+\w*(?:required|obligatori)\w*\s*=\s*\[([^\]]*)\]/gi)) for (const t of textos(m[1])) poner([t], "required", true, m.index!);
  cada(/if\s*\(\s*!\s*(\w+)\.(\w+)\s*\)/g, (m, n) => poner(n, "required", true, m.index!));

  // 3. Formato: /^[a-z0-9-]+$/.test(project.slug ...)
  for (const m of codigo.matchAll(/\/((?:\\.|[^\/\n\\])+)\/[a-z]*\.test\(\s*(\w+)\.(\w+)/g)) {
    const n = campo(m[2], m[3]);
    if (n) poner(n, "pattern", m[1], m.index!);
  }

  // 4. Número de elementos o de letras: project.photos.length > 15 · === 0 · < 2
  cada(/(\w+)\.(\w+)\.length\s*(>=|>|===|==|<=|<)\s*(\d+)/g, (m, n) => {
    const k = Number(m[4]);
    if (m[3] === ">") poner(n, "list.max", k, m.index!);
    else if (m[3] === ">=") poner(n, "list.max", k - 1, m.index!);
    else if (m[3] === "<") poner(n, "list.min", k, m.index!);
    else if (m[3] === "<=") poner(n, "list.min", k + 1, m.index!);
    else if (k === 0) poner(n, "list.min", 1, m.index!);
  });

  // 5. Valores permitidos: const allowed = new Set([...]) … !allowed.has(photo.layout)
  //    Y valores que no se pueden repetir: const slugs = new Set() … slugs.has(project.slug)
  const conjuntos = new Map<string, string[]>();
  for (const m of codigo.matchAll(/const\s+(\w+)\s*=\s*new\s+Set\(\s*(?:\[([^\]]*)\])?\s*\)/g)) conjuntos.set(m[1], m[2] === undefined ? [] : textos(m[2]));
  for (const m of codigo.matchAll(/(!?)\s*(\w+)\.has\(\s*(\w+)\.(\w+)\s*\)/g)) {
    const valores = conjuntos.get(m[2]);
    const n = campo(m[3], m[4]);
    if (!valores || !n) continue;
    if (valores.length && m[1] === "!") poner(n, "valores", valores, m.index!);
    else if (!valores.length && !m[1]) poner(n, "unico", undefined, m.index!);
  }

  // 6. El valor tiene que coincidir con el nombre del archivo: `${project.slug}.json` !== file
  cada(/`\$\{(\w+)\.(\w+)\}[^`]*`\s*!==?\s*\w+/g, (m, n) => poner(n, "igual-al-archivo", undefined, m.index!));

  // 7. Tamaño máximo de archivo: 5 * 1024 * 1024 (vale para las fotos que lee el comprobador)
  for (const m of codigo.matchAll(/(\d+)\s*\*\s*1024\s*\*\s*1024/g)) poner([], "maxsize", `${m[1]}MB`, m.index!);

  return pistas;
}

// ---------- Confirmar cada pista rompiéndola una vez y convertirla en regla del panel ----------

/** Ejecuta la orden del comprobador en la carpeta: true si para la publicación (termina con error). */
function frena(carpeta: string, orden: string): boolean {
  try {
    execSync(conLimites(orden), { cwd: carpeta, stdio: "pipe", timeout: 120_000 });
    return false;
  } catch {
    return true;
  }
}

/** Un valor que no cumple la expresión regular (se prueba con unos pocos hasta dar con uno). */
function queNoCumpla(regex: string): string | undefined {
  const re = new RegExp(regex);
  return ["Texto Con Espacios ¿?", "<b>", "-", "a".repeat(300), ""].find((v) => !re.test(v));
}

/**
 * Lee los comprobadores de la web, confirma cada regla rompiéndola a propósito una sola vez (solo se
 * ejecuta el comprobador, no la web entera: menos de un segundo) y devuelve:
 *   - reglas: lo que se puede poner en .pages.yml y el panel todavía no exige
 *   - notas: lo que el comprobador frena pero el panel no puede impedir (para el Guardián)
 *   - descartadas: lo que parecía una regla pero no frena (un aviso, una comprobación que no se cumple)
 * Cada cambio se deshace al acabar: la carpeta queda como estaba.
 */
export function reglasDelComprobador(carpeta: string, construir: string, campos: Campo[]): { reglas: Regla[]; notas: NoSePuede[]; descartadas: Pista[] } {
  const reglas: Regla[] = [];
  const notas: NoSePuede[] = [];
  const descartadas: Pista[] = [];

  for (const comp of buscarComprobadores(carpeta, construir)) {
    // los campos de los archivos que lee este comprobador (su carpeta aparece escrita en el código)
    const suyos = campos.filter((c) => {
      const dir = c.archivo.includes("/") ? c.archivo.slice(0, c.archivo.lastIndexOf("/")) : c.archivo;
      return comp.codigo.includes(`"${dir}"`) || comp.codigo.includes(`'${dir}'`) || comp.codigo.includes(`"${c.archivo}"`) || comp.codigo.includes(`'${c.archivo}'`);
    });
    const dondeEsta = (p: Pista) => `${comp.archivo}, línea ${p.linea}`;

    for (const p of leerComprobador(comp.codigo)) {
      const objetivo = p.clave === "maxsize" ? suyos.filter((c) => c.def.type === "image") : suyos.filter((c) => c.defRuta.nombres.join(".") === p.nombres.join("."));
      const c = objetivo[0];
      if (!c) continue;
      const d = c.def;
      // ¿el panel ya lo exige? Entonces no hace falta ni probarlo
      const lista = typeof d.list === "object" ? d.list : {};
      const actual = typeof d.pattern === "string" ? d.pattern : d.pattern?.regex;
      const yaEsta =
        (p.clave === "required" && d.required) ||
        (p.clave === "pattern" && actual === p.valor) ||
        (p.clave === "list.max" && (!d.list || (lista.max ?? Infinity) <= p.valor)) ||
        (p.clave === "list.min" && (!d.list || (lista.min ?? 0) >= p.valor)) ||
        (p.clave === "valores" && d.type === "select") ||
        (p.clave === "maxsize" && objetivo.every((x) => x.def.options?.maxsize !== undefined && parseFloat(String(x.def.options.maxsize)) <= parseFloat(p.valor)));
      if (yaEsta) continue;

      if (!confirmar(carpeta, comp.orden, p, c)) {
        descartadas.push(p);
        continue;
      }
      const porque = (que: string) => `${que}: el comprobador de la web lo exige (${dondeEsta(p)})`;
      const poner = (x: Campo, clave: Regla["clave"], valor: any, que: string, mensaje?: string) =>
        reglas.push({ campo: rutaTexto(x), defRuta: x.defRuta, clave, valor, mensaje, porque: porque(que), origen: "comprobador de la web" });
      const nota = (que: string, arreglo: string) => notas.push({ campo: rutaTexto(c), que: `${que} (${dondeEsta(p)})`, arreglo });

      switch (p.clave) {
        case "required":
          poner(c, "required", true, "si se deja vacío, la web se niega a publicar");
          break;
        case "pattern":
          poner(c, "pattern", p.valor, "con otro formato, la web se niega a publicar", "Formato no válido: mira el ejemplo de la etiqueta");
          break;
        case "list.max":
          poner(c, "list.max", p.valor, `con más de ${p.valor} elementos, la web se niega a publicar`);
          break;
        case "list.min":
          poner(c, "list.min", p.valor, `con menos de ${p.valor}, la web se niega a publicar`);
          break;
        case "maxsize":
          for (const x of objetivo) poner(x, "maxsize", p.valor, `con una foto de más de ${p.valor}, la web se niega a publicar`);
          break;
        case "valores":
          nota(`la web solo admite: ${p.valor.join(", ")}`, "convertir el campo en un desplegable (select) con esas opciones");
          break;
        case "unico":
          nota("no se puede repetir el mismo valor en dos entradas: la web se niega a publicar", "Guardián: comprobar antes de publicar que no se repite (el panel no compara una entrada con otra)");
          break;
        case "igual-al-archivo":
          nota("tiene que coincidir con el nombre del archivo: si se cambia después de crear la entrada, la web se niega a publicar", "avisarlo en la descripción del campo; el Guardián lo frena antes de publicar");
          break;
      }
    }
  }
  return { reglas, notas, descartadas };
}

/** Rompe la pista a propósito en la carpeta, ejecuta el comprobador y lo deja todo como estaba. */
function confirmar(carpeta: string, orden: string, p: Pista, c: Campo): boolean {
  const guardados = new Map<string, Buffer | undefined>();
  const tocar = (ruta: string) => {
    if (!guardados.has(ruta)) guardados.set(ruta, existsSync(ruta) ? readFileSync(ruta) : undefined);
  };
  const cambiar = (archivo: string, ruta: Campo["ruta"], valor: (v: any) => any) => {
    const completa = join(carpeta, archivo);
    tocar(completa);
    const datos = leerDatos(completa, c.formato);
    let o = datos;
    for (const k of ruta.slice(0, -1)) o = o?.[k];
    if (!o) return false;
    o[ruta[ruta.length - 1]] = valor(o[ruta[ruta.length - 1]]);
    escribirDatos(completa, c.formato, datos);
    return true;
  };

  try {
    let hecho = false;
    switch (p.clave) {
      case "required":
        hecho = cambiar(c.archivo, c.ruta, () => "");
        break;
      case "pattern": {
        const malo = queNoCumpla(p.valor);
        if (malo !== undefined) hecho = cambiar(c.archivo, c.ruta, () => malo);
        break;
      }
      case "list.max":
        hecho = cambiar(c.archivo, c.ruta, (v) => (Array.isArray(v) && v.length ? Array.from({ length: p.valor + 1 }, (_, i) => v[i % v.length]) : v));
        break;
      case "list.min":
        hecho = cambiar(c.archivo, c.ruta, (v) => (Array.isArray(v) ? v.slice(0, p.valor - 1) : v));
        break;
      case "valores":
        hecho = cambiar(c.archivo, c.ruta, () => "valor-que-no-existe");
        break;
      case "igual-al-archivo":
        hecho = cambiar(c.archivo, c.ruta, () => "torpe-distinto");
        break;
      case "unico": {
        // otra entrada de la misma colección con el mismo valor que la primera
        const dir = c.archivo.slice(0, c.archivo.lastIndexOf("/"));
        const otro = readdirSync(join(carpeta, dir)).sort().map((f) => `${dir}/${f}`).find((f) => f !== c.archivo && /\.(json|ya?ml|mdx?)$/.test(f));
        if (!otro) break;
        let v = leerDatos(join(carpeta, c.archivo), c.formato);
        for (const k of c.ruta) v = v?.[k];
        hecho = cambiar(otro, c.ruta, () => v);
        break;
      }
      case "maxsize": {
        // la foto a la que apunta el campo pasa a pesar justo un poco más del límite
        let v = leerDatos(join(carpeta, c.archivo), c.formato);
        for (const k of c.ruta) v = v?.[k];
        if (typeof v !== "string") break;
        const relativa = v.replace(/^\/+/, "");
        const foto = [join(carpeta, relativa), join(carpeta, c.medio.input, relativa.slice(c.medio.output.replace(/^\/+/, "").length))].find(existsSync);
        if (!foto) break;
        tocar(foto);
        const bytes = parseFloat(p.valor) * 1024 * 1024 + 1;
        writeFileSync(foto, Buffer.concat([readFileSync(foto), Buffer.alloc(Math.max(0, bytes - statSync(foto).size))]));
        hecho = true;
        break;
      }
    }
    return hecho && frena(carpeta, orden);
  } finally {
    for (const [ruta, antes] of guardados) {
      if (antes === undefined) rmSync(ruta, { force: true });
      else writeFileSync(ruta, antes);
    }
  }
}
