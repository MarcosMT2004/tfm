// «Así quedaría tu web» (ronda 14, función 1). Con el nombre de un negocio, a qué se dedica y unas fotos sale la
// portada de su web, para enseñársela antes de que diga que sí. No es un dibujo: usa el mismo diseño que las webs
// nuevas (plantillas/web-nueva/diseno.mjs), así que si dice que sí se convierte en su web, con panel y Guardián.
import { mkdtempSync, readFileSync, cpSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fallosDelPanel } from "../limites-panel.js";
import { crearWeb, todos } from "../nueva-web.js";
import { ESTILOS, pagina, type DatosDeWeb } from "../../plantillas/web-nueva/diseno.mjs";

export interface Sector {
  nombre: string;
  estilo: string;
  dibujo: string;
  color: string;
  apartado: string;
  boton: string;
  /** Un ejemplo de cada cosa, para que la maqueta no salga vacía. El cliente lo cambia por lo suyo. */
  presentacion: string;
  servicios: [nombre: string, precio?: string][];
}

export const SECTORES: Record<string, Sector> = {
  bar: { nombre: "Bar o restaurante", estilo: "calido", dibujo: "platos", color: "#9b2f1f", apartado: "La carta", boton: "Reservar mesa", presentacion: "Cocina de la de siempre, producto de aquí y una mesa para quedarse un rato.", servicios: [["Croquetas de la casa", "8 €"], ["Ensalada de la huerta", "9 €"], ["Arroz del día", "14 €"], ["Carne a la brasa", "16 €"], ["Postre casero", "5 €"], ["Menú de mediodía", "13 €"]] },
  peluqueria: { nombre: "Peluquería o estética", estilo: "fino", dibujo: "ondas", color: "#8a4a5c", apartado: "Tratamientos", boton: "Pedir cita", presentacion: "Un rato para ti, sin prisas y con alguien que te escucha antes de empezar.", servicios: [["Corte y peinado", "22 €"], ["Color", "38 €"], ["Mechas", "55 €"], ["Manicura", "18 €"], ["Limpieza facial", "35 €"]] },
  tienda: { nombre: "Tienda", estilo: "cartel", dibujo: "toldo", color: "#f2b632", apartado: "Qué tenemos", boton: "Escribirnos", presentacion: "La tienda del pueblo de toda la vida, con quien te atiende por tu nombre.", servicios: [["Lo de cada día"], ["Productos de la zona"], ["Encargos"], ["Regalos"]] },
  taller: { nombre: "Taller", estilo: "cartel", dibujo: "ladrillos", color: "#1d4fd7", apartado: "Qué hacemos", boton: "Pedir cita", presentacion: "Te decimos qué le pasa al coche y cuánto cuesta antes de tocar nada.", servicios: [["Revisión y aceite"], ["Frenos y neumáticos"], ["Diagnosis"], ["Preparar la ITV"]] },
  oficio: { nombre: "Reformas y oficios", estilo: "cartel", dibujo: "ladrillos", color: "#e4572e", apartado: "Trabajos", boton: "Pedir presupuesto", presentacion: "Vamos, lo miramos y te damos un precio cerrado. Y lo dejamos limpio.", servicios: [["Reformas de baño y cocina"], ["Electricidad"], ["Fontanería"], ["Pintura"]] },
  alojamiento: { nombre: "Casa rural u hotel", estilo: "calido", dibujo: "tejados", color: "#3f5b3a", apartado: "La casa", boton: "Ver si hay sitio", presentacion: "Una casa tranquila para desconectar, a un paso del monte y del pueblo.", servicios: [["Habitaciones"], ["Cocina y comedor"], ["Patio"], ["Qué ver cerca"]] },
  salud: { nombre: "Clínica o consulta", estilo: "fino", dibujo: "cruces", color: "#1f5f73", apartado: "Consultas", boton: "Pedir cita", presentacion: "Te atendemos con tiempo y te lo explicamos con palabras que se entienden.", servicios: [["Primera visita"], ["Revisión"], ["Tratamientos"], ["Urgencias"]] },
  otro: { nombre: "Otro negocio", estilo: "cartel", dibujo: "toldo", color: "#1f5c4d", apartado: "Qué hacemos", boton: "Contactar", presentacion: "En dos frases: qué haces, para quién y por qué te eligen.", servicios: [["Primer servicio"], ["Segundo servicio"], ["Tercer servicio"]] },
};
export const NOMBRES_ESTILO: Record<string, string> = { cartel: "Directo", calido: "Cálido", fino: "Elegante" };

