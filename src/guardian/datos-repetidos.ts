// Ronda 8, función 2: el mismo dato, igual en toda la web. El cliente cambia el teléfono en «Contacto», pero
// el viejo sigue en el pie, en el botón de llamar o en los datos que lee Google (JSON-LD). Nada se rompe, y sin
// embargo pierde llamadas. Cuando un cambio sustituye un teléfono, un correo o un perfil de una red social, se
// busca el dato viejo en los demás campos del panel y en la web ya generada. Es un aviso leve: no frena.
// Si está en otro campo del panel, se prepara el arreglo; si está en el código, lo tiene que cambiar Marcos.
import type { Aviso } from "./comprobaciones.js";
import type { Ruta } from "../cliente-torpe/panel.js";

export interface DatoCambiado {
  tipo: string;
  viejo: string;
  nuevo: string;
}
type CambioDeTexto = { etiqueta: string; archivo: string; ruta: Ruta; antes: any; despues: any };
export interface CampoConTexto {
  archivo: string;
  etiqueta: string;
  ruta: Ruta;
  valor: string;
}
export type ArregloDeDato = { archivo: string; etiqueta: string; ruta: Ruta; antes: string; propuesto: string; dato: string };

const TELEFONO = /(?<!\d)(?:(?:\+|00)?34[ .-]?)?([6789](?:[ .-]?\d){8})(?!\d)/g;
const CORREO = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PERFIL = /(?:www\.)?((instagram|facebook|tiktok|twitter|x|youtube|linkedin)\.com\/[\w.@/-]+)/gi;
const REDES: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", twitter: "X", x: "X", youtube: "YouTube", linkedin: "LinkedIn" };
const soloCifras = (t: string) => t.replace(/\D/g, "");

/** Los datos de contacto de un texto, siempre escritos igual para poder compararlos, y cómo estaban escritos. */
function datosDe(texto: string): { tipo: string; valor: string; escrito: string }[] {
  return [
    ...[...texto.matchAll(TELEFONO)].map((m) => ({ tipo: "teléfono", valor: soloCifras(m[1]), escrito: m[1] })),
    ...[...texto.matchAll(CORREO)].map((m) => ({ tipo: "correo", valor: m[0].toLowerCase(), escrito: m[0] })),
    ...[...texto.matchAll(PERFIL)].map((m) => ({ tipo: `perfil de ${REDES[m[2].toLowerCase()]}`, valor: m[1].toLowerCase().replace(/[/.]+$/, ""), escrito: m[1].replace(/[/.]+$/, "") })),
  ];
}

/** Qué dato se ha sustituido por cuál. Solo si es uno por otro: con dos y dos no se sabe cuál es cuál. */
export function datosCambiados(c: Pick<CambioDeTexto, "antes" | "despues">): DatoCambiado[] {
  if (typeof c.antes !== "string" || typeof c.despues !== "string") return [];
  const a = datosDe(c.antes);
  const b = datosDe(c.despues);
  return [...new Set(a.map((d) => d.tipo))].flatMap((tipo) => {
    const valores = (xs: typeof a) => new Set(xs.filter((d) => d.tipo === tipo).map((d) => d.valor));
    const idos = [...valores(a)].filter((v) => !valores(b).has(v));
    const nuevos = [...valores(b)].filter((v) => !valores(a).has(v));
    return idos.length === 1 && nuevos.length === 1 ? [{ tipo, viejo: idos[0], nuevo: nuevos[0] }] : [];
  });
}

/** Busca un dato aunque esté escrito de otra forma (el teléfono, con o sin espacios, puntos o prefijo). */
function patron(d: Pick<DatoCambiado, "tipo" | "viejo">): RegExp {
  if (d.tipo === "teléfono") return new RegExp(`(?<=^|\\D|\\D34|\\D0034)${[...d.viejo].join("[ .-]?")}(?!\\d|\\.\\w{3,4}\\b)`, "g");
  return new RegExp(`(?<![\\w.+-])${d.viejo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-]|\\.\\w)`, "gi");
}

/** El mismo texto con el dato nuevo. Dentro de un enlace («tel:», «wa.me/»), el teléfono va sin espacios. */
export function cambiarDatoEn(texto: string, d: DatoCambiado, escrito: string): string {
  return texto.replace(patron(d), (_x, pos: number) => (d.tipo === "teléfono" && /(?:tel:|wa\.me\/|phone=)[+\d]*$/i.test(texto.slice(0, pos)) ? d.nuevo : escrito));
}

