// Traduce los resultados del Cliente Torpe y del buscador de reglas a frases normales, para la
// pantalla «Informe». Ejemplo: «string · vaciar → no-publica» en el campo «hero.titulo» se convierte en
// «Si el cliente deja vacío «Hero › Titulo», la web no se publica. Solución: hacerlo obligatorio».
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Resumen } from "../cliente-torpe/informe.js";
import { mayuscula } from "./vista.js";

/** Lo que hace el cliente, empezando por un verbo («deja vacío»). */
const QUE_HACE: Record<string, string> = {
  vaciar: "deja vacío",
  nulo: "borra del todo",
  numero: "escribe solo un número en",
  "solo-espacios": "escribe solo espacios en",
  "pegado-de-word": "pega desde Word o WhatsApp una frase con espacios que no dejan partir la línea en",
  "solo-invisible": "pega solo un carácter invisible (parece relleno pero sale vacío) en",
  "valor-raro": "deja un elemento vacío o que no es lo que toca en",
  larguisimo: "escribe un texto larguísimo en",
  "palabra-sin-espacios": "pega un enlace o una palabra muy larga sin espacios en",
  "codigo-html": "pega un texto con código (signos < y >) en",
  "correo-largo": "pega un correo electrónico largo en",
  "quitar-lista": "borra todos los elementos de",
  "lista-vacia": "deja sin elementos",
  "entrada-vacia": "añade un elemento sin rellenar en",
  "una-sola": "deja un único elemento en",
  sesenta: "pone 60 elementos en",
  "foto-borrada": "borra de la biblioteca la foto que usa",
  "opcion-rara": "deja una opción que no está en la lista en",
  texto: "escribe letras donde va un número, en",
  negativo: "pone un número negativo en",
  enorme: "pone un número enorme en",
  decimal: "pone decimales en",
  "fecha-imposible": "pone una fecha que no existe en",
  "fecha-lejana": "pone una fecha muy lejana en",
  "fecha-texto": "escribe la fecha con palabras en",
  "referencia-rota": "borra la entrada a la que apunta",
  "sube-no-es-imagen": "sube un archivo que no es una foto en",
  "sube-cortada": "sube una foto que se cortó al subirla en",
  "sube-pesada": "sube una foto de 27 MB en",
  "sube-gigante": "sube una foto de 14.000 × 14.000 píxeles en",
  "sube-transparente": "sube un PNG con fondo transparente en",
  "sube-alargada": "sube una foto muy estrecha y alta en",
  "sube-vertical": "sube una foto vertical del móvil en",
};

/** Los que no se entienden al quitar el nombre del campo. */
const SIN_CAMPO: Record<string, string> = {
  vaciar: "deja un campo vacío",
  nulo: "borra un campo del todo",
  "quitar-lista": "borra todos los elementos de una lista",
  "lista-vacia": "deja una lista sin elementos",
  "foto-borrada": "borra de la biblioteca una foto que se usa",
  "opcion-rara": "deja una opción que ya no está en la lista",
  "referencia-rota": "borra una entrada que se usa en otro sitio",
};

/** Qué le pasa a la web. */
const QUE_PASA: Record<string, string> = {
  "no-publica": "la web no se publica y el cliente no se entera",
  frenado: "la web rechaza el cambio y no se publica",
  despliegue: "hay un archivo demasiado grande y el servidor no lo acepta",
  "ejecuta-codigo": "la página ejecuta ese texto como si fuera código (un fallo de seguridad)",
  "recurso-roto": "una página enlaza una foto o un archivo que no existe",
  "se-sale": "algo se sale de la pantalla",
  "foto-recortada": "una foto sale tan recortada que se pierde buena parte",
  "texto-tecnico": "en la página aparece «undefined» o «None»",
  "error-js": "la página da un error interno y algo puede dejar de funcionar",
  "no-carga": "una página no llega a abrirse",
};

/** Qué se propone, según lo que hizo el cliente. */
const SOLUCION: Record<string, string> = {
  vaciar: "hacerlo obligatorio en el panel",
  nulo: "hacerlo obligatorio en el panel",
  numero: "que la web lo lea siempre como texto",
  "solo-espacios": "no aceptar solo espacios (formato en el panel)",
  "pegado-de-word": "que el CSS deje partir la línea (overflow-wrap: anywhere); el Guardián avisa de estos espacios",
  "solo-invisible": "lo vigila el Guardián: avisa de los campos que solo tienen invisibles",
  "valor-raro": "un formato en el panel para los elementos de la lista",
  larguisimo: "poner un máximo de letras en el panel",
  "palabra-sin-espacios": "que la web corte las palabras largas, o un máximo de letras",
  "codigo-html": "que la web enseñe esos signos como texto; mientras, no aceptar < y > en el panel",
  "correo-largo": "que la web corte las palabras largas («overflow-wrap: anywhere»), o un máximo de letras",
  "quitar-lista": "pedir al menos 1 elemento en el panel",
  "lista-vacia": "pedir al menos 1 elemento en el panel",
  "entrada-vacia": "hacer obligatorios los campos de cada elemento",
  "una-sola": "pedir al menos 2 elementos en el panel",
  sesenta: "poner un máximo de elementos en el panel",
  "foto-borrada": "lo vigila el Guardián: el panel no puede impedir borrar una foto en uso",
  "opcion-rara": "dejar solo las opciones de la lista",
  texto: "que el campo sea de tipo número",
  negativo: "poner un mínimo en el panel",
  enorme: "poner un máximo en el panel",
  decimal: "lo vigila el Guardián: el panel no puede exigir números enteros",
  "referencia-rota": "lo vigila el Guardián: avisa si se borra algo que se usa en otro sitio",
};

