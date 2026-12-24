// Traduce lo que encuentra el detector a avisos para el cliente, y escribe el mensaje final.
import { type Problema, unaVezPorPantalla } from "../cliente-torpe/detector.js";
import { Aviso } from "./comprobaciones.js";
import { ArchivoDeDatos, Cambio, cambioCorto } from "./cambios.js";
import { explicarError } from "./errores.js";
import { pasosEnElPanel } from "./foto-panel.js";

/** Tipos de problema que impiden publicar: la web no sale, o sale con algo peligroso o roto. */
export const GRAVES = new Set(["no-publica", "frenado", "despliegue", "ejecuta-codigo", "recurso-roto", "no-carga"]);

// Mensajes de los esquemas de Astro (Zod), a palabras normales. Astro 5 usa Zod 3 y Astro 7, Zod 4,
// que lo escribe de otra forma («Too big: expected string to have <=160 characters»): están las dos.
const ZOD: [RegExp, string][] = [
  // Zod 4 (Astro 7)
  [/expected \w+, received (undefined|null)/i, "es obligatorio y está vacío"],
  [/Too big: expected string to have <=?(\d+)/i, "es demasiado largo (máximo $1 letras)"],
  [/Too small: expected string to have >=1 characters/i, "está vacío o solo tiene espacios, y no puede quedarse así"],
  [/Too small: expected string to have >=?(\d+)/i, "es demasiado corto (mínimo $1 letras)"],
  [/Too big: expected array to have <=?(\d+)/i, "admite como mucho $1 elementos"],
  [/Too small: expected array to have >=?(\d+)/i, "necesita al menos $1 elementos"],
  [/Too big: expected number to be <=?(-?[\d.]+)/i, "tiene que ser $1 o menos"],
  [/Too small: expected number to be >=?(-?[\d.]+)/i, "tiene que ser $1 o más"],
  [/Invalid option/i, "no es una de las opciones permitidas"],
  // Zod 3 (Astro 5) y los de tipo, que Astro escribe a su manera en las dos
  [/Expected type `?"?int"?`?.*/i, "tiene que ser un número entero, sin decimales"],
  [/Expected type `?"?number"?`?.*/i, "tiene que ser un número"],
  [/Expected type .*received `?"?(undefined|null)"?`?/i, "es obligatorio y está vacío"],
  [/Expected type `?"?string"?`?.*/i, "tiene que ser un texto"],
  [/^Required$/i, "es obligatorio y está vacío"],
  [/Expected integer, received float/i, "tiene que ser un número entero, sin decimales"],
  [/Expected number, received (string|nan)/i, "tiene que ser un número"],
  [/Expected string, received (number|null|undefined)/i, "tiene que ser un texto y está vacío o es un número"],
  [/Expected (array|object), received/i, "está vacío o tiene un formato que la web no entiende"],
  [/Invalid email/i, "no es un correo electrónico válido"],
  [/Invalid url/i, "no es una dirección web válida (tiene que empezar por https://)"],
  [/String must contain at least (\d+) character/i, "es demasiado corto (mínimo $1 letras)"],
  [/String must contain at most (\d+) character/i, "es demasiado largo (máximo $1 letras)"],
  [/Array must contain at least (\d+) element/i, "necesita al menos $1 elementos"],
  [/Array must contain at most (\d+) element/i, "admite como mucho $1 elementos"],
  [/Number must be greater than or equal to (-?\d+)/i, "tiene que ser $1 o más"],
  [/Number must be less than or equal to (-?\d+)/i, "tiene que ser $1 o menos"],
  [/Invalid enum value/i, "no es una de las opciones permitidas"],
  [/Invalid date/i, "no es una fecha válida"],
];

/** El mensaje entero cambia por el de la tabla («$1» es el número que traía, como el máximo de letras). */
function traducirZod(m: string): string {
  for (const [re, t] of ZOD) {
    const x = m.match(re);
    if (x) return t.replace(/\$(\d)/g, (_, i) => x[Number(i)] ?? "");
  }
  return m;
}