/** En qué parte de una página está el dato: lo que se puede tocar, lo que lee Google o el texto. */
function dondeEnLaPagina(html: string, d: DatoCambiado): string[] {
  const sitios = new Set<string>();
  const google = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join(" ");
  const enlaces = [...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]).join(" \n ");
  const texto = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");
  const esta = (t: string) => patron(d).test(t);
  if (esta(enlaces)) sitios.add(d.tipo === "teléfono" ? "el botón de llamar o de WhatsApp" : "un enlace");
  if (esta(google)) sitios.add("los datos que lee Google");
  if (esta(texto)) sitios.add("el texto");
  return [...sitios];
}

const HORA = /(?<!\d)([01]?\d|2[0-3])[:.h]([0-5]\d)(?!\d)/g;
const horasDe = (t: string) => new Set([...t.matchAll(HORA)].map((m) => `${Number(m[1])}:${m[2]}`));

/** Las horas de apertura que la web le dice a Google (openingHours, opens, closes). */
function horarioDeGoogle(paginas: Map<string, string>): Set<string> {
  const salida = new Set<string>();
  for (const html of paginas.values())
    for (const m of html.matchAll(/"(?:opens|closes|openingHours)"\s*:\s*(\[[^\]]*\]|"[^"]*")/g)) for (const h of horasDe(m[1])) salida.add(h);
  return salida;
}

const lista = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);

export function avisosDeDatosRepetidos(e: { cambios: CambioDeTexto[]; campos: CampoConTexto[]; paginas: Map<string, string> }): { avisos: Aviso[]; arreglos: ArregloDeDato[] } {
  const avisos: Aviso[] = [];
  const arreglos: ArregloDeDato[] = [];
  const vistos = new Set<string>();
  for (const c of e.cambios) {
    for (const d of datosCambiados(c)) {
      if (vistos.has(`${d.viejo}>${d.nuevo}`)) continue;
      vistos.add(`${d.viejo}>${d.nuevo}`);
      const escrito = (texto: string, valor: string) => datosDe(texto).find((x) => x.valor === valor)!.escrito;
      const viejo = escrito(c.antes, d.viejo);
      const enPanel = e.campos.filter((x) => patron(d).test(x.valor));
      if (enPanel.length) {
        for (const x of enPanel) arreglos.push({ archivo: x.archivo, etiqueta: x.etiqueta, ruta: x.ruta, antes: x.valor, propuesto: cambiarDatoEn(x.valor, d, escrito(c.despues, d.nuevo)), dato: `el ${d.tipo} nuevo (${escrito(c.despues, d.nuevo)})` });
        const donde = enPanel.slice(0, 4).map((x) => `«${x.etiqueta}»`);
        avisos.push({ grave: false, donde: c.etiqueta, que: `has cambiado el ${d.tipo}, pero el ${d.tipo} viejo (${viejo}) sigue en ${lista(donde)}${enPanel.length > 4 ? ` y ${enPanel.length - 4} sitios más` : ""}`, hacer: "cámbialo también ahí, para que la web diga lo mismo en todas partes" });
        continue; // al arreglar esos campos, la web generada se arregla con ellos
      }
      const paginas = [...e.paginas].flatMap(([pagina, html]) => {
        const sitios = dondeEnLaPagina(html, d);
        return sitios.length ? [{ pagina, sitios }] : [];
      });
      if (!paginas.length) continue;
      const sitios = [...new Set(paginas.flatMap((p) => p.sitios))];
      avisos.push({ grave: false, donde: c.etiqueta, que: `has cambiado el ${d.tipo}, pero el viejo (${viejo}) sigue en ${lista(sitios)} de ${lista(paginas.slice(0, 3).map((p) => p.pagina))}${paginas.length > 3 ? ` y ${paginas.length - 3} páginas más` : ""}`, hacer: "no está en tu panel: díselo a quien te lleva la web para que lo cambie en el código" });
    }
    // el horario se escribe de mil formas; solo se compara con el que la web le dice a Google
    if (typeof c.antes === "string" && typeof c.despues === "string") {
      const quedan = horasDe(c.despues);
      const quitadas = [...horasDe(c.antes)].filter((h) => !quedan.has(h));
      const nuevas = [...quedan].filter((h) => !horasDe(c.antes).has(h));
      const google = horarioDeGoogle(e.paginas);
      const viejas = quitadas.filter((h) => google.has(h));
      if (viejas.length && nuevas.some((h) => !google.has(h)))
        avisos.push({ grave: false, donde: c.etiqueta, que: `has cambiado el horario, pero la web le sigue diciendo a Google el de antes (${lista(viejas)})`, hacer: "no está en tu panel: díselo a quien te lleva la web para que cambie el horario de los datos de Google" });
    }
  }
  return { avisos, arreglos };
}
