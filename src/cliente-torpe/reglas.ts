// Buscador de reglas: a partir de lo que rompe la web, propone las reglas que hay que poner en el panel
// (.pages.yml) para que el cliente no pueda guardar nada que la web no aguante.
//
//   npx tsx src/cliente-torpe/reglas.ts --web webs/federacion-kit.json --copia webs-de-prueba/federacion-kit [--trabajadores 4]
//
// Antes de nada, mira si hay datos que el panel no describe (ocultos.ts): Pages CMS los borraría al
// guardar, así que se propone «settings.content.merge: true».
// Usa tres fuentes:
//   1. Lo que la web ya exige en su código (esquemas de Astro): reglas exactas, sin probar nada.
//   1b. Lo que exige su comprobador propio, si tiene (comprobador.ts): se lee del código y cada regla
//      se confirma rompiéndola una vez.
//   2. Lo que rompió el Cliente Torpe (resultados/<copia>/resultados.json). Cuando hace falta un número
//      (máximo de letras, de elementos…), lo busca probando: parte en dos el intervalo hasta dar con el
//      último valor que no rompe (búsqueda binaria).
// Lo que el panel no puede impedir (una foto que no es una foto, una referencia a algo borrado…) se
// apunta aparte: es trabajo para el Guardián o para el código de la web.
// Escribe resultados/<copia>/reglas/: pages.propuesto.yml, reglas.md y reglas.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import YAML from "yaml";
import { leerConfig } from "./config.js";
import { Banco } from "./banco.js";
import { Campo, rutaTexto } from "./panel.js";
import { cambiarDatos } from "./mutaciones.js";
import { leerDatos } from "./datos.js";
import { bajar, esquemaDeEntrada, esquemasAstro } from "./esquema.js";
import { valoresDelContenido } from "./contenido.js";
import { Resultado } from "./informe.js";
import { reglasDelComprobador } from "./comprobador.js";
import { datosSinCampo, guardaTodo } from "./ocultos.js";

export interface Regla {
  campo: string;
  defRuta: Campo["defRuta"];
  clave: "required" | "readonly" | "pattern" | "minlength" | "maxlength" | "min" | "max" | "maxsize" | "list.min" | "list.max" | "merge";
  valor: any;
  mensaje?: string;
  porque: string;
  origen: "esquema de la web" | "comprobador de la web" | "datos de la web" | "prueba";
}

export interface NoSePuede {
  campo: string;
  que: string;
  arreglo: string;
}

function arg(nombre: string, defecto?: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : defecto;
}

export const FRASE = "Exposición colectiva en la sala municipal de cultura con obras de gran formato ";
export const LETRAS = "madridejosexposicionesobraseleccionadacertamenprovincial";