export interface Maqueta {
  datos: DatosDeWeb;
  diseno: { estilo: string; color: string; dibujo: string };
}

const N = String.raw`\d[\d.]*(?:,\d+)?`;
const EUROS = String.raw`(?:desde\s+)?${N}\s*(?:€|euros?\b)(?:\s*(?:\/|por|el|la)\s*[a-záéíóúñ]+)?`;
/** Con «€» detrás se sabe que es el precio, lo separe lo que lo separe. Pueden ser dos: media y entera. */
const CON_EURO = new RegExp(String.raw`^(.+?)[\s.,:;–—-]+(${EUROS}(?:\s*[\/y-]\s*${EUROS})?|(?:desde\s+)?${N}(?:\s*[\/-]\s*${EUROS}))$`, "i");
/** Sin «€», solo si va separado del nombre («Color - 38») o lleva céntimos («Tabla de quesos 14,50»). */
const SIN_EURO = new RegExp(String.raw`^(.+?)(?:\s*(?:,(?=\s)|(?<!\d),|[:;–—]|\s-|\.{2,})\s*|\s{2,})((?:desde\s+)?${N})$|^(.+?)\s+(\d+[.,]\d{2})$`, "i");

export interface Servicio {
  nombre: string;
  precio?: string;
  apartado?: string;
}

