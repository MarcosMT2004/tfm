// Mejora 2 (2026-12-16): reglas del panel que se escriben solas, en segundos.
//
// El buscador de reglas de siempre (reglas.ts) las saca rompiendo la web en una copia: es exacto, pero
// tarda (34 min el Cliente Torpe en la web de Víctor). Este lee solo el panel y el contenido que ya tiene la
// web y propone lo que «salta a la vista», sin generar nada:
//   - obligatorio: un texto o una foto que está relleno en todas las entradas;
//   - sin código: un texto que nunca lleva < ni > (si se pega código, puede ejecutarse en la página);
//   - formato: un campo donde todo son enlaces https://, correos o teléfonos;
//   - tope de letras: con 3 ejemplos o más, el más largo × 1,5 más 15 letras de holgura, redondeado;
//   - palabras seguidas: con 3 ejemplos o más, la más larga + 5 letras (nunca menos de 20); con menos, 30;
//   - listas: si nunca están vacías, al menos 1; como mucho, el doble de la más larga (mínimo 6).
// Son propuestas, no medidas: Marcos dice sí o no a cada una en la app («Reglas del panel»), igual que con las
// del Cliente Torpe, y las elegidas van al .pages.yml en una pull request. Cuando el Cliente Torpe mida
// la web, sus reglas (exactas) mandan sobre estas.
//
//   npx tsx src/cliente-torpe/reglas-rapidas.ts --web webs/victorcorts.json --copia webs-de-prueba/victorcorts-actual-d2e78eb
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { formatoDe, leerDatos } from "./datos.js";
import { HOLGURA_LETRAS, HOLGURA_PALABRA, MIN_EJEMPLOS, valoresDelContenido } from "./contenido.js";
import { archivoDelPanel, leerPanel, rutaTexto, type CampoPanel } from "./panel.js";
import type { Regla } from "./reglas.js";
import { reglaPuesta } from "../app/reglas-elegidas.js";

const TEXTOS = ["string", "text"];
const largo = (t: string) => Array.from(t).length;
const redondo = (n: number) => Math.ceil(n / 10) * 10;

// Formatos que se reconocen en los valores (todos tienen que cumplirlo)
const FORMATOS: { es: RegExp; regex: string; mensaje: string; nombre: string }[] = [
  { nombre: "enlaces", es: /^https?:\/\/\S+$/, regex: "^https?://[^\\s<>]+$", mensaje: "Tiene que ser una dirección que empiece por https://" },
  { nombre: "correos", es: /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i, regex: "^[^\\s@<>]+@[^\\s@<>]+\\.[A-Za-z]{2,}$", mensaje: "Tiene que ser un correo (nombre@dominio.es)" },
  { nombre: "teléfonos", es: /^\+?[\d\s().-]{6,20}$/, regex: "^\\+?[0-9 ().-]{6,20}$", mensaje: "Solo números, espacios y + ( ) -" },
];

/** Cuántos elementos tiene cada lista del panel en cada sitio donde aparece (clave «entrada:nombres»). */
function longitudesDeListas(carpeta: string, archivoPanel: string): Map<string, number[]> {
  const panel = archivoDelPanel(join(carpeta, archivoPanel));
  const limpia = (p: string) => String(p).replace(/^\/+|\/+$/g, "");
  const salida = new Map<string, number[]>();
  const bajar = (defs: CampoPanel[], obj: any, clave: string) => {
    if (!obj || typeof obj !== "object") return;
    for (const d of defs) {
      const k = clave.endsWith(":") ? clave + d.name : `${clave}.${d.name}`;
      const v = obj[d.name];
      if (d.list) {
        if (!salida.has(k)) salida.set(k, []);
        salida.get(k)!.push(Array.isArray(v) ? v.length : 0);
      }
      if (d.type === "object" && d.fields) for (const x of Array.isArray(v) ? v : [v]) bajar(d.fields, x, k);
    }
  };
  for (const [n, entrada] of (panel.content ?? []).entries()) {
    let archivos: string[] = [];
    if (entrada.type === "file") archivos = [limpia(entrada.path)];
    else if (entrada.type === "collection" && existsSync(join(carpeta, limpia(entrada.path))))
      archivos = readdirSync(join(carpeta, limpia(entrada.path))).filter((f) => /\.(md|mdx|json|ya?ml)$/.test(f)).map((f) => `${limpia(entrada.path)}/${f}`);
    for (const a of archivos.filter((x) => existsSync(join(carpeta, x)))) {
      const datos = leerDatos(join(carpeta, a), formatoDe(a, entrada.format));
      for (const x of Array.isArray(datos) ? datos : [datos]) bajar(entrada.fields ?? [], x, `${n}:`);
    }
  }
  return salida;
}