// ---------- 1. Reglas que ya exige la web (esquema) ----------
function reglasDelEsquema(carpeta: string, campos: Campo[]): { reglas: Regla[]; notas: NoSePuede[] } {
  const esquemas = esquemasAstro(carpeta);
  const reglas: Regla[] = [];
  const notas: NoSePuede[] = [];
  if (!esquemas.size) return { reglas, notas };
  for (const c of campos) {
    const entrada = [...esquemas].find(([ruta, e]) => (e.tipo === "file" ? c.archivo === ruta : c.archivo.startsWith(ruta + "/")));
    if (!entrada) continue;
    let s = esquemaDeEntrada(entrada[1]);
    let obligatorio = false;
    for (const nombre of c.defRuta.nombres) {
      const r = bajar(s, nombre);
      s = r.hijo;
      obligatorio = r.obligatorio;
      if (!s) break;
    }
    if (!s) continue;
    const d = c.def;
    const campo = rutaTexto(c);
    const poner = (clave: Regla["clave"], valor: any, porque: string, mensaje?: string) =>
      reglas.push({ campo, defRuta: c.defRuta, clave, valor, mensaje, porque, origen: "esquema de la web" });
    const tipo = Array.isArray(s.type) ? s.type.find((t: string) => t !== "null") : s.type;
    if (obligatorio && !d.required) poner("required", true, "la web lo exige y, si falta, no se publica");
    if (tipo === "string" && !d.list) {
      const actual = typeof d.pattern === "string" ? d.pattern : d.pattern?.regex;
      if (s.pattern && s.pattern !== actual) poner("pattern", s.pattern, "la web exige este formato", "Formato no válido: mira el ejemplo de la etiqueta");
      else if (!s.pattern && s.format === "email" && !actual) poner("pattern", "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", "la web exige un correo válido", "Escribe un correo válido");
      else if (!s.pattern && s.format === "uri" && !actual) poner("pattern", "^https?://\\S+$", "la web exige un enlace completo", "Escribe un enlace que empiece por https://");
      if (s.minLength && s.minLength > 1 && (d.options?.minlength ?? 0) < s.minLength) poner("minlength", s.minLength, `la web exige al menos ${s.minLength} letras`);
      if (s.maxLength && (d.options?.maxlength ?? Infinity) > s.maxLength) poner("maxlength", s.maxLength, `la web admite como mucho ${s.maxLength} letras`);
      if (s.enum && d.type !== "select") notas.push({ campo, que: `la web solo admite: ${s.enum.join(", ")}`, arreglo: "convertir el campo en un desplegable (select) con esas opciones" });
    }
    if ((tipo === "number" || tipo === "integer") && d.type === "number") {
      const min = s.exclusiveMinimum !== undefined ? s.exclusiveMinimum + (tipo === "integer" ? 1 : 0) : s.minimum;
      if (min !== undefined && (d.options?.min ?? -Infinity) < min) poner("min", min, `la web no admite menos de ${min}`);
      if (s.maximum !== undefined && s.maximum < 1e15 && (d.options?.max ?? Infinity) > s.maximum) poner("max", s.maximum, `la web no admite más de ${s.maximum}`);
      if (tipo === "integer") notas.push({ campo, que: "la web solo admite números enteros y el panel deja poner decimales", arreglo: "que el generador redondee, o avisar en la descripción del campo; Pages CMS no tiene opción para exigir enteros" });
    }
    if (tipo === "array" && d.list) {
      const lista = typeof d.list === "object" ? d.list : {};
      if (s.minItems && (lista.min ?? 0) < s.minItems) poner("list.min", s.minItems, `la web exige al menos ${s.minItems}`);
      if (s.maxItems && (lista.max ?? Infinity) > s.maxItems) poner("list.max", s.maxItems, `la web admite como mucho ${s.maxItems}`);
    }
  }
  return { reglas, notas };
}

// ---------- 0. Datos que el panel no muestra (Pages CMS los borra al guardar) ----------
function reglasDeDatosOcultos(carpeta: string, archivoPanel: string): { reglas: Regla[]; notas: NoSePuede[] } {
  if (guardaTodo(carpeta, archivoPanel)) return { reglas: [], notas: [] };
  const ocultos = datosSinCampo(carpeta, archivoPanel);
  if (!ocultos.length) return { reglas: [], notas: [] };
  const lista = ocultos.map((o) => `${o.seccion} › ${o.clave}`);
  return {
    reglas: [{ campo: "(todo el panel)", defRuta: { entrada: -1, nombres: [] }, clave: "merge", valor: true, porque: `al guardar, Pages CMS borra lo que el panel no describe: ${lista.slice(0, 6).join(", ")}${lista.length > 6 ? "…" : ""}`, origen: "datos de la web" }],
    notas: ocultos.map((o) => ({ campo: `${o.seccion} › ${o.clave}`, que: `está en ${o.archivos.length} ${o.archivos.length === 1 ? "archivo" : "archivos"} y no en el panel: Pages CMS lo borra al guardar`, arreglo: "«settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true»)" })),
  };
}