/** Las líneas «**campo**: mensaje» que escribe Astro cuando los datos no cuadran con el esquema. */
function camposDeAstro(log: string): { campo: string; mensaje: string }[] {
  log = log.replace(/\x1b\[[0-9;]*m/g, ""); // en GitHub Actions, Astro pinta colores
  const salida: { campo: string; mensaje: string }[] = [];
  // Astro 5 escribe «  order**: **order: Expected type …» (antes, «**order**: Expected …»)
  const bloque = log.match(/does not match collection schema\.?\s*\n([\s\S]*?)\n\s*(Hint:|Error reference:|Location:)/)?.[1] ?? "";
  // «Did not match union»: la entrada tiene que tener una de varias formas, y se dice qué dato falta
  // para la más parecida en vez de copiar los tipos técnicos (caso real del estudio, ampliación 1).
  if (/Did not match union/.test(bloque)) {
    const esperado = bloque.match(/Expected type `([^`]+)`/)?.[1] ?? "";
    const recibido = new Set([...(bloque.match(/Received `([^`]+)`/)?.[1] ?? "").matchAll(/"(\w+)":/g)].map((x) => x[1]));
    const formas = esperado.split(/\}\s*\|\s*\{/).map((f) => [...f.matchAll(/(\w+)\??:/g)].map((x) => x[1]));
    const faltan = formas.map((f) => f.filter((k) => !recibido.has(k))).sort((a, b) => a.length - b.length)[0] ?? [];
    if (faltan.length) return [{ campo: "los datos de esta entrada", mensaje: `falta${faltan.length > 1 ? "n" : ""} ${faltan.map((k) => `«${k}»`).join(", ")}, que la web pide siempre` }];
  }
  for (const linea of bloque.split("\n")) {
    if (linea.trim().startsWith(">")) continue; // líneas de tipos técnicos («> Expected type …»)
    const l = linea.replace(/\*/g, "").trim();
    const m = l.match(/^([^:\s][^:]*):\s*(?:\1:\s*)?(.+)$/);
    if (m) salida.push({ campo: m[1].trim(), mensaje: traducirZod(m[2].trim()) });
  }
  return salida;
}

/** Qué campo cambiado encaja con «documents.2» o «order», para decírselo al cliente con su nombre. */
function campoCambiado(cambios: Cambio[], campoAstro: string): string | undefined {
  const partes = campoAstro.split(/[.\[\]]+/).filter(Boolean);
  const ultimo = partes.filter((p) => !/^\d+$/.test(p)).pop();
  return cambios.find((x) => x.ruta.filter((p) => typeof p === "string").pop() === ultimo)?.etiqueta;
}

/** La entrada que nombra Astro («notas → carpas data does not match…»), entre los archivos del panel. Así,
 * cuando falta un dato que el cliente nunca rellenó (no está entre lo cambiado), se le puede decir dónde
 * con los nombres del panel: «Notas «carpas» › Resumen» en vez de «summary» (8 de los 17 casos reales). */
function entradaDeAstro(log: string, archivos: ArchivoDeDatos[]): ArchivoDeDatos | undefined {
  const slug = log.match(/\S+ → (\S+) data does not match collection schema/)?.[1];
  if (!slug) return undefined;
  return archivos.find((a) => a.archivo.split("/").pop()!.replace(/\.\w+$/, "") === slug && a.etiqueta.endsWith(`«${slug}»`));
}

/** Nombre del panel de un campo de la entrada («summary» → «Resumen»), o el nombre tal cual si no está. */
const etiquetaDe = (entrada: ArchivoDeDatos | undefined, campo: string) => entrada?.campos.find((d) => d.name === campo)?.label ?? campo;

/** «/img/vertical-qH9erTsm-640w.jpeg» → «vertical», el nombre que subió el cliente (la web le añade la huella y el ancho). */
const nombreDeFoto = (ruta: string) => ruta.split("/").pop()!.replace(/\.[a-z0-9]+$/i, "").replace(/-[A-Za-z0-9_-]{6,12}-\d+w$/, "").replace(/-\d+w$/, "");

/**
 * ¿Es de una foto que este cambio no toca? Hay portadas que enseñan una foto distinta cada vez que se abren: la que sale
 * hoy recortada también salía ayer, solo que no en ese momento (webs nuevas, 23-12). Si se han subido fotos, cuentan todas.
 */
function deOtraFoto(p: Problema, cambios: Cambio[], fotosNuevas: string[]): boolean {
  const ruta = p.tipo === "foto-recortada" ? p.detalle.split(" · ")[0] : p.tipo === "se-sale" ? p.detalle.match(/«foto (.*)»$/)?.[1] : undefined;
  return !!ruta && !fotosNuevas.length && !JSON.stringify(cambios.map((c) => c.despues ?? "")).includes(nombreDeFoto(ruta));
}