/** Una línea: «Corte de pelo, 15 €», «Margarita 9,50 €», «Quesos … 14,50». Sin precio claro, todo es el nombre. */
function unServicio(linea: string): Servicio {
  const l = linea.replace(/^[•·*–-]\s+/, "").replace(/(\d)['’´](\d\d)(?!\d)/g, "$1,$2");
  const con = l.match(CON_EURO), sin = con ? null : l.match(SIN_EURO);
  const nombre = con?.[1] ?? sin?.[1] ?? sin?.[3], precio = con?.[2] ?? sin?.[2] ?? sin?.[4];
  // «Ribera, 2019» es una añada, no un precio
  if (!nombre || !precio || (sin && /^(19|20)\d\d$/.test(precio))) return { nombre: l };
  return { nombre, precio: con ? precio.replace(/\s*(?:€|euros?\b)/gi, " €").replace(/€\s*\/\s*(?=[a-z])/gi, "€/") : `${precio} €` };
}

/**
 * Lo que se pega en la casilla de servicios: uno por línea, con su precio. Una carta trae además títulos («ENTRANTES»,
 * «Postres:»): no son platos, son el apartado de los que van debajo.
 */
export function leerServicios(texto: string): Servicio[] {
  const lineas = texto.replace(/\r\n?/g, "\n").trim().split("\n").map((l) => l.trim());
  const leidas = lineas.map((l) => (l ? unServicio(l) : undefined));
  const conHuecos = lineas.includes("");
  const puede = (i: number) => {
    const l = lineas[i], s = leidas[i];
    if (!s || s.precio) return false;
    return /:$/.test(l) || (/\p{L}{2}/u.test(l) && l === l.toUpperCase()) || (conHuecos && !lineas[i - 1] && !!leidas[i + 1]?.precio);
  };
  const salida: Servicio[] = [];
  let apartado: string | undefined;
  leidas.forEach((s, i) => {
    if (!s) return;
    // un título lleva algo debajo que no es otro título
    const debajo = leidas.findIndex((x, k) => k > i && !!x);
    if (puede(i) && debajo > 0 && !puede(debajo)) {
      const t = s.nombre.replace(/\s*:$/, "");
      apartado = t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t;
    } else salida.push(apartado ? { ...s, apartado } : s);
  });
  return salida;
}

/** «@casaretama», «instagram.com/casaretama» o la dirección entera, siempre como la dirección entera. */
const instagramDe = (t: string) => {
  const usuario = t.trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "");
  return /^[\w.]{1,30}$/.test(usuario) ? `https://www.instagram.com/${usuario}` : "";
};

/** A dónde lleva el botón: a llamar o, si se pide, a su WhatsApp (que quiere el número con el 34 delante). */
function enlaceDe(telefono: string, whatsapp: boolean): string {
  const n = telefono.replace(/[^\d+]/g, "");
  if (!n) return "";
  return whatsapp ? `https://wa.me/${n.startsWith("+") ? n.slice(1) : n.length === 9 ? `34${n}` : n}` : `tel:${n}`;
}

/** Lo escrito en la pantalla. Lo que se deja en blanco sale con el ejemplo de su sector. */
export function maquetaDe(v: Record<string, string>, fotos: string[] = []): Maqueta {
  const s = SECTORES[v.sector] ?? SECTORES.otro;
  const corto = (k: string, n: number) => (v[k] ?? "").replace(/\r\n?/g, "\n").trim().slice(0, n);
  const servicios = leerServicios(v.servicios ?? "");
  const lugar = corto("lugar", 40), telefono = corto("telefono", 20).replace(/[^\d+ ]/g, "").trim();
  const [portada, ...resto] = fotos;
  return {
    diseno: { estilo: ESTILOS.includes(v.estilo) ? v.estilo : s.estilo, color: /^#[0-9a-f]{6}$/i.test(v.color ?? "") ? v.color : s.color, dibujo: s.dibujo },
    datos: {
      titulo: corto("nombre", 40) || "Tu negocio",
      lema: corto("frase", 90) || [s === SECTORES.otro ? "" : s.nombre.replace(/ (o|u) .*/, ""), lugar && `en ${lugar}`].filter(Boolean).join(" "),
      presentacion: corto("presentacion", 600) || s.presentacion,
      foto: portada,
      servicios_titulo: s.apartado,
      servicios: servicios.length ? servicios : s.servicios.map(([nombre, precio]) => ({ nombre, ...(precio ? { precio } : {}) })),
      galeria: resto.map((foto) => ({ foto, alt: "" })),
      direccion: corto("direccion", 120) || lugar,
      horario: corto("horario", 200),
      telefono,
      boton: s.boton,
      enlace_contacto: enlaceDe(telefono, !!v.whatsapp),
      instagram: instagramDe(v.instagram ?? ""),
    },
  };
}

const RAIZ = join("plantillas", "web-nueva");
/** El CSS con las letras dentro: la maqueta es un solo archivo que se abre en cualquier sitio, sin internet. */
const estilosDentro = (raiz = RAIZ): string => readFileSync(join(raiz, "css", "estilo.css"), "utf-8").replace(/url\(\/fuentes\/([\w-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(join(raiz, "fuentes", f)).toString("base64")})`);

export const htmlDeLaMaqueta = (m: Maqueta, boceto = "Boceto. Los textos, los precios y las fotos se cambian por los tuyos."): string => pagina(m.datos, { ...m.diseno, boceto, estilos: estilosDentro() });

/**
 * «Ha dicho que sí»: la maqueta, convertida en su web, con el panel y el Guardián puestos (nueva-web.ts). Se hace
 * aparte y solo se deja en su sitio si todo cabe en su panel: si no, el cliente no podría guardar nada.
 */
export function crearDesdeMaqueta(m: Maqueta, fotos: Buffer[], carpeta: string, raiz = "."): string[] {
  const aparte = mkdtempSync(join(tmpdir(), "web-"));
  try {
    crearWeb(m.datos.titulo, aparte, raiz);
    const deSerie = JSON.parse(readFileSync(join(aparte, "datos/inicio.json"), "utf-8"));
    const rutas = fotos.map((f, i) => {
      writeFileSync(join(aparte, "img/subidas", `foto-${i + 1}.jpg`), f);
      return `/img/subidas/foto-${i + 1}.jpg`;
    });
    const datos = {
      ...m.datos,
      foto: rutas[0] ?? deSerie.foto,
      foto_alt: `${m.datos.titulo}, ${m.datos.lema}`.replace(/, $/, "").slice(0, 120),
      galeria: rutas.slice(1).map((foto) => ({ foto, alt: "" })),
      enlace_contacto: m.datos.enlace_contacto || deSerie.enlace_contacto,
    };
    writeFileSync(join(aparte, "datos/inicio.json"), JSON.stringify(datos, null, 2) + "\n");
    writeFileSync(join(aparte, "diseno.json"), JSON.stringify({ ...m.diseno, web: "" }, null, 2) + "\n");
    // en el panel la lista se llama como en la web: «La carta», no «Servicios»
    const panel = join(aparte, ".pages.yml");
    writeFileSync(panel, readFileSync(panel, "utf-8").replace("label: Servicios\n", `label: ${m.datos.servicios_titulo}\n`));
    const fallos = fallosDelPanel(aparte, ".pages.yml");
    if (fallos.length) throw new Error(`Esto no cabe en su panel. ${fallos.slice(0, 5).map((f) => f.replace(/^Portada › /, "")).join(". ")}${fallos.length > 5 ? `. Y ${fallos.length - 5} más` : ""}`);
    cpSync(aparte, carpeta, { recursive: true });
    return todos(carpeta);
  } finally {
    rmSync(aparte, { recursive: true, force: true });
  }
}