// ---------- 2. Reglas a partir de las pruebas ----------
/** «Ninguna palabra de más de n letras». En un texto con formato no cuenta la dirección de un enlace, que no se ve. */
export const formatoSinPalabrasLargas = (n: number, conFormato: boolean) =>
  conFormato ? `^(?![\\s\\S]*(?<!\\S)(?!\\S*\\]\\()\\S{${n + 1}})[\\s\\S]*$` : `^(?![\\s\\S]*\\S{${n + 1}})[\\s\\S]*$`;

/**
 * Quita las reglas que lo publicado ya incumple: el panel no dejaría guardar esa página ni sin tocar el campo.
 * Las del código de la web se quedan: sin cumplirlas no se publica.
 */
export function sinLasQueYaSeIncumplen(reglas: Regla[], carpeta: string, archivoPanel: string): { reglas: Regla[]; notas: NoSePuede[] } {
  const publicado = valoresDelContenido(carpeta, archivoPanel);
  const choca = (r: Regla, v: any) =>
    typeof v === "string" && v !== "" ? (r.clave === "pattern" && !new RegExp(r.valor).test(v)) || (r.clave === "maxlength" && v.length > r.valor)
    : typeof v === "number" ? (r.clave === "min" && v < r.valor) || (r.clave === "max" && v > r.valor)
    : false;
  const malas = reglas.filter((r) => r.origen === "prueba" && publicado.get(`${r.defRuta.entrada}:${r.defRuta.nombres.join(".")}`)?.valores.some((x) => choca(r, x.valor)));
  return {
    reglas: reglas.filter((r) => !malas.includes(r)),
    notas: malas.map((r) => ({ campo: r.campo, que: `${r.porque}; pero hay textos publicados que ya lo incumplen`, arreglo: "Guardián: avisa si un cambio lo rompe. Como regla del panel, no dejaría guardar lo que ya hay" })),
  };
}

/** Último valor entre «bien» (no rompe) y «mal» (rompe) que no rompe. */
async function buscarLimite(rompe: (n: number) => Promise<boolean>, bien: number, mal: number): Promise<number | undefined> {
  if (await rompe(bien)) return undefined; // ni siquiera el valor de partida aguanta: no es cuestión de tamaño
  while (mal - bien > 1) {
    const medio = Math.floor((bien + mal) / 2);
    if (await rompe(medio)) mal = medio;
    else bien = medio;
  }
  return bien;
}