export function avisosDelDetector(problemas: Problema[], log: string, cambios: Cambio[], archivos: ArchivoDeDatos[] = [], fotosNuevas: string[] = []): Aviso[] {
  const avisos: Aviso[] = [];
  const general = cambios.length === 1 ? cambios[0].etiqueta : "los cambios de esta vez";
  const suyos = cambios.flatMap((c) => [c.despues].flat()).filter((t) => typeof t === "string").map((t: string) => t.replace(/\s+/g, " ").trim().slice(0, 40));
  for (const p of unaVezPorPantalla(problemas.filter((p) => !deOtraFoto(p, cambios, fotosNuevas)), suyos)) {
    switch (p.tipo) {
      case "frenado": {
        const campos = camposDeAstro(log);
        const entrada = entradaDeAstro(log, archivos);
        for (const c of campos) {
          // «Did not match union»: los datos que faltan, con su nombre del panel, y la entrada como sitio
          const union = c.campo === "los datos de esta entrada";
          const que = union && entrada ? c.mensaje.replace(/«(\w+)»/g, (_, k) => `«${etiquetaDe(entrada, k)}»`) : c.mensaje;
          const donde = union ? entrada?.etiqueta ?? c.campo : campoCambiado(cambios, c.campo) ?? (entrada ? `${entrada.etiqueta} › ${etiquetaDe(entrada, c.campo.split(".")[0])}` : c.campo);
          avisos.push({ grave: true, donde, que, hacer: "corrígelo en el panel y guarda otra vez" });
        }
        if (!campos.length) avisos.push({ grave: true, donde: general, general: true, que: "la web ha comprobado los datos y no los acepta", hacer: "revisa lo que has cambiado; si no ves el problema, avisa a quien te lleva la web" });
        break;
      }
      case "no-publica": {
        // si el error es de los conocidos (estudio de cambios reales), se dice qué pasa en palabras normales
        const e = explicarError(log);
        avisos.push({ grave: true, donde: general, general: true, que: e?.que ?? "con este cambio la web no se puede generar", hacer: e?.hacer ?? "deshaz el último cambio o avisa a quien te lleva la web; la web sigue como estaba" });
        break;
      }
      case "despliegue":
        avisos.push({ grave: true, donde: general, general: true, que: `hay un archivo demasiado grande para el servidor (${p.detalle})`, hacer: "sube una versión más pequeña" });
        break;
      case "ejecuta-codigo":
        avisos.push({ grave: true, donde: general, general: true, que: "hay un texto que la página ejecuta como si fuera código (suele pasar al pegar algo con < y >)", hacer: "quita los signos < y > o escribe el texto a mano en vez de pegarlo" });
        break;
      case "recurso-roto":
        avisos.push({ grave: true, donde: general, general: true, que: `una página enlaza una foto o archivo que no existe (${p.detalle})`, hacer: "vuelve a elegir la foto o el archivo" });
        break;
      case "no-carga":
        avisos.push({ grave: true, donde: general, general: true, que: "una página no llega a abrirse", hacer: "avisa a quien te lleva la web" });
        break;
      case "se-sale": {
        const pantalla = /en movil/.test(p.firma) ? "el móvil" : "el ordenador";
        const trozo = p.detalle.match(/«(.*)»$/)?.[1];
        const que = `${trozo ? (trozo.startsWith("foto ") ? `la ${trozo}` : `el texto «${trozo}»`) : "algo"} se sale de la pantalla en`;
        // el mismo texto en móvil y en ordenador: un solo aviso
        const ya = avisos.find((a) => a.que.startsWith(que));
        if (ya) ya.que = `${que} el móvil y en el ordenador`;
        else avisos.push({ grave: false, donde: general, general: true, que: `${que} ${pantalla}`, hacer: "acorta las palabras muy largas (enlaces, palabras sin espacios) o pon espacios" });
        break;
      }
      case "foto-recortada": {
        const [ruta, cuanto] = p.detalle.split(" · ");
        const foto = nombreDeFoto(ruta);
        const pct = Number(cuanto.match(/\d+/)?.[0] ?? 0);
        const que = (n: number) => `la foto ${foto} sale muy recortada: no se ve el ${n} % de la foto`;
        // la misma foto en móvil, ordenador o en otros tamaños: un solo aviso, con el peor recorte
        const ya = avisos.find((a) => a.que.startsWith(`la foto ${foto} sale muy recortada`));
        if (ya) ya.que = que(Math.max(pct, Number(ya.que.match(/(\d+) %/)?.[1] ?? 0)));
        else avisos.push({ grave: false, donde: general, general: true, que: que(pct), hacer: "usa una foto con la misma forma que el hueco (normalmente apaisada) o recórtala antes de subirla" });
        break;
      }
      case "texto-tecnico":
        avisos.push({ grave: false, donde: general, general: true, que: `en la página aparece la palabra «${p.detalle}», que suele salir cuando un campo se queda vacío`, hacer: "rellena los campos que hayas dejado vacíos" });
        break;
      case "error-js":
        avisos.push({ grave: false, donde: general, general: true, que: "una página da un error interno (puede que algo no funcione, como un menú o una galería)", hacer: "comprueba la página; si algo no va, avisa a quien te lleva la web" });
        break;
    }
  }
  return avisos;
}

/** Quita avisos repetidos: mismo sitio y mismo problema, o un segundo aviso grave para el mismo campo
 * (el primero es el de las comprobaciones rápidas, que ya lo dice en palabras normales). */
