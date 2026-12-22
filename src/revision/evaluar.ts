// Ronda 13: la revisión semanal de las webs que lleva Marcos. Hasta ahora la hacía una IA cada lunes; casi todo lo
// que miraba son comprobaciones exactas, así que aquí se hacen con código: gratis, siempre igual y en un minuto.
//
// Este archivo solo decide: recibe lo que ha visto mirar.ts y dice qué está bien, qué falla y cómo se arregla.
// La `clave` de cada fallo no cambia de una semana a otra; con ella se sabe si es nuevo, si sigue o si se arregló.
import { avisosDeOrtografia } from "../guardian/ortografia.js";
import type { AvisoVigilancia, Vigilancia } from "../vigilar/vigilar.js";

export interface PaginaMirada {
  ruta: string;
  titulo: string;
  descripcion: string;
  canonica: boolean;
  noindex: boolean;
  /** Lleva el NIF de una persona (no se guarda cuál). */
  conNif: boolean;
  /** Dónde se sale por los lados: «ordenador», «móvil». */
  desborda: string[];
  /** Fotos, estilos y programas de la propia web que no cargan. */
  rotos: string[];
  consola: string[];
  /** Animaciones que no paran nunca, ni a quien pide en su aparato que no haya. */
  animaciones: number;
  /** Lo que se lee, sin números: para encontrar faltas en lo que se ha escrito desde la última vez. */
  texto: string;
}

export interface Mirado {
  url: string;
  fecha: string;
  vigilancia: { paginas: number; avisos: AvisoVigilancia[]; mirado?: Vigilancia["mirado"] };
  cabeceras: Record<string, string>;
  /** Archivos privados (el historial de git, claves…) que cualquiera puede descargar. */
  publicadas: string[];
  privadasMiradas: number;
  /** undefined: no se ha podido comprobar. */
  tlsViejo?: boolean;
  aHttps?: boolean;
  www?: boolean;
  securityCaduca?: string;
  sitemap: boolean;
  robotsCierra: boolean;
  paginas: PaginaMirada[];
}

export interface Hallazgo {
  clave: string;
  grave: boolean;
  que: string;
  arreglo: string;
}

export interface Revision {
  url: string;
  fecha: string;
  paginas: number;
  hallazgos: Hallazgo[];
  bien: string[];
  sinMirar: string[];
  /** El texto de cada página sin las faltas encontradas: así una falta sigue saliendo hasta que se corrige. */
  textos: Record<string, string>;
}

const DIA = 86_400_000;
export const DIAS_ENTRE_REVISIONES = 7;

/** Las protecciones que un servidor puede pedir al navegador, y cómo se reconoce cada una. */
const PROTECCIONES: [nombre: string, puesta: (c: Record<string, string>) => boolean][] = [
  ["Strict-Transport-Security", (c) => !!c["strict-transport-security"]],
  ["Content-Security-Policy", (c) => !!c["content-security-policy"]],
  ["X-Frame-Options", (c) => !!c["x-frame-options"] || /frame-ancestors/.test(c["content-security-policy"] ?? "")],
  ["X-Content-Type-Options", (c) => !!c["x-content-type-options"]],
  ["Referrer-Policy", (c) => !!c["referrer-policy"]],
  ["Permissions-Policy", (c) => !!c["permissions-policy"]],
];

const lista = (rutas: string[]) => rutas.slice(0, 5).join(", ") + (rutas.length > 5 ? ` y ${rutas.length - 5} más` : "");
const sinPalabras = (texto: string, palabras: string[]) => palabras.reduce((t, p) => t.replace(new RegExp(`(?<!\\p{L})${p}(?!\\p{L})`, "gu"), " "), texto);