async function reglasDeLasPruebas(banco: Banco, campos: Campo[], resultados: Resultado[], yaHay: Set<string>): Promise<{ reglas: Regla[]; notas: NoSePuede[] }> {
  const reglas: Regla[] = [];
  const notas: NoSePuede[] = [];
  const porCampo = new Map<string, Resultado[]>();
  // una foto recortada se avisa, pero no es motivo para prohibir nada: en neofaithcollective dejaba el título bloqueado
  const importan = (ps: Resultado["problemas"]) => ps.filter((p) => p.tipo !== "foto-recortada");
  for (const r of resultados.map((x) => ({ ...x, problemas: importan(x.problemas) }))) if (r.realista && r.problemas.length) porCampo.set(r.campo, [...(porCampo.get(r.campo) ?? []), r]);
  const tareas: Promise<void>[] = [];

  for (const [campo, rs] of porCampo) {
    const c = campos.find((x) => rutaTexto(x) === campo);
    if (!c) continue;
    const d = c.def;
    const cambios = new Map(rs.map((r) => [r.cambio, r]));
    const poner = (clave: Regla["clave"], valor: any, porque: string, mensaje?: string) => {
      // varias reglas de formato en el mismo campo se suman (aplicarReglas las combina); el resto, una vez
      const k = clave === "pattern" ? `${campo}|pattern:${valor}` : `${campo}|${clave}`;
      if (yaHay.has(k) || (clave === "pattern" && yaHay.has(`${campo}|pattern`))) return;
      yaHay.add(k);
      reglas.push({ campo, defRuta: c.defRuta, clave, valor, mensaje, porque, origen: "prueba" });
    };
    const nota = (que: string, arreglo: string) => notas.push({ campo, que, arreglo });
    const rompe = (valor: any) => async () => importan((await banco.probar((carpeta) => cambiarDatos(carpeta, c.archivo, c.formato, c.ruta, () => valor))).problemas).length > 0;
    const actual = (() => {
      let o = leerDatos(join(banco.base, c.archivo), c.formato);
      for (const p of c.ruta) o = o?.[p];
      return o;
    })();
    const que = (r: Resultado) => {
      const t = r.problemas[0].tipo;
      return t === "se-sale" ? "algo se sale de la pantalla" : t === "frenado" ? "la web se niega a publicar" : t === "no-publica" ? "la publicación se cae" : t === "ejecuta-codigo" ? "se ejecuta código en la página" : t === "recurso-roto" ? "se publica con una foto o un archivo roto" : t === "despliegue" ? "la web no se puede subir al alojamiento" : r.problemas[0].firma;
    };

    // Un texto que solo admite valores concretos (por ejemplo, la carpeta de un fotolibro): casi cualquier
    // cambio tumba la publicación. No es cuestión de largo: mejor que el cliente no lo toque.
    const deTexto = ["larguisimo", "palabra-sin-espacios", "codigo-html", "solo-espacios"].filter((k) => cambios.get(k)?.problemas.some((p) => p.tipo !== "se-sale"));
    // (si la web ya exige un formato, la regla de formato lo cubre: no hace falta bloquear el campo)
    if (["string", "text"].includes(d.type) && deTexto.length >= 3 && !yaHay.has(`${campo}|pattern`)) {
      // si es un enlace, lo que no aguanta es un texto que no lo sea: con otra dirección se prueba antes de cerrarlo
      if (/^https?:\/\/\S+$/.test(String(actual)) && !(await rompe("https://www.ejemplo.es/otra-pagina/")())) {
        poner("pattern", "^https?://[^\\s<>]+\\.[^\\s<>]+$", `con un texto que no es una dirección, ${que(cambios.get(deTexto[0])!)}`, "Tiene que ser una dirección que empiece por https://");
        continue;
      }
      poner("readonly", true, `con casi cualquier texto distinto, ${que(cambios.get(deTexto[0])!)}: solo admite valores concretos`);
      continue;
    }

    for (const r of rs) {
      switch (r.cambio) {
        case "vaciar":
        case "nulo":
          // en un bloque, «required» va en el propio bloque: los obligatorios de dentro no impiden vaciarlo
          // (Pages CMS 3.2.1: «required: true on an object means it can't be empty»)
          if (!d.list) poner("required", true, d.type === "object" ? `si se vacía el bloque entero, ${que(r)}` : `si se deja vacío, ${que(r)}`);
          break;
        case "solo-espacios":
          poner("pattern", "^(?!\\s*$)[\\s\\S]+$", `si se escriben solo espacios, ${que(r)}`, "No puede quedar en blanco");
          break;
        case "codigo-html":
          poner("pattern", "^[^<>]*$", `si se pega código, ${que(r)}`, "No uses los signos < ni >");
          break;
        case "larguisimo": {
          if (yaHay.has(`${campo}|pattern`)) break; // con un formato exigido, lo largo ya lo frena el formato
          const inicial = typeof actual === "string" ? actual.length : 1;
          const tope = (d.options?.maxlength ?? 400) + 1;
          tareas.push((async () => {
            const n = await buscarLimite((k) => rompe(FRASE.repeat(Math.ceil(k / FRASE.length) + 1).slice(0, k))(), Math.max(1, inicial), tope);
            if (n !== undefined) poner("maxlength", n, `con más de ${n} letras, ${que(r)}`);
            else nota(`con un texto largo, ${que(r)}, y ni siquiera aguanta el largo que tiene ahora`, "revisar el código de la web");
          })());
          break;
        }
        case "palabra-sin-espacios":
        case "correo-largo": {
          if (!r.problemas.some((p) => p.tipo === "se-sale")) break; // si para la publicación, lo cubren el formato o «readonly»
          // el enlace y el correo largo llevan a la misma regla: se busca el límite una sola vez por campo
          if (rs.some((x) => x !== r && ["palabra-sin-espacios", "correo-largo"].includes(x.cambio) && x.problemas.some((p) => p.tipo === "se-sale")) && r.cambio === "correo-largo") break;
          tareas.push((async () => {
            const n = await buscarLimite((k) => rompe(`Muestra ${LETRAS.repeat(3).slice(0, k)}`)(), 4, 99);
            if (n !== undefined) {
              poner("pattern", formatoSinPalabrasLargas(n, d.type === "rich-text"), `una palabra o enlace de más de ${n} letras seguidas se sale de la pantalla en el móvil`, `Ninguna palabra de más de ${n} letras seguidas`);
              nota(`las palabras largas se salen de la pantalla (a partir de ${n + 1} letras)`, "mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche");
            }
          })());
          break;
        }
        case "quitar-lista":
        case "lista-vacia":
          poner("list.min", 1, `si la lista se queda vacía, ${que(r)}`);
          break;
        case "una-sola":
          poner("list.min", 2, `con un solo elemento, ${que(r)}`);
          break;
        case "sesenta": {
          const inicial = Array.isArray(actual) ? actual.length : 1;
          tareas.push((async () => {
            const n = await buscarLimite((k) => rompe(Array.from({ length: k }, (_, i) => actual[i % actual.length]))(), inicial, 60);
            if (n !== undefined) poner("list.max", n, `con más de ${n} elementos, ${que(r)}`);
          })());
          break;
        }
        case "entrada-vacia": {
          const sub = (d.fields ?? []).find((f) => f.type === "image") ?? (d.fields ?? []).find((f) => ["string", "text"].includes(f.type));
          if (sub && !sub.required) {
            const hijo = campos.find((x) => x.archivo === c.archivo && x.defRuta.nombres.join(".") === [...c.defRuta.nombres, sub.name].join("."));
            if (hijo) {
              const k = `${rutaTexto(hijo)}|required`;
              if (!yaHay.has(k)) {
                yaHay.add(k);
                reglas.push({ campo: rutaTexto(hijo), defRuta: hijo.defRuta, clave: "required", valor: true, porque: `con un elemento guardado sin rellenar, ${que(r)}; con un campo obligatorio dentro, el panel ya no deja guardarlo vacío`, origen: "prueba" });
              }
            }
          }
          break;
        }
        case "sube-pesada": {
          const mb = Number((r.problemas[0].detalle.match(/(\d+)\s*MB/) ?? [])[1]) || 0;
          const limite = r.problemas[0].tipo === "despliegue" ? Math.max(1, banco.cfg.limiteArchivoMB - 5) : mb && mb < 25 ? mb : 10;
          poner("maxsize", `${limite}MB`, `con una foto de 27 MB, ${que(r)}`);
          break;
        }
        case "negativo":
          poner("min", 0, `con un número negativo, ${que(r)}`);
          break;
        case "enorme":
          tareas.push((async () => {
            let ultimoBien: number | undefined;
            for (let k = 1; k <= 9; k++) {
              if (await rompe(10 ** k)()) break;
              ultimoBien = 10 ** k;
            }
            if (ultimoBien !== undefined) poner("max", ultimoBien, `con un número muy grande, ${que(r)}`);
          })());
          break;
        case "numero":
          nota(`si el valor se guarda como número y no como texto, ${que(r)}`, "el generador debe pasarlo a texto (en el panel no se puede impedir)");
          break;
        case "decimal":
          if (!notas.some((x) => x.campo === campo && x.que.includes("enteros"))) nota(`con un número con decimales, ${que(r)}`, "el generador debe redondearlo, o explicarlo en la descripción del campo");
          break;
        case "foto-borrada":
          nota(`si se borra una foto que aún se usa, ${que(r)}`, "Guardián: comprobar antes de publicar que todas las fotos existen");
          break;
        case "referencia-rota":
          nota(`si se borra algo a lo que apunta este campo, ${que(r)}`, "Guardián: comprobar antes de publicar que lo que se enlaza existe");
          break;
        default:
          if (r.cambio.startsWith("sube-")) nota(`si se sube ${r.explicacion.replace(/^sube /, "")}, ${que(r)}`, "Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión)");
          else if (r.tipoCampo === "date") nota(`${r.explicacion}: ${que(r)}`, "Guardián o generador: comprobar la fecha");
          else nota(`${r.explicacion}: ${que(r)}`, "revisar a mano");
      }
    }
  }
  await Promise.all(tareas);
  return { reglas, notas };
}