function sinRepetir(avisos: Aviso[]): Aviso[] {
  const vistos = new Set<string>();
  // si ya se dice que la foto nueva tiene otra forma, el recorte medido en la página sobra (es lo mismo)
  const conForma = new Set(avisos.filter((a) => a.que.startsWith("la foto nueva es ")).map((a) => a.donde));
  avisos = avisos.filter((a) => !(conForma.has(a.donde) && /^la foto .* sale muy recortada/.test(a.que)));
  const conCampo = new Set(avisos.filter((a) => a.grave && !a.general).map((a) => a.donde));
  return avisos.filter((a) => {
    if (a.grave && a.general && conCampo.has(a.donde)) return false; // ya hay un aviso concreto para ese campo
    const k = a.grave && !a.general ? a.donde : `${a.donde}|${a.que}`;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

// «Qué hacer: Pon…»: los avisos guardan «hacer» en minúscula; en el correo va tras los dos puntos, en mayúscula
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function escribirMensaje(o: { nombreWeb: string; cambios: Cambio[]; entradasNuevas: string[]; entradasBorradas: string[]; renombradas?: { de: string; a: string }[]; fotosNuevas: string[]; fotosBorradas: string[]; avisos: Aviso[]; problemas: Problema[]; log: string }): { texto: string; bloquea: boolean; avisos: Aviso[] } {
  const avisos = sinRepetir(o.avisos);
  const graves = avisos.filter((a) => a.grave);
  const leves = avisos.filter((a) => !a.grave);
  // si una comprobación ya explica el fallo, los avisos genéricos («no se puede generar», «la web no
  // acepta los datos») sobran
  const conCampo = graves.filter((a) => !/^(con este cambio la web no se puede generar|la web ha comprobado los datos y no los acepta)/.test(a.que));
  const mostrarGraves = conCampo.length ? conCampo : graves;
  const bloquea = graves.length > 0;
  const l: string[] = [];
  if (bloquea) l.push(`# ⛔ Tu cambio en ${o.nombreWeb} no se ha publicado`, "", "La web sigue como estaba. Esto es lo que hay que arreglar:", "");
  else if (leves.length) l.push(`# ⚠️ Tu cambio en ${o.nombreWeb} se ha publicado, pero mira esto`, "");
  else l.push(`# ✅ Tu cambio en ${o.nombreWeb} está bien`, "", "Se puede publicar.", "");
  for (const a of mostrarGraves) {
    l.push(`- **${a.donde}:** ${a.que}. **Qué hacer:** ${mayuscula(a.hacer)}.`);
    // dónde está ese campo en el panel, con sus nombres (mejora 4): «En tu panel, abre Pintura → … → campo Año»
    if (!a.general && a.donde.includes(" › ")) l.push(`  📍 ${pasosEnElPanel(a.donde)}.`);
  }
  if (bloquea && leves.length) l.push("", "Además:", "");
  for (const a of leves) l.push(`- **${a.donde}:** ${a.que}. **Qué hacer:** ${mayuscula(a.hacer)}.`);
  l.push("", "## Lo que has cambiado", "");
  for (const c of o.cambios.slice(0, 30)) {
    const [a, d] = cambioCorto(c.antes, c.despues);
    l.push(`- ${c.etiqueta}: ${a} → ${d}`);
  }
  if (o.cambios.length > 30) l.push(`- … y ${o.cambios.length - 30} cambios más`);
  const renombradas = o.renombradas ?? [];
  const sinExtension = (f: string) => f.split("/").pop()!.replace(/\.\w+$/, "");
  for (const r of renombradas) l.push(`- Has cambiado el nombre: ${sinExtension(r.de)} → ${sinExtension(r.a)}`);
  for (const e of o.entradasNuevas.filter((x) => !renombradas.some((r) => r.a === x))) l.push(`- Nuevo: ${e}`);
  for (const e of o.entradasBorradas.filter((x) => !renombradas.some((r) => r.de === x))) l.push(`- Borrado: ${e}`);
  for (const f of o.fotosNuevas) l.push(`- Foto o archivo subido: ${f.split("/").pop()}`);
  for (const f of o.fotosBorradas) l.push(`- Foto o archivo borrado: ${f.split("/").pop()}`);
  if (o.problemas.length) {
    l.push("", "<details><summary>Detalles técnicos (para quien te lleva la web)</summary>", "");
    for (const p of o.problemas) l.push(`- ${p.firma} · ${p.detalle}`);
    if (graves.length && o.log) l.push("", "```", o.log.replace(/\x1b\[[0-9;]*m/g, "").trim().split("\n").slice(-25).join("\n"), "```");
    l.push("", "</details>");
  }
  return { texto: l.join("\n") + "\n", bloquea, avisos: [...mostrarGraves, ...leves] };
}