/** Las reglas que se ven en el panel y el contenido de la web, sin las que el panel ya tiene. */
export function reglasRapidas(carpeta: string, archivoPanel: string): Regla[] {
  const panel = leerPanel(carpeta, archivoPanel);
  const valores = valoresDelContenido(carpeta, archivoPanel);
  const listas = longitudesDeListas(carpeta, archivoPanel);
  const textoPanel = readFileSync(join(carpeta, archivoPanel), "utf-8");
  const salida: Regla[] = [];
  const vistos = new Set<string>(); // un campo de una lista sale una vez (el panel lo describe una vez)
  for (const c of panel.campos) {
    const clave = `${c.defRuta.entrada}:${c.defRuta.nombres.join(".")}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const d = c.def;
    const nueva = (k: Regla["clave"], valor: any, porque: string, mensaje?: string): Regla => ({ campo: rutaTexto(c), defRuta: c.defRuta, clave: k, valor, porque, origen: "datos de la web", ...(mensaje ? { mensaje } : {}) });
    const propuestas: Regla[] = [];

    // listas: nunca vacías → al menos 1; tope: el doble de la más larga (mínimo 6)
    if (d.list) {
      const ls = listas.get(clave) ?? [];
      if (ls.length && ls.every((n) => n > 0)) propuestas.push(nueva("list.min", 1, `nunca ha estado vacía (${ls.length === 1 ? "1 lista" : `${ls.length} listas`})`));
      if (ls.length) {
        const mas = Math.max(...ls);
        propuestas.push(nueva("list.max", Math.max(6, mas * 2), `la más larga tiene ${mas}; con muchas más, el diseño puede no aguantar`));
      }
    } else {
      const vs = (valores.get(clave)?.valores ?? []).map((v) => v.valor);
      const llenos = vs.filter((v) => v !== "" && v !== null && v !== undefined);
      // obligatorio: textos y fotos rellenos en todas partes (con 2 ejemplos o más)
      if ((TEXTOS.includes(d.type) || d.type === "image") && vs.length >= 2 && llenos.length === vs.length)
        propuestas.push(nueva("required", true, `está relleno en ${vs.length === 2 ? "los 2 sitios" : `los ${vs.length} sitios`} donde aparece`));
      if (TEXTOS.includes(d.type) && !d.options?.values) {
        const textos = llenos.filter((v): v is string => typeof v === "string");
        const formato = textos.length ? FORMATOS.find((f) => textos.every((t) => f.es.test(t.trim()))) : undefined;
        if (formato) propuestas.push(nueva("pattern", formato.regex, `todos los que hay son ${formato.nombre}`, formato.mensaje));
        else if (textos.length && textos.every((t) => !/[<>]/.test(t))) propuestas.push(nueva("pattern", "^[^<>]*$", "ninguno lleva < ni >; si se pega código, se ejecutaría en la página", "No uses los signos < ni >"));
        if (!formato) {
          // palabras sin espacios (un correo, un enlace pegado): con 3 ejemplos o más, la más larga + 5 y
          // nunca menos de 20; con menos, 30 (en las webs probadas se salían en el móvil desde 24-35 letras)
          const palabra = Math.max(0, ...textos.flatMap((t) => t.split(/\s+/).map(largo)));
          const pocos = textos.length < MIN_EJEMPLOS;
          const n = Math.max(pocos ? 30 : 20, palabra + HOLGURA_PALABRA);
          const porque = pocos ? `hay pocos ejemplos; por defecto, ${n} (en otras webs, palabras de 24-35 letras ya se salían en el móvil)` : `la palabra más larga que hay mide ${palabra} letras; una mucho más larga se sale en el móvil`;
          propuestas.push(nueva("pattern", `^(?![\\s\\S]*\\S{${n + 1}})[\\s\\S]*$`, porque, `Ninguna palabra de más de ${n} letras seguidas`));
        }
        if (textos.length >= MIN_EJEMPLOS) {
          const mas = Math.max(...textos.map(largo));
          propuestas.push(nueva("maxlength", redondo(Math.max(mas * 1.5, mas + HOLGURA_LETRAS)), `de ${textos.length} textos, el más largo mide ${mas} letras`));
        }
      }
    }
    // fuera lo que el panel ya tiene (o algo más estricto)
    salida.push(...propuestas.filter((r) => !reglaPuesta(textoPanel, r)));
  }
  return salida;
}

/** Junta las reglas del Cliente Torpe (exactas, mandan) con las rápidas que no repiten campo y tipo. */
export function juntarReglas(medidas: Regla[], rapidas: Regla[]): Regla[] {
  // dos «pattern» del mismo campo pueden ser cosas distintas (sin código / palabras seguidas / formato)
  const tipo = (r: Regla) => `${r.campo}|${r.clave}|${r.clave === "pattern" ? (/\\S\{/.test(String(r.valor)) ? "palabra" : String(r.valor) === "^[^<>]*$" ? "codigo" : "formato") : ""}`;
  const ya = new Set(medidas.map(tipo));
  return [...medidas, ...rapidas.filter((r) => !ya.has(tipo(r)))];
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("cliente-torpe/reglas-rapidas.ts")) {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const cfg = JSON.parse(readFileSync(arg("web")!, "utf-8"));
  const inicio = Date.now();
  const r = reglasRapidas(arg("copia")!, cfg.panel ?? ".pages.yml");
  const cuenta = (k: string) => r.filter((x) => x.clave === k).length;
  console.log(`${cfg.nombre}: ${r.length} reglas en ${Date.now() - inicio} ms · obligatorios ${cuenta("required")} · formato ${cuenta("pattern")} · tope de letras ${cuenta("maxlength")} · listas ${cuenta("list.min") + cuenta("list.max")}`);
  if (process.argv.includes("--json")) console.log(JSON.stringify(r, null, 2));
}