// ---------- 3. Escribir el panel propuesto ----------
export function aplicarReglas(textoPanel: string, reglas: Regla[]): string {
  const doc = YAML.parseDocument(textoPanel, { uniqueKeys: false }); // Pages CMS admite una clave repetida
  for (const r of reglas) {
    // no es de un campo: que Pages CMS conserve al guardar lo que el panel no describe (ver ocultos.ts)
    if (r.clave === "merge") {
      doc.setIn(["settings", "content", "merge"], true);
      continue;
    }
    let nodo: any = (doc.get("content") as any)?.items?.[r.defRuta.entrada];
    for (const nombre of r.defRuta.nombres) nodo = (nodo?.get("fields") as any)?.items?.find((f: any) => f.get("name") === nombre);
    if (!nodo) continue;
    switch (r.clave) {
      case "required":
      case "readonly":
        nodo.set(r.clave, true);
        break;
      case "pattern": {
        const anterior = nodo.get("pattern");
        // si ya hay un formato, se combinan las dos condiciones
        const re = anterior ? `(?=${(typeof anterior === "string" ? anterior : anterior.get("regex")).replace(/^\^|\$$/g, "")}$)${r.valor.replace(/^\^/, "")}` : r.valor;
        const mensajeAnterior = anterior && typeof anterior !== "string" ? anterior.get("message") : undefined;
        nodo.set("pattern", doc.createNode({ regex: anterior ? `^${re}` : re, message: [mensajeAnterior, r.mensaje ?? "Formato no válido"].filter(Boolean).join(". ") }));
        break;
      }
      case "list.min":
      case "list.max": {
        const actual = nodo.get("list");
        if (!actual || actual === true) nodo.set("list", doc.createNode({}));
        nodo.setIn(["list", r.clave.slice(5)], r.valor);
        break;
      }
      default:
        nodo.setIn(["options", r.clave], r.valor);
    }
  }
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
}

