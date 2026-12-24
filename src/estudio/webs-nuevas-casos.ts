// Webs nuevas: los cambios que se prueban en cada una. Si un cambio es malo o normal se decide AQUÍ, antes de
// probar nada, por lo que hace el cliente y no por lo que diga el Guardián.
//   familia «conocida» · los 19 de la comparativa del 22-12: el Guardián ya se mejoró mirándolos
//   familia «nueva»    · los que no se habían probado nunca
//   familia «final»    · los mismos despistes con otras palabras, y normales con trampa. Escritos ANTES de mejorar el
//                        Guardián y sin probarlos: si solo reconociera las frases de la familia «nueva», aquí se vería
//   familia «otra»     · despistes y normales distintos de todo lo anterior. Escritos el 23-12, con el Guardián ya
//                        corregido y ANTES de probarlos en ninguna web
//   familia «cerrada»  · igual, pero escritos antes de corregir lo que falló con la familia «otra». No se prueban
//                        hasta la medida final, en las webs reservadas
//   familia «sellada»  · igual, para la tercera tanda de webs (24-12). Escritos con el Guardián ya cerrado (tfm e480769), sin
//                        mirar si los ve, y subidos antes de medir
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { BORRAR, cambiarDatos } from "../cliente-torpe/mutaciones.js";
import { escribirDatos, formatoDe, leerDatos } from "../cliente-torpe/datos.js";
import type { Campos, Coleccion, Elegido } from "./webs-nuevas-campos.js";

export interface Contexto {
  carpeta: string; // la copia que se cambia
  campos: Campos;
  idioma: "es" | "en";
  fotos: string; // fotos raras, más buena.jpg y minuscula.jpg
}
type Clave = keyof Campos;
export interface Caso {
  id: string;
  que: string;
  malo: boolean;
  familia: "conocida" | "nueva" | "final" | "otra" | "cerrada" | "sellada";
  campo: Clave;
  /** Si no se cumple, en esa web el caso no tiene sentido y no se hace. */
  vale?: (c: Campos) => boolean;
  /** Valor nuevo del campo; con esto se sabe también si las reglas del panel lo dejarían guardar. */
  valor?: (actual: any, x: Contexto) => any;
  /** Lo que no es cambiar un campo: subir una foto o tocar una colección. */
  hacer?: (x: Contexto) => void;
  /** Foto que se sube (para saber si cabe en el tamaño que admita el panel). */
  sube?: string;
}

const t = (x: Contexto, es: string, en: string) => (x.idioma === "es" ? es : en);
const palabras = (v: any) => String(v).trim().split(/\s+/);
const frases = (v: string) => v.match(/[^.!?]+[.!?]+\s*/g) ?? [v];
const conFormato = (c: Campos, k: Clave) => ["rich-text", "markdown"].includes((c[k] as Elegido | undefined)?.campo.def.type ?? "");
const esFecha = (v: any) => (v instanceof Date ? v.toISOString() : String(v));
const RELLENO = {
  es: "Este año hay cosas nuevas y también las de siempre. Ven a verlas con calma, sin prisa y con quien quieras. ",
  en: "This year there is something new, and also the usual. Come and see it slowly, with whoever you want. ",
};
// El texto de la entrada nueva. Al principio era la frase de arriba repetida cuatro veces; se cambió al ver que el
// Guardián nuevo avisaba, con razón, de que estaba repetida.
const ENTRADA = {
  es: "El sábado montamos un taller para hacer adornos con piñas, cuerda y papel. No hace falta saber nada: traed ropa que se pueda manchar y ganas. Empezamos a las once y a la una lo dejamos todo recogido. Quien quiera se queda después a merendar chocolate con bizcocho en el patio, si no llueve.",
  en: "On Saturday we are running a workshop to make ornaments with pine cones, string and paper. You don't need any experience: just bring old clothes and a good mood. We start at eleven and everything is tidied up by one. Anyone who likes can stay for hot chocolate and cake in the yard, unless it rains.",
};

export function ponerValor(x: Contexto, e: Elegido, nuevo: (v: any) => any) {
  cambiarDatos(x.carpeta, e.campo.archivo, e.campo.formato, e.campo.ruta, nuevo);
}

function subir(x: Contexto, origen: string, nombre: string) {
  const e = x.campos.foto!;
  const destino = join(x.carpeta, e.campo.medio.input, nombre);
  mkdirSync(dirname(destino), { recursive: true });
  copyFileSync(origen, destino);
  // la ruta se escribe como la que ya había («/img/x.jpg», «../../img/x.jpg» o solo «x.jpg»)
  ponerValor(x, e, (v) => String(v).replace(/[^/]*$/, "").length ? `${e.campo.medio.output}/${nombre}` : nombre);
}

const entrada = (x: Contexto, c: Coleccion, i: number) => ({ ruta: join(x.carpeta, c.entradas.at(i)!), formato: formatoDe(c.entradas.at(i)!) });
/** «Añadir entrada»: una copia de la última con otros datos (así lleva todo lo que la web pide). */
function nuevaEntrada(x: Contexto, cambiar: (d: any, c: Coleccion) => any) {
  const c = x.campos.coleccion!;
  const { ruta, formato } = entrada(x, c, -1);
  escribirDatos(join(x.carpeta, c.carpeta, `2026-12-20-nueva-del-cliente${extname(ruta)}`), formato, cambiar(leerDatos(ruta, formato), c));
}