const GRAVES = new Set(["no-publica", "frenado", "despliegue", "ejecuta-codigo", "recurso-roto", "no-carga"]);

/** «cacaoteros-del-bosque.contacto.canales[0].nombre» → «Contacto › Canales › Nombre» (sin la entrada). */
export function campoLegible(campo: string): string {
  const partes = campo.replace(/\[\d+\]/g, "").split(".").filter(Boolean);
  // el primer trozo suele ser el archivo o la entrada de la colección: se quita si hay más
  const utiles = partes.length > 1 ? partes.slice(1) : partes;
  return utiles.map((p) => p.replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase())).join(" › ");
}

export interface Fallo {
  cambio: string;
  rotura: string;
  que: string; // «Pega un correo electrónico largo»
  pasa: string; // «Algo se sale de la pantalla»
  frase: string; // «Si el cliente deja vacío «Título», la web no se publica.»
  solucion: string;
  grave: boolean;
  realista: boolean; // el panel de hoy deja hacerlo
  campos: string[];
  tecnico: string; // «string · vaciar → no-publica»
  detalle: string;
}

/** `nombre`: cómo se llama un campo. La app lo pide al panel (reglas-por-tipo.ts); sin él, se saca de los datos. */
export function explicarCausa(c: Resumen["causas"][number], nombre: (campo: string) => string = campoLegible): Fallo {
  const hace =
    QUE_HACE[c.cambio] ??
    (c.cambio.startsWith("aprendido-") ? "pone un valor que ya frenó el Guardián en otra web, en" : c.cambio.startsWith("azar-") ? "pone un valor al azar en" : `hace «${c.cambio}» en`);
  const pasa = QUE_PASA[c.rotura] ?? c.rotura;
  // en los informes antiguos (Markdown) solo se sabe el nombre del primer campo: el resto son «?»
  const sinNombre = c.campos.filter((x) => x === "?").length;
  const nombres = [...new Set(c.campos.filter((x) => x !== "?").map(nombre))];
  const lista = nombres.length <= 3 ? nombres.map((n) => `«${n}»`).join(", ").replace(/, ([^,]*)$/, " o $1") : `${nombres.slice(0, 2).map((n) => `«${n}»`).join(", ")} u otros ${nombres.length - 2} campos`;
  const donde = sinNombre ? `${lista} (y ${sinNombre} ${sinNombre === 1 ? "campo parecido" : "campos parecidos"})` : lista;
  return {
    cambio: c.cambio,
    rotura: c.rotura,
    que: mayuscula(SIN_CAMPO[c.cambio] ?? hace.replace(/,? (en|de)$/, "")),
    pasa: mayuscula(pasa),
    frase: `Si el cliente ${hace} ${donde}, ${pasa}.`,
    solucion: SOLUCION[c.cambio] ?? (c.cambio.startsWith("aprendido-") ? "lo mismo que en la web donde se frenó: una regla en el panel o que lo vigile el Guardián" : c.cambio.startsWith("sube-") ? "lo vigila el Guardián: comprueba cada foto antes de publicar" : "revisarlo a mano"),
    grave: GRAVES.has(c.rotura),
    realista: c.realista,
    campos: c.campos,
    tecnico: `${c.tipoCampo} · ${c.cambio} → ${c.rotura}`,
    detalle: c.detalle,
  };
}

/** El mismo despiste con el mismo resultado se cuenta una vez, aunque pase en campos de varios tipos. */
export function juntarFallos(fallos: Fallo[]): Fallo[] {
  const juntos = new Map<string, Fallo>();
  for (const f of fallos) {
    const k = `${f.cambio}|${f.rotura}|${f.realista}`;
    const g = juntos.get(k);
    juntos.set(k, g ? { ...g, campos: [...g.campos, ...f.campos], tecnico: `${g.tecnico} · ${f.tecnico}`, detalle: g.detalle || f.detalle } : f);
  }
  return [...juntos.values()];
}

/** Lee resumen.json; si no existe (informes antiguos), lo saca de las tablas de informe.md. */
export function leerResumen(carpeta: string): Resumen | undefined {
  const json = join(carpeta, "resumen.json");
  if (existsSync(json)) return JSON.parse(readFileSync(json, "utf-8"));
  const md = join(carpeta, "informe.md");
  if (!existsSync(md)) return undefined;
  return resumenDeMarkdown(readFileSync(md, "utf-8"));
}