function informe(nombre: string, reglas: Regla[], notas: NoSePuede[]): string {
  const l: string[] = [`# Reglas propuestas para el panel · ${nombre}`, ""];
  l.push(`- Reglas nuevas para \`.pages.yml\`: **${reglas.length}** (${reglas.filter((r) => r.origen === "esquema de la web").length} del esquema de la web, ${reglas.filter((r) => r.origen === "comprobador de la web").length} de su comprobador propio, ${reglas.filter((r) => r.origen === "prueba").length} de las pruebas)`);
  l.push(`- Cosas que el panel no puede impedir: **${notas.length}** (para el Guardián o para el código de la web)`, "");
  l.push("## Reglas", "", "| Campo | Regla | Por qué | De dónde sale |", "|---|---|---|---|");
  const texto = (r: Regla) =>
    r.clave === "merge" ? "conservar al guardar lo que el panel no muestra (`settings.content.merge`)" : r.clave === "required" ? "obligatorio" : r.clave === "readonly" ? "solo lectura" : r.clave === "pattern" ? `formato: ${r.mensaje} (\`${r.valor}\`)` : r.clave === "maxlength" ? `máximo ${r.valor} letras` : r.clave === "minlength" ? `mínimo ${r.valor} letras` : r.clave === "min" ? `número mínimo ${r.valor}` : r.clave === "max" ? `número máximo ${r.valor}` : r.clave === "maxsize" ? `foto de ${r.valor} como mucho` : r.clave === "list.min" ? `al menos ${r.valor} ${r.valor === 1 ? "elemento" : "elementos"}` : `como mucho ${r.valor} elementos`;
  for (const r of reglas) l.push(`| \`${r.campo}\` | ${texto(r).replace(/\|/g, "\\|")} | ${r.porque} | ${r.origen} |`);
  l.push("", "## Lo que el panel no puede impedir", "", "| Campo | Qué pasa | Arreglo |", "|---|---|---|");
  const vistas = new Set<string>();
  for (const n of notas) {
    const k = `${n.campo}|${n.que}`;
    if (vistas.has(k)) continue;
    vistas.add(k);
    l.push(`| \`${n.campo}\` | ${n.que} | ${n.arreglo} |`);
  }
  return l.join("\n") + "\n";
}