const DE_FUERA = /^un enlace a otra web ya no funciona: (\S+) \((.+)\)$/;
/** Sin lo que va detrás de «?» ni los números largos: en los enlaces de WhatsApp y de correo va el contacto del cliente. */
const direccion = (url: string) => url.replace(/^https?:\/\/(www\.)?|[?#].*$/g, "").replace(/\d{7,}/g, "…").replace(/\/$/, "");
const ARREGLOS: [RegExp, string][] = [
  [/^un enlace|^el formulario/, "cámbialo o quítalo"],
  [/^la página/, "vuelve a publicarla o rediríjela a otra"],
  [/^la portada/, "mira en el alojamiento qué ha pasado"],
  [/^el candado|^el dominio/, "renuévalo"],
  [/^ya no sale/, "mira en la app quién lo ha quitado y deshazlo"],
  [/^en \//, "actualízalo en el panel"],
];

/** Lo que ya sabe mirar la vigilancia diaria, con su arreglo y sin repetir. */
function deLaVigilancia(avisos: AvisoVigilancia[]): { hallazgos: Hallazgo[]; sinRed: boolean } {
  const fuera = avisos.filter((a) => DE_FUERA.test(a.que));
  // si de pronto no responde ninguno, lo que falla es la conexión de este ordenador, no media internet
  const sinRed = fuera.length > 3 && fuera.every((a) => /\(no responde\)$/.test(a.que));
  const hallazgos = new Map<string, Hallazgo>();
  for (const a of avisos.filter((x) => !sinRed || !fuera.includes(x))) {
    const que = a.que.replace(DE_FUERA, (_, url, porque) => `un enlace a otra web ya no funciona: ${direccion(url)} (${porque})`);
    const clave = `vigilar:${que.replace(/en -?\d+ días/, "en unos días")}`;
    hallazgos.set(clave, { clave, grave: a.grave, que, arreglo: ARREGLOS.find(([re]) => re.test(que))?.[1] ?? "" });
  }
  return { hallazgos: [...hallazgos.values()], sinRed };
}

export function evaluar(m: Mirado, antes?: Revision): Revision {
  const { hallazgos, sinRed } = deLaVigilancia(m.vigilancia.avisos);
  const r: Revision = { url: m.url, fecha: m.fecha, paginas: m.paginas.length, hallazgos, bien: [], sinMirar: [], textos: {} };
  // con la web caída, todo lo demás sale mal por lo mismo: sobra
  if (!m.paginas.length) return { ...r, textos: antes?.textos ?? {} };

  const poner = (clave: string, grave: boolean, que: string, arreglo: string) => void hallazgos.push({ clave, grave, que, arreglo });
  /** Un aviso si `mal`, una línea en «está bien» si no, y «sin mirar» si no se sabe. */
  const comprobar = (mal: boolean | undefined, h: Hallazgo, bien: string, sinMirar = "") => void (mal ? hallazgos.push(h) : mal === false ? r.bien.push(bien) : r.sinMirar.push(sinMirar));
  const con = (f: (p: PaginaMirada) => boolean) => m.paginas.filter(f).map((p) => p.ruta);

  /** Dónde pasa, sin enumerar: si es en todas, se dice «todas». */
  const donde = (rutas: string[]) => (rutas.length > 2 && rutas.length === m.paginas.length ? "todas las páginas" : lista(rutas));

  // 1. Seguridad
  for (const ruta of m.publicadas) poner(`privado:${ruta}`, true, `cualquiera puede descargar ${ruta}, que es un archivo privado`, "sácalo de lo que se publica y, si tenía claves, cámbialas");
  if (!m.publicadas.length) r.bien.push(`Ningún archivo privado a la vista (${m.privadasMiradas} rutas probadas)`);
  comprobar(m.tlsViejo, { clave: "tls-viejo", grave: false, que: "acepta conexiones cifradas antiguas (TLS 1.0 y 1.1)", arreglo: "en Cloudflare: SSL/TLS, Edge Certificates, Minimum TLS Version 1.2" }, "Solo acepta conexiones cifradas actuales (TLS 1.2 o más)", "Las versiones de TLS que acepta");
  const faltan = PROTECCIONES.filter(([, puesta]) => !puesta(m.cabeceras)).map(([n]) => n);
  comprobar(faltan.length > 0, { clave: "cabeceras", grave: false, que: `faltan protecciones del servidor: ${faltan.join(", ")}`, arreglo: "añádelas en el archivo «_headers» de la web" }, "Tiene las seis cabeceras de seguridad");
  if (m.aHttps !== undefined) comprobar(!m.aHttps, { clave: "https", grave: true, que: "quien entra con http:// se queda sin candado", arreglo: "activa «Always Use HTTPS» en Cloudflare" }, "http:// lleva solo a la versión con candado");
  if (m.www !== undefined) comprobar(!m.www, { clave: "www", grave: false, que: "con «www» delante no se llega a la web", arreglo: "añade «www» al dominio y rediríjelo" }, "Con «www» delante también se llega");
  if (m.securityCaduca) {
    const dias = Math.round((Date.parse(m.securityCaduca) - Date.parse(m.fecha)) / DIA);
    comprobar(dias < 30, { clave: "security-txt", grave: false, que: dias < 0 ? "el security.txt está caducado" : `el security.txt caduca en ${dias} días`, arreglo: "ponle otra fecha en la línea «Expires»" }, `El security.txt vale ${dias} días más`);
  }

  // 2. Google
  comprobar(m.robotsCierra, { clave: "robots", grave: true, que: "el robots.txt le cierra la puerta a Google", arreglo: "quita «Disallow: /»" }, "Google puede entrar");
  comprobar(!m.sitemap, { clave: "sitemap", grave: false, que: "no tiene sitemap.xml", arreglo: "genera uno al construir la web" }, "Tiene sitemap");
  for (const ruta of con((p) => p.conNif && !p.noindex)) poner(`nif:${ruta}`, false, `${ruta} sale en Google y lleva un NIF`, "ponle «noindex, follow» y sácala del sitemap");
  const abiertas = m.paginas.filter((p) => !p.noindex);
  const sinDatos = abiertas.filter((p) => !p.titulo || !p.descripcion || !p.canonica).map((p) => p.ruta);
  comprobar(sinDatos.length > 0, { clave: "seo", grave: false, que: `falta el título, la descripción o la dirección canónica en ${donde(sinDatos)}`, arreglo: "complétalos en la cabecera de la página" }, "Todas las páginas tienen título, descripción y dirección canónica");
  const titulos = abiertas.map((p) => p.titulo).filter(Boolean);
  const repetidos = [...new Set(titulos.filter((t, i) => titulos.indexOf(t) !== i))];
  if (repetidos.length) poner("titulos", false, `hay páginas con el mismo título: «${repetidos[0]}»`, "dale a cada una el suyo");

  // 3. Cómo se ve
  const anchas = m.paginas.filter((p) => p.desborda.length);
  for (const p of anchas) poner(`ancha:${p.ruta}`, true, `${p.ruta} se sale por los lados en ${p.desborda.join(" y en ")}`, "busca lo que mide más que la pantalla (una foto, una tabla o una palabra larga)");
  if (!anchas.length) r.bien.push("Nada se sale por los lados, ni en ordenador ni en móvil");
  const rotos = [...new Set(m.paginas.flatMap((p) => p.rotos))];
  for (const x of rotos) poner(`roto:${x}`, true, `no carga ${x} (en ${donde(con((p) => p.rotos.includes(x)))})`, "vuelve a subirlo o quita lo que lo pide");
  if (!rotos.length) r.bien.push("Cargan todas las fotos, estilos y programas");
  // el mismo error suele salir en todas las páginas: se dice una vez
  const errores = [...new Set(m.paginas.flatMap((p) => p.consola))];
  for (const e of errores.slice(0, 5))
    poner(
      `consola:${e}`,
      false,
      `hay un error en la consola de ${donde(con((p) => p.consola.includes(e)))}: ${e}`,
      /cdn-cgi|challenge-platform/.test(e) ? "es un programa que mete Cloudflare: Security, Bots, desactiva «JavaScript Detections»" : "abre la página con F12 para ver de dónde sale",
    );
  if (!errores.length) r.bien.push("Consola sin errores");
  for (const p of m.paginas.filter((x) => x.animaciones))
    poner(`animacion:${p.ruta}`, false, `en ${p.ruta} hay ${p.animaciones === 1 ? "una animación que no para" : `${p.animaciones} animaciones que no paran`}, aunque el visitante las tenga quitadas en su aparato`, "quítala dentro de «@media (prefers-reduced-motion: reduce)»");

  // 4. Faltas de ortografía, solo en lo escrito desde la última revisión (la primera vez no hay con qué comparar)
  const publicado = antes && Object.values(antes.textos).join("\n");
  for (const p of m.paginas) {
    r.textos[p.ruta] = p.texto;
    if (!publicado || antes.textos[p.ruta] === p.texto) continue;
    for (const a of avisosDeOrtografia([{ etiqueta: p.ruta, antes: "", despues: p.texto }], publicado)) {
      const faltas = [...a.que.matchAll(/«([^»]+)» \(¿querías poner «([^»]+)»/g)];
      for (const [, mal, bien] of faltas) if (!hallazgos.some((h) => h.clave === `falta:${mal}`)) poner(`falta:${mal}`, false, `en ${p.ruta} pone «${mal}»; parece que es «${bien}»`, "corrígelo en el panel");
      r.textos[p.ruta] = sinPalabras(p.texto, faltas.map((f) => f[1]));
    }
  }

  const v = m.vigilancia;
  if (sinRed) r.sinMirar.push("Los enlaces a otras webs: no contestaba ninguna, así que será la conexión");
  if (!v.avisos.length) r.bien.unshift(`Responden las ${v.paginas} páginas${v.mirado ? ` y los ${v.mirado.enlaces} enlaces` : ""}`);
  if (v.mirado?.candado && v.mirado.candado >= 14) r.bien.push(`Al candado le quedan ${v.mirado.candado} días`);
  hallazgos.sort((a, b) => Number(b.grave) - Number(a.grave));
  return r;
}

export function comparar(antes: Revision | undefined, ahora: Revision): { nuevos: Hallazgo[]; siguen: Hallazgo[]; arreglados: Hallazgo[] } {
  const de = (r: Revision | undefined) => new Set(r?.hallazgos.map((h) => h.clave));
  const [viejas, actuales] = [de(antes), de(ahora)];
  // lo que hoy no se ha podido mirar no está arreglado: no se sabe
  const seSabe = (h: Hallazgo) => ahora.paginas > 0 && !ahora.sinMirar.some((x) => (h.clave === "tls-viejo" ? /TLS/ : DE_FUERA.test(h.que) ? /enlaces a otras/ : /^$/).test(x));
  return {
    nuevos: antes ? ahora.hallazgos.filter((h) => !viejas.has(h.clave)) : [],
    siguen: antes ? ahora.hallazgos.filter((h) => viejas.has(h.clave)) : ahora.hallazgos,
    arreglados: (antes?.hallazgos ?? []).filter((h) => !actuales.has(h.clave) && seSabe(h)),
  };
}

/** ¿Han pasado siete días? Sin ninguna hecha, no: la primera la pide Marcos con el botón. */
export function tocaRevisar(fechas: string[], ahora = Date.now()): boolean {
  return fechas.length > 0 && ahora - Math.max(...fechas.map((f) => Date.parse(f))) >= DIAS_ENTRE_REVISIONES * DIA;
}