const conocida = (malo: boolean, c: Omit<Caso, "malo" | "familia">): Caso => ({ ...c, malo, familia: "conocida" });
const nueva = (malo: boolean, c: Omit<Caso, "malo" | "familia">): Caso => ({ ...c, malo, familia: "nueva" });
const final = (malo: boolean, c: Omit<Caso, "malo" | "familia">): Caso => ({ ...c, malo, familia: "final" });
const otra = (malo: boolean, c: Omit<Caso, "malo" | "familia">): Caso => ({ ...c, malo, familia: "otra" });
const cerrada = (malo: boolean, c: Omit<Caso, "malo" | "familia">): Caso => ({ ...c, malo, familia: "cerrada" });
const sellada = (malo: boolean, c: Omit<Caso, "malo" | "familia">): Caso => ({ ...c, malo, familia: "sellada" });
const anadir = (es: string, en: string, separa = " ") => (v: any, x: Contexto) => `${String(v).trimEnd()}${separa}${t(x, es, en)}`;
/** Un elemento de lista con los textos en blanco, como lo deja el botón «Añadir» del panel. */
const enBlanco = (e: any) => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, typeof v === "string" ? "" : Array.isArray(v) ? [] : v]));

export const CASOS: Caso[] = [
  // ---------- los 19 de la comparativa ----------
  conocida(true, { id: "foto-que-no-esta", que: "elige una foto que ya no está en la web", campo: "foto", valor: (v) => String(v).replace(/[^/]*$/, "foto-borrada.jpg") }),
  conocida(true, { id: "archivo-que-no-es-foto", que: "sube como foto un archivo que no lo es", campo: "foto", hacer: (x) => subir(x, join(x.fotos, "no-es-imagen.jpg"), "nueva-cartel.jpg") }),
  conocida(true, { id: "foto-de-iphone", que: "sube una foto de iPhone (HEIC) que los navegadores no abren", campo: "foto", hacer: (x) => subir(x, "src/guardian/fotos-de-prueba/iphone.heic", "nueva-IMG_0001.heic"), sube: "x.heic" }),
  conocida(true, { id: "foto-de-27-megas", que: "sube la foto original de la cámara, de 27 MB", campo: "foto", hacer: (x) => subir(x, join(x.fotos, "pesada.png"), "nueva-original.png"), sube: "pesada.png" }),
  conocida(true, { id: "codigo-pegado", que: "pega un trozo de código dentro de un texto", campo: "parrafo", valor: (v) => `${v} <img src=x onerror="document.body.dataset.ataque=1">` }),
  conocida(true, { id: "pegado-de-word", que: "pega de Word un texto con código escondido", campo: "parrafo", valor: (v) => `${v} <!--[if gte mso 9]> Normal 0 21` }),
  conocida(true, { id: "titulo-larguisimo", que: "pega en el título un correo larguísimo, que no cabe en el móvil", campo: "titulo", valor: () => "informacion.asociacion.productores@federaciondeasociacionesdeproductores.org" }),
  conocida(true, { id: "titulo-en-blanco", que: "deja el título en blanco (solo un carácter que no se ve)", campo: "titulo", valor: () => "\u200B\u200B" }),
  conocida(true, { id: "texto-borrado", que: "sustituye sin querer todo un párrafo por una letra", campo: "parrafo", valor: () => "a" }),
  conocida(true, { id: "enlace-mal-escrito", que: "escribe mal el correo o el enlace", campo: "enlace", valor: (v) => (String(v).includes("@") ? String(v).replace("@", " ") : String(v).replace(/^https?:\/\//, "htps:/")) }),
  conocida(true, { id: "dato-mal-escrito", que: "se equivoca en el precio (sin la coma) o en el teléfono (le falta una cifra)", campo: "dato", valor: (v) => (/^\d+[.,]\d{1,2}\D*$/.test(String(v)) ? String(v).replace(/[.,]/, "") : typeof v === "number" ? v * 100 : String(v).replace(/\d(\D*)$/, "$1")) }),
  conocida(false, { id: "titulo-nuevo", que: "cambia el título por otro parecido", campo: "titulo", valor: (v, x) => `${palabras(v).slice(0, 4).join(" ")} ${t(x, "de siempre", "as always")}` }),
  conocida(false, { id: "parrafo-nuevo", que: "escribe otro párrafo del mismo largo", campo: "parrafo", valor: (v, x) => RELLENO[x.idioma].repeat(200).slice(0, Math.max(60, String(v).length)).replace(/\s+\S*$/, ".") }),
  conocida(false, { id: "frase-de-mas", que: "añade una frase al final de un párrafo", campo: "parrafo", valor: (v, x) => `${String(v).trimEnd()} ${t(x, "Este año también abrimos los domingos por la mañana.", "This year we also open on Sunday mornings.")}` }),
  conocida(false, { id: "texto-corto-nuevo", que: "cambia un texto corto", campo: "corto", valor: (_v, x) => t(x, "Hecho a mano y con tiempo", "Made by hand and with care") }),
  conocida(false, { id: "dato-nuevo", que: "cambia el precio o el teléfono por otro bueno", campo: "dato", valor: (v) => (typeof v === "number" ? v + 1 : String(v).replace(/[1-8](\D*)$/, (_m, r) => `9${r}`).replace(/0(\D*)$/, (_m, r) => `5${r}`)) }),
  conocida(false, { id: "enlace-nuevo", que: "cambia el correo o el enlace por otro bueno", campo: "enlace", valor: (v) => (String(v).includes("@") ? `reservas@${String(v).trim().split("@")[1]}` : `${String(v).trim().split("/").slice(0, 3).join("/")}/novedades`) }),
  conocida(false, { id: "foto-nueva", que: "sube una foto buena, de la misma forma", campo: "foto", hacer: (x) => subir(x, join(x.fotos, "buena.jpg"), "nueva-foto.jpg"), sube: "buena.jpg" }),
  conocida(false, { id: "otro-orden", que: "cambia de orden los dos primeros elementos de una lista", campo: "lista", valor: (l) => [l[1], l[0], ...l.slice(2)] }),

  // ---------- malos que no se habían probado nunca ----------
  nueva(true, { id: "texto-de-relleno", que: "deja publicado un texto de relleno («Lorem ipsum»)", campo: "parrafo", valor: () => "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation." }),
  nueva(true, { id: "nota-sin-quitar", que: "deja una nota para sí mismo dentro del texto", campo: "parrafo", valor: (v, x) => `${String(v).trimEnd()} ${t(x, "XXXX PONER AQUÍ EL HORARIO XXXX", "XXXX ADD OPENING HOURS HERE XXXX")}` }),
  nueva(true, { id: "respuesta-de-ia", que: "pega la respuesta de una IA con su saludo", campo: "parrafo", valor: (v, x) => `${t(x, "¡Claro! Aquí tienes una versión mejorada del texto:", "Sure! Here is an improved version of your text:")}\n\n${v}` }),
  nueva(true, { id: "asteriscos-a-la-vista", que: "usa asteriscos para poner negrita donde no se puede", campo: "titulo", valor: (v) => `**${String(v).trim()}**` }),
  nueva(true, { id: "letras-rotas", que: "pega un texto con las tildes o las comillas estropeadas", campo: "parrafo", valor: (v, x) => `${String(v).trimEnd()} ${t(x, "MÃ¡s informaciÃ³n en nuestra pÃ¡gina, tambiÃ©n maÃ±ana.", "Itâ€™s open today, and weâ€™re happy to help â€“ just ask.")}` }),
  nueva(true, { id: "pegado-dos-veces", que: "pega el título dos veces", campo: "titulo", valor: (v) => `${String(v).trim()}${String(v).trim()}` }),
  nueva(true, { id: "texto-cortado", que: "borra sin querer el final: el texto se corta en mitad de una palabra", campo: "parrafo", valor: (v) => { const s = String(v).trimEnd(); let i = Math.floor(s.length * 0.65); while (i < s.length - 1 && !(/\p{L}/u.test(s[i - 1]) && /\p{L}/u.test(s[i]))) i++; return s.slice(0, i); } }),
  nueva(true, { id: "enlace-a-su-ordenador", que: "pone como enlace un archivo de su ordenador", campo: "enlace", vale: (c) => !String(c.enlace?.valor).includes("@"), valor: () => "C:\\Users\\Ana\\Documentos\\carta.pdf" }),
  nueva(true, { id: "enlace-de-dentro-roto", que: "enlaza en un texto una página de la web que no existe", campo: "parrafo", vale: (c) => conFormato(c, "parrafo"), valor: (v, x) => `${String(v).trimEnd()}\n\n[${t(x, "Mira la carta", "See the menu")}](/pagina-que-no-existe/)\n` }),
  nueva(true, { id: "direccion-larga-en-el-texto", que: "pega en un texto una dirección larguísima, que no cabe en el móvil", campo: "parrafo", valor: (v) => `${String(v).trimEnd()} https://www.ejemplo.es/reservas?${"origen_whatsapp_".repeat(7)}fin` }),
  nueva(true, { id: "ano-mal-puesto", que: "se equivoca de año en una fecha (2062 en vez de 2026)", campo: "fecha", valor: (v) => esFecha(v).replace(/^\d{4}/, "2062") }),
  nueva(true, { id: "lista-vaciada", que: "borra sin querer todos los elementos de una lista", campo: "lista", valor: () => BORRAR }),
  nueva(true, { id: "foto-minuscula", que: "sube una miniatura de 60 píxeles, que se ve borrosa", campo: "foto", hacer: (x) => subir(x, join(x.fotos, "minuscula.jpg"), "nueva-miniatura.jpg"), sube: "minuscula.jpg" }),
  nueva(true, { id: "entrada-repetida", que: "publica dos veces la misma entrada", campo: "coleccion", hacer: (x) => nuevaEntrada(x, (d) => d) }),
  nueva(true, { id: "entrada-a-medias", que: "publica una entrada nueva con el texto en blanco", campo: "coleccion", vale: (c) => !!c.coleccion?.texto, hacer: (x) => nuevaEntrada(x, (d, c) => { const { [c.texto!]: _fuera, ...resto } = d; return { ...resto, [c.titulo]: t(x, "Taller de Navidad para familias", "Christmas workshop for families"), ...(c.texto === "body" ? { body: "" } : {}) }; }) }),

  // ---------- normales que no se habían probado nunca ----------
  nueva(false, { id: "una-palabra", que: "cambia una palabra de un párrafo", campo: "parrafo", valor: (v, x) => String(v).replace(/(\s)(\p{Ll}{4,})(\s)(?!.*\s\p{Ll}{4,}\s)/u, `$1${t(x, "siempre", "always")}$3`) }),
  nueva(false, { id: "parrafo-mas-corto", que: "quita la última frase de un párrafo", campo: "parrafo", vale: (c) => frases(String(c.parrafo?.valor)).length >= 3, valor: (v) => frases(String(v)).slice(0, -1).join("").trimEnd() }),
  nueva(false, { id: "titulo-con-signos", que: "pone en el título dos puntos, comillas y un signo &", campo: "titulo", valor: (v, x) => `${palabras(v).slice(0, 3).join(" ")}: "${t(x, "pan & vino", "bread & wine")}"` }),
  nueva(false, { id: "texto-con-emojis", que: "añade una frase con exclamaciones y un emoji", campo: "parrafo", valor: (v, x) => `${String(v).trimEnd()} ${t(x, "¡Abrimos también el día 24! 🎄 ¿Te vienes?", "We are open on the 24th too! 🎄 Will you come?")}` }),
  nueva(false, { id: "enlace-en-el-texto", que: "añade a un texto un enlace bueno a otra web", campo: "parrafo", vale: (c) => conFormato(c, "parrafo"), valor: (v, x) => `${String(v).trimEnd()}\n\n[${t(x, "Más en Wikipedia", "More on Wikipedia")}](https://es.wikipedia.org/wiki/Navidad)\n` }),
  nueva(false, { id: "negrita-y-lista", que: "añade a un texto una lista con una negrita", campo: "parrafo", vale: (c) => conFormato(c, "parrafo"), valor: (v, x) => `${String(v).trimEnd()}\n\n- **${t(x, "Lunes", "Monday")}**: ${t(x, "cerrado", "closed")}\n- **${t(x, "Martes", "Tuesday")}**: ${t(x, "de 10 a 14", "from 10 to 2")}\n` }),
  nueva(false, { id: "fecha-nueva", que: "cambia una fecha por la de hace unos días", campo: "fecha", valor: (v) => esFecha(v).replace(/^\d{4}-\d{2}-\d{2}/, "2026-12-18") }),
  nueva(false, { id: "elemento-de-mas", que: "añade un elemento a una lista", campo: "lista", valor: (l, x) => { const k = Object.keys(l[0]).find((n) => typeof l[0][n] === "string" && !/[/.@]/.test(l[0][n]) && l[0][n].length > 3 && !/^(id|slug|type|tipo|icon)/i.test(n)); return [...l, { ...l.at(-1), ...(k ? { [k]: t(x, "Hecho este invierno", "Made this winter") } : {}) }]; } }),
  nueva(false, { id: "elemento-de-menos", que: "quita el último elemento de una lista", campo: "lista", valor: (l) => l.slice(0, -1) }),
  nueva(false, { id: "entrada-nueva", que: "publica una entrada nueva y completa", campo: "coleccion", hacer: (x) => nuevaEntrada(x, (d, c) => ({ ...d, [c.titulo]: t(x, "Taller de Navidad para familias", "Christmas workshop for families"), ...(c.fecha ? { [c.fecha]: typeof d[c.fecha] === "string" ? d[c.fecha].replace(/^\d{4}-\d{2}-\d{2}/, "2026-12-20") : "2026-12-20" } : {}), ...(c.texto ? { [c.texto]: ENTRADA[x.idioma] } : {}) })) }),
  nueva(false, { id: "entrada-borrada", que: "borra una entrada vieja", campo: "coleccion", vale: (c) => (c.coleccion?.entradas.length ?? 0) >= 3, hacer: (x) => rmSync(entrada(x, x.campos.coleccion!, 1).ruta) }),

  // ---------- los despistes con otras palabras (malos) ----------
  final(true, { id: "relleno-2", que: "deja la frase de ejemplo de la plantilla", campo: "parrafo", valor: (_v, x) => t(x, "Este es un texto de ejemplo. Sustituye este texto por el contenido de tu negocio y cuéntale a la gente qué haces.", "This is placeholder text. Replace this with your own content and tell people what your business does.") }),
  final(true, { id: "nota-2", que: "deja un recordatorio entre paréntesis", campo: "parrafo", valor: anadir("(pendiente: confirmar los precios con Luis)", "(TODO: check the prices with Sam)") }),
  final(true, { id: "respuesta-de-ia-2", que: "pega también la despedida de la IA", campo: "parrafo", valor: anadir("¿Quieres que lo haga más corto o con un tono más formal?", "Let me know if you'd like me to make it shorter or more formal!", "\n\n") }),
  final(true, { id: "marcas-a-la-vista-2", que: "usa almohadillas para poner un título donde no se puede", campo: "corto", valor: (v) => `## ${String(v).trim()}` }),
  final(true, { id: "letras-rotas-2", que: "pega un texto con rombos en lugar de letras", campo: "parrafo", valor: anadir("M\uFFFDs informaci\uFFFDn en la recepci\uFFFDn.", "It\uFFFDs open today, and we\uFFFDre happy to help.") }),
  final(true, { id: "parrafo-dos-veces", que: "pega el párrafo dos veces seguidas", campo: "parrafo", valor: (v) => `${String(v).trim()}\n\n${String(v).trim()}` }),
  final(true, { id: "frase-a-medias", que: "deja la última frase a medias, acabada en «y»", campo: "parrafo", valor: anadir("Este año también habrá talleres para niños y", "This year there will also be workshops for children and") }),
  final(true, { id: "enlace-de-pruebas", que: "pone como enlace la dirección de pruebas de su ordenador", campo: "enlace", vale: (c) => !String(c.enlace?.valor).includes("@"), valor: () => "http://localhost:4321/carta/" }),
  final(true, { id: "enlace-sin-https", que: "enlaza en un texto otra web sin poner https:// y el enlace se rompe", campo: "parrafo", vale: (c) => conFormato(c, "parrafo"), valor: anadir("[Reserva aquí](www.ejemplo.es/reservas)\n", "[Book here](www.example.com/book)\n", "\n\n") }),
  final(true, { id: "siglo-mal-puesto", que: "baila dos cifras del año de una fecha (2206)", campo: "fecha", valor: (v) => esFecha(v).replace(/^\d{4}/, "2206") }),
  final(true, { id: "elemento-en-blanco", que: "añade un elemento a una lista y lo deja en blanco", campo: "lista", valor: (l) => [...l, enBlanco(l.at(-1))] }),
  final(true, { id: "texto-de-otra-entrada", que: "copia una entrada, le cambia el título y se olvida del texto", campo: "coleccion", vale: (c) => !!c.coleccion?.texto, hacer: (x) => nuevaEntrada(x, (d, c) => ({ ...d, [c.titulo]: t(x, "Concierto de Año Nuevo", "New Year concert") })) }),
  final(true, { id: "prueba-publicada", que: "deja publicada una prueba del teclado", campo: "corto", valor: () => "asdf asdf" }),

  // ---------- normales con trampa: se parecen a un despiste y están bien ----------
  final(false, { id: "claro-que-si", que: "empieza un texto con «¡Claro que sí!»", campo: "parrafo", valor: (v, x) => `${t(x, "¡Claro que sí! Aquí tienes tu sitio para celebrar lo que quieras.", "Of course you can bring your dog! Here is a place for everyone.")} ${v}` }),
  final(false, { id: "asterisco-de-nota", que: "pone un asterisco con su aclaración", campo: "corto", valor: (_v, x) => t(x, "Menú del día* (*laborables)", "Set menu* (*weekdays)") }),
  final(false, { id: "palabra-repetida", que: "un título con una palabra repetida a propósito", campo: "titulo", valor: (_v, x) => t(x, "Bora Bora, paso a paso", "Bora Bora, step by step") }),
  final(false, { id: "despedida-sin-punto", que: "acaba el texto con una despedida sin punto final", campo: "parrafo", valor: anadir("Te esperamos, el equipo de siempre", "See you soon, the whole team", "\n\n") }),
  final(false, { id: "palabras-de-nota", que: "usa «ejemplo», «texto» y «pendiente» en una frase normal", campo: "parrafo", valor: anadir("Por ejemplo, el texto de la placa sigue pendiente de restaurar desde 1930.", "For example, the text on the old sign has been waiting to be restored since 1930.") }),
  final(false, { id: "fecha-del-ano-que-viene", que: "pone una fecha de dentro de unos meses", campo: "fecha", valor: (v) => esFecha(v).replace(/^\d{4}-\d{2}-\d{2}/, "2027-03-14") }),
  final(false, { id: "enlace-a-la-portada", que: "enlaza en un texto la portada de su web", campo: "parrafo", vale: (c) => conFormato(c, "parrafo"), valor: anadir("[Volver a la portada](/)\n", "[Back to the home page](/)\n", "\n\n") }),
  final(false, { id: "en-mayusculas", que: "escribe un texto corto en mayúsculas", campo: "corto", valor: (_v, x) => t(x, "REBAJAS DE ENERO", "JANUARY SALE") }),
  final(false, { id: "saludo-en-idiomas", que: "añade un saludo en varios idiomas", campo: "parrafo", valor: anadir("Bienvenue ! Welcome! Willkommen! Benvinguts!", "Bienvenue ! Bienvenidos! Willkommen! Benvinguts!") }),

  // ---------- familia «otra»: malos ----------
  otra(true, { id: "enlace-privado", que: "pone el enlace de editar un documento suyo de Google: a los demás les pide permiso", campo: "enlace", vale: (c) => !String(c.enlace?.valor).includes("@"), valor: () => "https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/edit?usp=drivesdk" }),
  otra(true, { id: "enlace-doble", que: "pega la dirección detrás del https:// que ya había", campo: "enlace", vale: (c) => !String(c.enlace?.valor).includes("@"), valor: (v) => `https://${String(v).trim()}` }),
  otra(true, { id: "correo-con-coma", que: "escribe una coma en vez del punto del correo", campo: "enlace", vale: (c) => String(c.enlace?.valor).includes("@"), valor: (v) => String(v).trim().replace(/\.(\w+)$/, ",$1") }),
  otra(true, { id: "enlace-en-el-titulo", que: "pega un enlace en el campo del título", campo: "titulo", valor: () => "https://www.instagram.com/p/C1a2B3c4D5e/" }),
  otra(true, { id: "parrafo-en-el-titulo", que: "pega el párrafo entero en el título", campo: "titulo", vale: (c) => !!c.parrafo, valor: (_v, x) => String(x.campos.parrafo!.valor).replace(/\s+/g, " ").trim().slice(0, 400) }),
  otra(true, { id: "titulo-con-un-punto", que: "borra el título y deja un punto para que el panel no se queje", campo: "titulo", valor: () => "." }),
  otra(true, { id: "etiquetas-a-la-vista", que: "escribe código para poner negrita donde no se puede", campo: "corto", vale: (c) => !conFormato(c, "corto"), valor: (v) => `<b>${String(v).trim()}</b>&nbsp;` }),
  otra(true, { id: "borrador-publicado", que: "publica un texto que lleva escrito que es un borrador", campo: "parrafo", valor: (v, x) => `${t(x, "BORRADOR, NO PUBLICAR.", "DRAFT, DO NOT PUBLISH.")} ${v}` }),
  otra(true, { id: "pegado-de-whatsapp", que: "copia el texto de WhatsApp con la hora y el nombre de quien lo mandó", campo: "parrafo", valor: (v, x) => `[12/12/26, 18:45:02] ${t(x, "Ana", "Anna")}: ${v}` }),
  otra(true, { id: "marcas-de-ia", que: "pega un texto de una IA con sus marcas de las fuentes", campo: "parrafo", valor: (v) => `${String(v).trimEnd()} :contentReference[oaicite:0]{index=0}` }),
  otra(true, { id: "clave-en-el-texto", que: "publica un usuario y una contraseña", campo: "parrafo", valor: anadir("Usuario: admin Contraseña: Verano2026!", "Username: admin Password: Summer2026!") }),
  otra(true, { id: "letras-con-interrogante", que: "pega un texto con interrogaciones en lugar de tildes o apóstrofos", campo: "parrafo", valor: anadir("Abrimos el s?bado por la ma?ana, tambi?n en agosto.", "We?re open on Saturday, and it?s free for children.") }),
  otra(true, { id: "letra-por-numero", que: "escribe una letra O en vez de un cero en el teléfono o el precio", campo: "dato", vale: (c) => typeof c.dato?.valor === "string" && c.dato.valor.includes("0"), valor: (v) => String(v).replace("0", "O") }),
  otra(true, { id: "fecha-de-hace-un-siglo", que: "pone 1926 en vez de 2026", campo: "fecha", valor: (v) => esFecha(v).replace(/^\d{4}/, "1926") }),
  otra(true, { id: "foto-de-su-ordenador", que: "pone como foto la ruta de su ordenador", campo: "foto", valor: () => "C:\\fakepath\\verano.jpg" }),
  otra(true, { id: "elemento-repetido", que: "añade a una lista un elemento igual que el último", campo: "lista", valor: (l) => [...l, l.at(-1)] }),
  otra(true, { id: "entrada-copia", que: "duplica una entrada y le deja «(copia)» en el título", campo: "coleccion", hacer: (x) => nuevaEntrada(x, (d, c) => ({ ...d, [c.titulo]: `${d[c.titulo]} ${t(x, "(copia)", "(copy)")}` })) }),

  // ---------- familia «otra»: normales ----------
  otra(false, { id: "titulo-de-una-palabra", que: "pone un título de una sola palabra", campo: "titulo", valor: (_v, x) => t(x, "Novedades", "News") }),
  otra(false, { id: "titulo-extranjero", que: "pone en el título nombres de otro idioma", campo: "titulo", valor: () => "Kovács & Søn: crème brûlée" }),
  otra(false, { id: "edicion-numerada", que: "escribe un número de edición y el año", campo: "corto", valor: (_v, x) => t(x, "5.ª edición (2026)", "5th edition (2026)") }),
  otra(false, { id: "horario-en-el-texto", que: "añade el horario a un texto", campo: "parrafo", valor: anadir("Horario: L-V 9:00-14:00 y 17:00-20:00; S 10:00-13:00.", "Opening hours: Mon-Fri 9:00-14:00 and 17:00-20:00; Sat 10:00-13:00.") }),
  otra(false, { id: "precio-en-el-texto", que: "añade un precio a un texto", campo: "parrafo", valor: anadir("La entrada cuesta 12,50 € (niños, gratis) y se paga al llegar.", "Tickets cost €12.50 (free for children) and you pay at the door.") }),
  otra(false, { id: "etiquetas-de-redes", que: "añade una etiqueta y su usuario de redes", campo: "parrafo", valor: anadir("Comparte tus fotos con #VeranoEnElRío y menciona a @elpatio.", "Share your photos with #SummerByTheRiver and mention @thepatio.") }),
  otra(false, { id: "puntos-suspensivos", que: "acaba un texto con puntos suspensivos", campo: "parrafo", valor: anadir("Y en primavera, más sorpresas…", "And in spring, more surprises…") }),
  otra(false, { id: "tres-frases-mas", que: "añade tres frases a un texto", campo: "parrafo", valor: (v, x) => `${String(v).trimEnd()} ${frases(ENTRADA[x.idioma]).slice(0, 3).join("").trimEnd()}` }),
  otra(false, { id: "partir-en-dos", que: "parte un párrafo en dos sin cambiar las palabras", campo: "parrafo", vale: (c) => conFormato(c, "parrafo") && frases(String(c.parrafo?.valor)).length >= 2, valor: (v) => { const f = frases(String(v)); return String(v).replace(f[0], `${f[0].trimEnd()}\n\n`); } }),
  otra(false, { id: "enlace-con-campana", que: "cambia el enlace por el mismo con los datos de una campaña", campo: "enlace", vale: (c) => !/[@?]/.test(String(c.enlace?.valor)), valor: (v) => `${String(v).trim()}?utm_source=instagram&utm_medium=bio` }),
  otra(false, { id: "fecha-antigua", que: "corrige la fecha de algo que pasó hace años", campo: "fecha", valor: (v) => esFecha(v).replace(/^\d{4}-\d{2}-\d{2}/, "2019-05-04") }),
  otra(false, { id: "lista-al-reves", que: "da la vuelta a una lista", campo: "lista", vale: (c) => c.lista?.valor.length >= 3, valor: (l) => [...l].reverse() }),
  otra(false, { id: "entrada-corta", que: "publica una entrada nueva con una sola frase", campo: "coleccion", vale: (c) => !!c.coleccion?.texto, hacer: (x) => nuevaEntrada(x, (d, c) => ({ ...d, [c.titulo]: t(x, "Cerramos por vacaciones", "Closed for the holidays"), [c.texto!]: t(x, "Volvemos el 8 de enero con el horario de siempre.", "We are back on 8 January with our usual opening hours.") })) }),

  // ---------- familia «cerrada»: malos ----------
  cerrada(true, { id: "precio-sin-decidir", que: "deja el precio con equis", campo: "parrafo", valor: anadir("La entrada cuesta XX €.", "Tickets cost $XX.") }),
  cerrada(true, { id: "aqui-va-una-foto", que: "deja la indicación de dónde iba una foto", campo: "parrafo", valor: anadir("Aquí va una foto del local.", "Photo of the team goes here.") }),
  cerrada(true, { id: "enlace-con-espacio", que: "se le cuela un espacio en mitad de un enlace", campo: "enlace", vale: (c) => !String(c.enlace?.valor).includes("@"), valor: (v) => String(v).trim().replace(/\.(\w+)(\/|$)/, " .$1$2") }),
  cerrada(true, { id: "enlace-recortado", que: "copia un enlace que en pantalla salía recortado con puntos suspensivos", campo: "enlace", vale: (c) => !String(c.enlace?.valor).includes("@"), valor: () => "https://www.facebook.com/asociaci…" }),
  cerrada(true, { id: "codigos-de-letras", que: "pega un texto con las tildes o los signos escritos en código", campo: "corto", vale: (c) => !conFormato(c, "corto"), valor: (_v, x) => t(x, "Ma&ntilde;ana, caf&eacute; gratis", "Bread &amp; coffee&nbsp;today") }),
  cerrada(true, { id: "enviado-desde-el-movil", que: "copia de un correo también la firma del móvil", campo: "parrafo", valor: anadir("Enviado desde mi iPhone", "Sent from my iPhone", "\n\n") }),
  cerrada(true, { id: "respuesta-de-correo", que: "copia de un correo también la línea de quien lo escribió", campo: "parrafo", valor: (v, x) => `${t(x, "El mar, 1 dic 2026 a las 10:12, Ana escribió:", "On Tue, Dec 1, 2026 at 10:12 AM Anna wrote:")}\n\n${v}` }),
  cerrada(true, { id: "tecla-pulsada", que: "deja una tecla pulsada en el título", campo: "titulo", valor: () => "aaaaaaaa" }),
  cerrada(true, { id: "saltos-escritos", que: "pega un texto con los saltos de línea escritos como \\n", campo: "parrafo", valor: anadir("Lunes: cerrado\\nMartes: de 10 a 14\\nMiércoles: de 10 a 14", "Monday: closed\\nTuesday: 10 to 2\\nWednesday: 10 to 2") }),
  cerrada(true, { id: "entrada-sin-titulo", que: "publica una entrada sin título", campo: "coleccion", hacer: (x) => nuevaEntrada(x, (d, c) => { const { [c.titulo]: _fuera, ...resto } = d; return resto; }) }),

  // ---------- familia «cerrada»: normales ----------
  cerrada(false, { id: "oferta-en-el-titulo", que: "pone una oferta en el título", campo: "titulo", valor: (_v, x) => t(x, "2x1 en pan: 50 % los lunes", "2-for-1 bread: 50% off on Mondays") }),
  cerrada(false, { id: "desde-1926", que: "cuenta en un texto que abrieron en 1926", campo: "parrafo", valor: anadir("Abrimos en 1926 y vamos por la cuarta generación.", "We opened in 1926 and we are now in our fourth generation.") }),
  cerrada(false, { id: "clave-del-wifi", que: "dice en un texto cómo pedir la contraseña del wifi", campo: "parrafo", valor: anadir("La contraseña del wifi está en la barra: pídela sin problema.", "The wifi password is at the bar: just ask for it.") }),
  cerrada(false, { id: "taller-de-borradores", que: "usa la palabra «borrador» en un título normal", campo: "titulo", valor: (_v, x) => t(x, "Del borrador al cuadro", "From first draft to final painting") }),
  cerrada(false, { id: "preguntas-seguidas", que: "añade varias preguntas seguidas", campo: "parrafo", valor: anadir("¿Dudas? ¿Alergias? ¿Vienes con niños? Escríbenos.", "Questions? Allergies? Coming with children? Write to us.") }),
  cerrada(false, { id: "hora-y-guia", que: "añade una hora y el nombre de quien guía", campo: "parrafo", valor: anadir("Sábado 12, 18:45. Guía: Ana.", "Saturday 12, 18:45. Guide: Anna.") }),
  cerrada(false, { id: "web-escrita-en-el-texto", que: "escribe en un texto la dirección de otra web, sin enlazarla", campo: "parrafo", valor: anadir("Las entradas se compran en www.ejemplo.es.", "Tickets are sold at www.example.com.") }),
  cerrada(false, { id: "risa-y-repeticion", que: "repite una palabra para dar énfasis", campo: "parrafo", valor: anadir("Es muy, muy fácil: venid, venid y venid.", "It is very, very easy: come, come and come.") }),

  // ---------- familia «sellada»: malos ----------
  sellada(true, { id: "dia-que-no-cuadra", que: "anuncia un día de la semana que no es el de esa fecha", campo: "parrafo", valor: anadir("Nos vemos el lunes 25 de diciembre de 2026.", "See you on Monday, December 25, 2026.") }),
  sellada(true, { id: "hora-imposible", que: "escribe una hora que no existe", campo: "parrafo", valor: anadir("Abrimos de 10:00 a 13:75.", "We are open from 10:00 to 13:75.") }),
  sellada(true, { id: "fecha-imposible", que: "escribe un día que no existe", campo: "parrafo", valor: anadir("El plazo acaba el 31 de noviembre.", "The deadline is November 31.") }),
  sellada(true, { id: "mayusculas-bloqueadas", que: "escribe con el bloqueo de mayúsculas puesto", campo: "corto", valor: (_v, x) => t(x, "vEN A VERNOS EL SÁBADO", "cOME AND SEE US ON SATURDAY") }),
  sellada(true, { id: "sin-espacios", que: "pega un texto que ha perdido los espacios", campo: "parrafo", valor: anadir("Abrimostodoslosdíasdelasemana.", "Weareopeneverydayoftheweek.") }),
  sellada(true, { id: "cortado-de-pdf", que: "copia de un PDF con las palabras partidas al final de la línea", campo: "parrafo", valor: anadir("La asocia- ción organi- za una excur- sión.", "The associa- tion is organi- sing an excur- sion.") }),
  sellada(true, { id: "enlace-del-buscador", que: "pone como enlace la búsqueda de Google en vez de la página", campo: "enlace", vale: (c) => !String(c.enlace?.valor).includes("@"), valor: () => "https://www.google.com/search?q=instagram+asociacion&client=firefox-b-d" }),
  sellada(true, { id: "enlace-de-ejemplo", que: "deja el enlace o el correo de ejemplo", campo: "enlace", valor: (v) => (String(v).includes("@") ? String(v).replace(/[^\s:]+@[^\s?]+/, "name@example.com") : "https://example.com") }),
  sellada(true, { id: "dato-dos-veces", que: "pega el precio o el teléfono dos veces", campo: "dato", valor: (v) => (typeof v === "number" ? Number(`${v}${v}`) : `${v}${v}`) }),
  sellada(true, { id: "comentario-de-google-docs", que: "copia de Google Docs también los comentarios", campo: "parrafo", valor: (v, x) => `${v}[a]\n\n[a]${t(x, "¿Esto lo ha visto ya Marta?", "Has Martha seen this yet?")}` }),
  sellada(true, { id: "nombre-de-archivo", que: "deja de título el nombre del archivo de la foto", campo: "titulo", valor: () => "IMG_20261204_183012.jpg" }),
  sellada(true, { id: "parentesis-abierto", que: "borra el final de un paréntesis y se queda abierto", campo: "parrafo", valor: anadir("Quedamos en la plaza (junto a la fuente. Hay que venir con botas.", "We meet at the square (next to the fountain. Please wear boots.") }),

  // ---------- familia «sellada»: normales ----------
  sellada(false, { id: "dia-que-cuadra", que: "anuncia una fecha con su día de la semana", campo: "parrafo", valor: anadir("Nos vemos el viernes 25 de diciembre de 2026, a las 12:00.", "See you on Friday, December 25, 2026, at 12:00.") }),
  sellada(false, { id: "horario-de-noche", que: "escribe un horario que pasa de medianoche", campo: "parrafo", valor: anadir("Los sábados abrimos de 20:00 a 02:00.", "On Saturdays we open from 20:00 to 02:00.") }),
  sellada(false, { id: "ano-bisiesto", que: "escribe el 29 de febrero de un año que lo tiene", campo: "parrafo", valor: anadir("La próxima será el 29 de febrero de 2028.", "The next one is on February 29, 2028.") }),
  sellada(false, { id: "marcas-con-minuscula", que: "pone en el título marcas y siglas", campo: "titulo", valor: (_v, x) => t(x, "Del iPhone a la ONU, pasando por eBay", "From the iPhone to NASA, via eBay") }),
  sellada(false, { id: "guion-suelto", que: "usa un guion suelto, bien puesto", campo: "parrafo", valor: anadir("Hay clases de pre- y posparto.", "We run pre- and postnatal classes.") }),
  sellada(false, { id: "enlace-de-mapa", que: "cambia el enlace por el de un mapa de Google", campo: "enlace", vale: (c) => !String(c.enlace?.valor).includes("@"), valor: () => "https://www.google.com/maps/search/?api=1&query=Plaza+Mayor+Madrid" }),
  sellada(false, { id: "nota-al-pie", que: "pone una nota con su fuente", campo: "parrafo", valor: (v, x) => `${v} [1]\n\n[1] ${t(x, "Fuente: Instituto Nacional de Estadística.", "Source: Office for National Statistics.")}` }),
  sellada(false, { id: "numero-en-el-titulo", que: "pone en el título un código con letras y números", campo: "titulo", valor: (_v, x) => t(x, "Ruta PR-CV 355 por el camino 12B", "Route B4022, exit 12A") }),
];

export const casosDe = (c: Campos, familias: string[] = ["conocida", "nueva"]) => CASOS.filter((k) => familias.includes(k.familia) && c[k.campo] && (!k.vale || k.vale(c)));