async function main() {
  const cfg = leerConfig(arg("web")!);
  const copia = resolve(arg("copia")!);
  const nombre = arg("nombre", basename(copia))!;
  const trabajadores = Number(arg("trabajadores", "4"));
  const resultados: Resultado[] = JSON.parse(readFileSync(resolve("resultados", nombre, "resultados.json"), "utf-8")).resultados;
  console.log(`Buscador de reglas · ${cfg.nombre} · ${nombre}`);

  const banco = new Banco(cfg, copia, resolve("resultados/tmp", `${nombre}-reglas`));
  await banco.preparar();
  const campos = banco.panel.campos;

  const esquema = reglasDelEsquema(banco.base, campos);
  // el comprobador se prueba en la base antes de abrir las copias de trabajo (y la deja como estaba)
  const comprobador = reglasDelComprobador(banco.base, cfg.construir, campos);
  await banco.abrirTrabajos(trabajadores);
  const yaHay = new Set([...esquema.reglas, ...comprobador.reglas].map((r) => `${r.campo}|${r.clave}`));
  console.log(`Del esquema de la web: ${esquema.reglas.length} reglas. Del comprobador propio: ${comprobador.reglas.length} reglas y ${comprobador.notas.length} notas (${comprobador.descartadas.length} descartadas porque no frenan). Buscando límites con pruebas…`);
  const pruebas = await reglasDeLasPruebas(banco, campos, resultados, yaHay);
  await banco.cerrar();

  const ocultos = reglasDeDatosOcultos(copia, cfg.panel);
  const sirven = sinLasQueYaSeIncumplen(pruebas.reglas, copia, cfg.panel);
  const reglas = [...ocultos.reglas, ...esquema.reglas, ...comprobador.reglas, ...sirven.reglas];
  const notas = [...ocultos.notas, ...esquema.notas, ...comprobador.notas, ...pruebas.notas, ...sirven.notas];
  const carpeta = resolve("resultados", nombre, "reglas");
  mkdirSync(carpeta, { recursive: true });
  writeFileSync(join(carpeta, "pages.propuesto.yml"), aplicarReglas(readFileSync(join(copia, cfg.panel), "utf-8"), reglas));
  writeFileSync(join(carpeta, "reglas.json"), JSON.stringify({ reglas, notas }, null, 2));
  writeFileSync(join(carpeta, "reglas.md"), informe(cfg.nombre, reglas, notas));
  console.log(`${reglas.length} reglas y ${notas.length} notas. En ${carpeta}`);
}

if (process.argv[1]?.endsWith("reglas.ts")) main().catch((e) => { console.error(e); process.exit(1); });