export function resumenDeMarkdown(md: string): Resumen {
  const num = (re: RegExp) => Number(md.match(re)?.[1] ?? 0);
  const titulo = md.match(/^# Cliente Torpe · (.+?) · (.+)$/m);
  const r: Resumen = {
    version: 1,
    web: titulo?.[1] ?? "",
    copia: titulo?.[2] ?? "",
    fecha: (md.match(/- Fecha: ([\d-]+ [\d:]+)/)?.[1] ?? "").replace(" ", "T") + ":00Z",
    campos: num(/Campos del panel probados: (\d+)/),
    probados: num(/Cambios raros probados: (\d+)/),
    realistas: num(/Cambios raros probados: \d+ \((\d+) realistas/),
    rompen: num(/Cambios que rompen algo: \*\*(\d+)\*\*/),
    rompenRealistas: num(/Cambios que rompen algo: \*\*\d+\*\* \((\d+) realistas/),
    minutos: Number(md.match(/- Tiempo: ([\d.]+) min/)?.[1] ?? 0),
    causas: [],
  };
  const seccion = (nombre: string) => md.split(new RegExp(`^## ${nombre}\\s*$`, "m"))[1]?.split(/^## /m)[0] ?? "";
  const vistas = new Set<string>();
  // tabla de realistas: | tipo · cambio → rotura | campos | `ejemplo` | firma |
  for (const l of seccion("Fallos por causa, solo realistas").split("\n")) {
    const m = l.match(/^\| (\S+) · (\S+) → (\S+) \| (\d+) \| `([^`]*)` \| (.*) \|$/);
    if (!m) continue;
    vistas.add(`${m[1]}|${m[2]}|${m[3]}`);
    r.causas.push({ tipoCampo: m[1], cambio: m[2], rotura: m[3], realista: true, campos: camposDe(m[5], Number(m[4])), ejemplo: m[5], detalle: m[6] });
  }
  for (const l of seccion("Fallos por causa \\(todos\\)").split("\n")) {
    const m = l.match(/^\| (\S+) · (\S+) → (\S+) \| (\d+) \|$/);
    if (!m || vistas.has(`${m[1]}|${m[2]}|${m[3]}`)) continue;
    r.causas.push({ tipoCampo: m[1], cambio: m[2], rotura: m[3], realista: false, campos: Array(Number(m[4])).fill("?"), ejemplo: "", detalle: "" });
  }
  return r;
}

/** En el Markdown solo está el ejemplo («campo · cambio»): el resto de campos se cuentan, no se nombran. */
function camposDe(ejemplo: string, n: number): string[] {
  const campo = ejemplo.split(" · ")[0];
  return [campo, ...Array(Math.max(0, n - 1)).fill("?")];
}

/** Una regla de reglas.json (la escribe el buscador de reglas). */
export type Regla = import("../cliente-torpe/reglas.js").Regla;

export interface Reglas {
  reglas: Regla[];
  notas: { campo: string; que: string; arreglo: string }[];
}

export function leerReglas(carpeta: string): Reglas | undefined {
  const f = join(carpeta, "reglas", "reglas.json");
  if (!existsSync(f)) return undefined;
  const r: Reglas = JSON.parse(readFileSync(f, "utf-8"));
  // la misma nota para dos entradas de una colección se enseña una vez
  const vistas = new Set<string>();
  r.notas = r.notas.filter((n) => {
    const k = `${campoLegible(n.campo)}|${n.que}`;
    return !vistas.has(k) && !!vistas.add(k);
  });
  return r;
}

/** El porqué de una regla sin el nombre interno del fallo: «…, texto-tecnico: «undefined» en index.html» → «…, en la página aparece…». */
export const razonClara = (porque: string): string => porque.replace(/(^|, )([a-z-]+): .*$/, (todo, coma, tipo) => (QUE_PASA[tipo] ? coma + QUE_PASA[tipo] : todo));

/** «required: true» → «Obligatorio»; «max: 90» → «Como mucho 90»… */
export function reglaLegible(r: Pick<Regla, "clave" | "valor"> & Partial<Regla>): string {
  switch (r.clave) {
    case "required":
      return "Obligatorio";
    case "min":
      return `Como mínimo ${r.valor}`;
    case "max":
      return `Como mucho ${r.valor}`;
    case "minlength":
      return `Al menos ${r.valor} letras`;
    case "maxlength":
      return `Como mucho ${r.valor} letras`;
    case "list.min":
      return `Al menos ${r.valor} ${r.valor === 1 ? "elemento" : "elementos"}`;
    case "list.max":
      return `Como mucho ${r.valor} elementos`;
    case "maxsize":
      return `Archivos de como mucho ${r.valor}`;
    case "pattern":
      // el mensaje que verá el cliente en el panel («No uses los signos < ni >»), si lo hay
      return r.mensaje ? r.mensaje.replace(/\.$/, "") : "Con un formato fijo";
    case "merge":
      return "Conservar al guardar los datos que el panel no muestra";
    default:
      return `${r.clave}: ${JSON.stringify(r.valor)}`;
  }
}
