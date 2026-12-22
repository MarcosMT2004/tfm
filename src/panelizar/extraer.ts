// Ronda 10, función 1: ponerle panel a una web de HTML que no lo tiene. Busca en las páginas lo que cambiaría su
// dueño (títulos, textos, fotos, teléfonos y las listas de tarjetas), lo pasa a datos y deja en su sitio una marca
// «{{…}}». Con los datos sin tocar, la web tiene que salir igual que era: lo que no se puede pasar sin cambiar el
// aspecto se queda en el código y se apunta en `fijos`.
import { posix } from "node:path";
import { aHtml, pintar } from "../../plantillas/con-panel/build.mjs";
import { arbol, descifrar, igualesParaElNavegador, type Nodo } from "./html.js";

export type Datos = { [k: string]: string | Datos | Datos[] };
interface Campo {
  name: string;
  label: string;
  type: "string" | "text" | "image" | "object";
  required?: boolean;
  hidden?: boolean;
  description?: string;
  options?: { maxlength: number };
  list?: { collapsible: { collapsed: boolean; summary: string } };
  fields?: Campo[];
}
export interface ConPanel {
  plantillas: Map<string, string>;
  datos: Record<string, Datos>;
  general: Datos;
  panel: { media: { input: string; output: string }; content: any[]; settings: { content: { merge: boolean } } };
  fijos: { pagina: string; texto: string }[];
  sinTocar: string[]; // páginas que no se han podido convertir sin cambiar algo
}

const EN_LINEA = /^(a|abbr|b|br|cite|code|em|i|mark|q|small|span|strong|sub|sup|time|u|wbr)$/;
/** El menú, los formularios y el código no los cambia el cliente. */
const NO_TOCAR = /^(nav|form|script|style|svg|noscript|template|iframe|video|audio|picture|canvas|pre|select|button|object|math|dialog)$/;
const hayLetras = (t: string) => /[\p{L}\p{N}]/u.test(t);
const junta = (t: string) => t.replace(/[ \t\r\n]+/g, " ").trim();
export const clave = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 28).replace(/_+$/, "");
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** El HTML de un párrafo, como lo escribiría el cliente. Si al volver a HTML se pierde algo, no vale
 * (undefined): por eso <b> e <i> no cuentan, que el diseño puede tratarlos distinto que <strong> y <em>. */
export function aTexto(html: string): string | undefined {
  const conMarcas = junta(html)
      .replace(/\s*<br\s*\/?>\s*/gi, "\n")
      .replace(/<strong>([^<*]+)<\/strong>/gi, "**$1**")
      .replace(/<em>([^<*]+)<\/em>/gi, "*$1*")
      .replace(/<a href="([^"\s()]+)">([^<[\]]+)<\/a>/gi, "[$2]($1)");
  if (/<[a-z/!]/i.test(conMarcas)) return undefined; // queda algo que el panel no sabe escribir
  const t = descifrar(conMarcas);
  const igual = (h: string) => descifrar(junta(h)).replace(/\s*<br\s*\/?>\s*/gi, "<br>");
  return igual(aHtml(t)) === igual(html) ? t : undefined;
}

/** Cómo se llama un campo: por lo que dice su clase o, si no, por lo que es. */
function nombreDe(n: Nodo): string {
  const c = `${n.atributos.class ?? ""} ${n.atributos.itemprop ?? ""}`.toLowerCase();
  for (const [r, nombre] of [[/preci|price|tarifa/, "precio"], [/fecha|date/, "fecha"], [/horario|hours/, "horario"], [/autor|author/, "autor"], [/cargo|role|puesto/, "cargo"], [/nombre|\bname/, "nombre"], [/lema|tagline|subtit|lead/, "subtitulo"]] as const) if (r.test(c)) return nombre;
  if (/^h[1-6]$|^(strong|b|dt|summary)$/.test(n.tag)) return "titulo";
  if (n.tag === "time") return "fecha";
  if (n.tag === "figcaption") return "pie_de_foto";
  if (n.tag === "a") return /btn|bot[oó]n|button|cta/.test(c) || /^(tel|mailto|sms):|wa\.me/.test(n.atributos.href ?? "") ? "boton" : "enlace";
  return "texto";
}
const ETIQUETAS: Record<string, string> = { titulo: "Título", pie_de_foto: "Pie de foto", boton: "Botón", boton_enlace: "A dónde lleva el botón", enlace_enlace: "A dónde lleva el enlace", foto_descripcion: "Qué se ve en la foto", foto_grande: "Foto en grande", descripcion: "Descripción", subtitulo: "Subtítulo", lista: "Lista" };
const etiqueta = (k: string) => {
  const [, base, n] = k.match(/^(.*?)(?:_(\d+))?$/)!;
  return `${ETIQUETAS[base] ?? mayuscula(base.replace(/_/g, " "))}${n ? ` ${n}` : ""}`;
};

// En una fila de tarjetas iguales suele cambiar algo del diseño: el icono, las medidas de la foto, un retardo. Eso va
// en un campo oculto («_1»). Lo que une unas partes de la página con otras (id, «#ventana2») no puede repetirse: con
// eso distinto, no es una lista.
const ATRIBUTO = /(\s(?!id=|for=|name=|aria-controls=|aria-labelledby=|data-bs-target=|data-target=|href=["']#)[\w:-]+=)("[^"]*"|'[^']*')/gi;
/** Una lista de dentro se queda como está: sus marcas son de otro nivel. */
const porNiveles = (t: string) => t.split(/(\{\{#(\w+)\}\}[\s\S]*\{\{\/\2\}\})/).filter((_, i) => i % 3 !== 2);
const conMarca = (v: string) => v.includes("{{");
const forma = (t: string) => porNiveles(t).map((p, i) => (i % 2 ? p : p.replace(ATRIBUTO, (todo, a, v) => (conMarca(v) ? todo : a)))).join("\0");

/** «titulo» y «subtitulo» en dos cajas iguales no son una fila de tarjetas: tienen que compartir alguna clase. */
const mismaClase = (a: Nodo, b: Nodo) => {
  const de = (n: Nodo) => (n.atributos.class ?? "").split(/\s+/).filter(Boolean);
  return !de(a).length ? !de(b).length : de(a).some((c) => de(b).includes(c));
};

function conLoDelDiseno(fila: Trozo[]): string {
  const valores = fila.map((t) => porNiveles(t.plantilla).flatMap((p, i) => (i % 2 ? [] : [...p.matchAll(ATRIBUTO)].map((m) => m[2]))));
  let n = 0;
  let oculto = 0;
  return porNiveles(fila[0].plantilla)
    .map((p, i) =>
      i % 2
        ? p
        : p.replace(ATRIBUTO, (todo, a) => {
            const de = valores.map((v) => v[n]);
            n++;
            if (de.every((v) => v === de[0])) return todo;
            const k = `_${++oculto}`;
            fila.forEach((t, j) => (t.datos[k] = descifrar(de[j].slice(1, -1))));
            return `${a}"{{~${k}}}"`;
          }),
    )
    .join("");
}

/** Un trozo ya convertido: lo que queda en la página y lo que pasa a datos. */
interface Trozo {
  plantilla: string;
  datos: Datos;
  largos: Set<string>; // campos con saltos de línea o de más de 90 letras: caja grande
}

class Lector {
  fijos: string[] = [];
  enCabecera = false;
  constructor(private html: string, private pagina: string) {}

  private libre(datos: Datos, k: string): string {
    let n = 1;
    while ((n === 1 ? k : `${k}_${n}`) in datos) n++;
    return n === 1 ? k : `${k}_${n}`;
  }

  /** Convierte lo que hay dentro de un nodo. `camino`: lo que va delante de cada nombre («contacto.»). */
  dentro(n: Nodo, camino: string, t: Trozo): string {
    let salida = "";
    let i = n.dentro;
    const hijos = n.hijos;
    for (let k = 0; k < hijos.length; k++) {
      const h = hijos[k];
      this.suelto(this.html.slice(i, h.inicio));
      salida += this.html.slice(i, h.inicio);
      const lista = this.lista(hijos, k);
      if (lista) {
        const nombre = this.libre(t.datos, "lista");
        t.datos[nombre] = lista.elementos;
        salida += `{{#${camino}${nombre}}}${lista.plantilla}{{|}}${lista.separador}{{/${camino}${nombre}}}`;
        k += lista.elementos.length - 1;
      } else salida += this.nodo(h, camino, t);
      i = hijos[k].fin;
    }
    this.suelto(this.html.slice(i, n.finDentro));
    return salida + this.html.slice(i, n.finDentro);
  }

  /** El texto que está directamente en el nodo, sin el de sus hijos. */
  private sinHijos(n: Nodo): string {
    let [salida, i] = ["", n.dentro];
    for (const h of n.hijos) {
      salida += this.html.slice(i, h.inicio);
      i = h.fin;
    }
    return (salida + this.html.slice(i, n.finDentro)).replace(/<!--[\s\S]*?-->/g, "");
  }

  private suelto(t: string) {
    const x = junta(descifrar(t.replace(/<!--[\s\S]*?-->/g, "")));
    if (hayLetras(x)) this.fijos.push(x);
  }

  /** ¿Empieza aquí una fila de elementos iguales? Lo son si, quitando los datos, queda exactamente el mismo HTML. */
  private lista(hijos: Nodo[], desde: number): { plantilla: string; separador: string; elementos: Datos[] } | undefined {
    const primero = hijos[desde];
    if (hijos[desde + 1]?.tag !== primero.tag || EN_LINEA.test(primero.tag) && primero.tag !== "a" || NO_TOCAR.test(primero.tag) || primero.tag === "br") return undefined;
    const uno = (h: Nodo) => {
      const antes = this.fijos.length;
      const t: Trozo = { plantilla: "", datos: {}, largos: new Set() };
      t.plantilla = this.nodo(h, "", t);
      this.fijos.length = antes;
      return t;
    };
    const base = uno(primero);
    if (!Object.keys(base.datos).length) return undefined;
    // dos párrafos o dos títulos seguidos no son una lista de cosas: es texto corrido
    if (/^(p|h[1-6])$/.test(primero.tag)) return undefined;
    const fila = [base];
    let separador: string | undefined;
    for (let k = desde + 1; k < hijos.length && hijos[k].tag === primero.tag; k++) {
      const entre = this.html.slice(hijos[k - 1].fin, hijos[k].inicio);
      if (/\S/.test(entre) || (separador !== undefined && junta(entre) !== junta(separador))) break;
      const otro = uno(hijos[k]);
      if (forma(otro.plantilla) !== forma(base.plantilla) || !mismaClase(primero, hijos[k])) break;
      separador ??= entre;
      fila.push(otro);
    }
    if (fila.length < 2) return undefined;
    return { plantilla: conLoDelDiseno(fila), separador: separador!, elementos: fila.map((t) => t.datos) };
  }

  private nodo(n: Nodo, camino: string, t: Trozo): string {
    const abre = this.html.slice(n.inicio, n.dentro);
    const cierra = this.html.slice(n.finDentro, n.fin);
    const dentro = this.html.slice(n.dentro, n.finDentro);
    const tal = abre + dentro + cierra;
    if (n.tag === "img") return this.foto(n, abre, camino, t);
    // «Saltar al contenido», «Volver» y el nombre de la web son parte del menú
    if (n.tag === "a" && (/^#/.test(n.atributos.href ?? "") || (this.enCabecera && !/^(https?|tel|mailto):|btn|button|boton/i.test(`${n.atributos.href} ${n.atributos.class}`)))) return tal;
    if (NO_TOCAR.test(n.tag) || n.atributos["aria-hidden"] === "true" || "data-panel-no" in n.atributos) return tal;
    const poner = (nombre: string, valor: string, marca = "") => {
      const k = this.libre(t.datos, nombre);
      t.datos[k] = valor;
      return `{{${marca}${camino}${k}}}`;
    };
    // «<li><b>Gazpacho</b><span>6 €</span></li>»: sin texto suelto, cada cosa es un campo
    const cajita = !/^(p|h[1-6]|a|figcaption|blockquote)$/.test(n.tag) && n.hijos.length > 0 && !hayLetras(descifrar(this.sinHijos(n)));
    if (!cajita && n.hijos.every((h) => soloLinea(h)) && hayLetras(descifrar(dentro.replace(/<[^>]*>/g, "")))) {
      const nombre = nombreDe(n);
      // un botón de llamar, de correo o que lleva a otra web: también se puede cambiar a dónde va
      const lleva = n.tag === "a" ? n.atributos.href : undefined;
      const [, blanco, texto, blanco2] = dentro.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
      const valor = aTexto(texto);
      const formato = /<|\*|\[/.test(texto) || valor?.includes("\n");
      let salida: string;
      if (valor !== undefined) salida = blanco + poner(nombre, valor, formato ? "&" : "") + blanco2;
      else salida = this.porTrozos(n, nombre, poner);
      if (lleva && /^(tel:|mailto:|sms:|https?:)/i.test(lleva) && !/["']/.test(lleva)) {
        const k = poner(`${nombre}_enlace`, lleva, "@");
        return abre.replace(/(\shref\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+)/i, (_, a) => `${a}"${k}"`) + salida + cierra;
      }
      return abre + salida + cierra;
    }
    // la foto pequeña que abre la grande: las dos se cambian desde el panel
    const grande = n.tag === "a" && /^[^:?#]+\.(jpe?g|png|webp|avif)$/i.test(n.atributos.href ?? "") ? this.ruta(n.atributos.href) : undefined;
    if (grande) {
      const k = this.libre(t.datos, "foto_grande");
      t.datos[k] = grande.desdeRaiz;
      return abre.replace(/(\shref\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+)/i, (_, a) => `${a}"${grande.fija}{{${camino}${k}}}"`) + this.dentro(n, camino, t) + cierra;
    }
    return abre + this.dentro(n, camino, t) + cierra;
  }

  /** «Se lee <span class="rojo">en papel</span>»: cada trozo, un campo. Con más de cuatro no se entendería. */
  private porTrozos(n: Nodo, nombre: string, poner: (n: string, v: string) => string): string {
    const dentro = this.html.slice(n.dentro, n.finDentro);
    const partes = dentro.split(/(<!--[\s\S]*?-->|<[^>]*>)/);
    const con = partes.filter((p, i) => i % 2 === 0 && hayLetras(descifrar(p)));
    if (con.length > 4 || n.hijos.some(function dentroSvg(h: Nodo): boolean { return NO_TOCAR.test(h.tag) && h.tag !== "svg" || h.hijos.some(dentroSvg); })) {
      this.suelto(dentro.replace(/<[^>]*>/g, " "));
      return dentro;
    }
    let svg = 0; // el texto de dentro de un dibujo no es para el cliente
    return partes
      .map((p, i) => {
        if (i % 2) {
          if (/^<svg/i.test(p)) svg++;
          if (/^<\/svg/i.test(p)) svg--;
          return p;
        }
        if (svg || !hayLetras(descifrar(p))) return p;
        const [, a, texto, b] = p.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
        return a + poner(nombre, junta(descifrar(texto))) + b;
      })
      .join("");
  }

  /** «../img/a.jpg» → lo que va fijo («../») y la ruta desde la raíz («img/a.jpg»), que es la que guarda el panel. */
  private ruta(src: string): { fija: string; desdeRaiz: string } | undefined {
    const carpeta = posix.dirname(this.pagina);
    const subir = posix.relative(carpeta, ".");
    const fija = src.startsWith("/") ? "/" : subir ? `${subir}/` : "";
    const desdeRaiz = src.startsWith("/") ? src.slice(1) : posix.join(carpeta, src);
    // solo si se puede volver a escribir igual
    return desdeRaiz.startsWith("..") || `${fija}${desdeRaiz}` !== src || src.includes("%") ? undefined : { fija, desdeRaiz };
  }

  private foto(n: Nodo, abre: string, camino: string, t: Trozo): string {
    const src = n.atributos.src ?? "";
    // con srcset, cambiar solo src no cambia la foto que se ve
    // alt="" quiere decir «adorno», y el logo no lo cambia el cliente
    if (n.atributos.alt === "" || /logo|icon/i.test(src)) return abre;
    if (!src || /^(https?:|data:|\/\/)/i.test(src) || n.atributos.srcset || !/\.(jpe?g|png|webp|avif|gif)$/i.test(src)) return abre;
    const r = this.ruta(src);
    if (!r) return abre;
    const { fija, desdeRaiz } = r;
    const k = this.libre(t.datos, "foto");
    t.datos[k] = desdeRaiz;
    let salida = abre.replace(/(\ssrc\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+)/i, (_, a) => `${a}"${fija}{{${camino}${k}}}"`);
    if ("alt" in n.atributos) {
      t.datos[`${k}_descripcion`] = n.atributos.alt;
      salida = salida.replace(/(\salt)(\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?(?=[\s/>])/i, (_, a) => `${a}="{{${camino}${k}_descripcion}}"`);
    }
    return salida;
  }
}

const soloLinea = (n: Nodo): boolean => (EN_LINEA.test(n.tag) || n.tag === "svg") && n.hijos.every(soloLinea);

/** Los apartados de una página: cabecera, secciones y pie. Baja por los «div» que solo envuelven. */
function apartados(cuerpo: Nodo): Nodo[] {
  const util = (h: Nodo) => !NO_TOCAR.test(h.tag) && h.tag !== "link";
  let n = cuerpo;
  for (;;) {
    const hs = n.hijos.filter(util);
    if (hs.length === 1 && hs[0].hijos.filter(util).length > 0 && /^(div|main)$/.test(hs[0].tag) && hs[0].hijos.some((h) => /^(section|article|header|footer|main)$/.test(h.tag))) n = hs[0];
    else break;
  }
  return n.hijos.flatMap((h) => (/^(main|div)$/.test(h.tag) && h.hijos.filter((x) => /^(section|article|header|footer|main)$/.test(x.tag)).length > 1 ? h.hijos : [h]));
}

const buscarNodo = (n: Nodo, f: (n: Nodo) => boolean): Nodo | undefined => (f(n) ? n : n.hijos.reduce<Nodo | undefined>((r, h) => r ?? buscarNodo(h, f), undefined));

/** El nombre de un apartado para los datos y, con sus tildes, para el panel. */
function nombreApartado(n: Nodo, html: string, primero: boolean): [clave: string, rotulo: string] {
  if (n.tag === "footer") return ["pie", "Pie de página"];
  if (n.tag === "header") return primero ? ["portada", "Portada"] : ["cabecera", "Cabecera"];
  const titulo = buscarNodo(n, (x) => /^h[1-3]$/.test(x.tag));
  // hay títulos con cada letra en su etiqueta, para animarlas: se quitan las etiquetas sin dejar huecos
  const texto = titulo ? junta(descifrar(html.slice(titulo.dentro, titulo.finDentro).replace(/<br[^>]*>/g, " ").replace(/<[^>]*>/g, ""))) : "";
  const rotulo = texto.length > 45 ? `${texto.slice(0, 42)}…` : texto;
  const id = clave(n.atributos.id ?? "");
  if (id) return [id, rotulo || mayuscula(id.replace(/_/g, " "))];
  if (n.tag === "main") return ["principal", "Lo principal"];
  return [clave(texto) || "apartado", rotulo || "Apartado"];
}

function unaPagina(ruta: string, html: string, rotulos: Map<string, string>): { plantilla: string; datos: Datos; fijos: string[] } {
  if (html.includes("{{")) return { plantilla: html, datos: {}, fijos: ["La página ya usa «{{» y no se ha tocado"] };
  const raiz = arbol(html);
  const lector = new Lector(html, ruta);
  const datos: Datos = {};
  const cambios: [number, number, string][] = [];
  const google: Datos = {};
  const titulo = buscarNodo(raiz, (n) => n.tag === "title");
  if (titulo) {
    google.titulo = junta(descifrar(html.slice(titulo.dentro, titulo.finDentro)));
    cambios.push([titulo.dentro, titulo.finDentro, "{{google.titulo}}"]);
  }
  const meta = buscarNodo(raiz, (n) => n.tag === "meta" && n.atributos.name === "description" && !!n.atributos.content);
  if (meta) {
    google.descripcion = junta(meta.atributos.content);
    cambios.push([meta.inicio, meta.dentro, html.slice(meta.inicio, meta.dentro).replace(/(\scontent\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+)/i, (_, a) => `${a}"{{google.descripcion}}"`)]);
  }
  if (Object.keys(google).length) datos.google = google;
  const cuerpo = buscarNodo(raiz, (n) => n.tag === "body") ?? raiz;
  let primero = true;
  for (const a of apartados(cuerpo)) {
    if (NO_TOCAR.test(a.tag)) continue;
    let [nombre, rotulo] = nombreApartado(a, html, primero);
    for (let i = 2; nombre in datos || nombre === "general"; i++) nombre = `${nombre.replace(/_\d+$/, "")}_${i}`;
    const t: Trozo = { plantilla: "", datos: {}, largos: new Set() };
    // se convierte como si fuera el único hijo de una caja, para que valga cualquier etiqueta (también una foto suelta)
    const caja: Nodo = { tag: "", atributos: {}, inicio: a.inicio, dentro: a.inicio, finDentro: a.fin, fin: a.fin, hijos: [a] };
    lector.enCabecera = a.tag === "header" || /\b(nav|navbar|menu|header)\b/i.test(a.atributos.class ?? "");
    const plantilla = lector.dentro(caja, `${nombre}.`, t);
    if (!Object.keys(t.datos).length) continue;
    primero = false;
    datos[nombre] = t.datos;
    rotulos.set(`${ruta} ${nombre}`, rotulo);
    cambios.push([a.inicio, a.fin, plantilla]);
  }
  let plantilla = "";
  let i = 0;
  for (const [de, a, texto] of cambios.sort((x, y) => x[0] - y[0])) {
    if (de < i) continue; // un título dentro de algo ya cambiado: no pasa en HTML normal
    plantilla += html.slice(i, de) + texto;
    i = a;
  }
  return { plantilla: plantilla + html.slice(i), datos, fijos: lector.fijos };
}

const LIMITE = (n: number) => Math.max(40, Math.ceil((n * 1.6) / 10) * 10);

/** Los campos del panel a partir de los datos. En una lista cuentan todos sus elementos. */
function campos(muestras: Datos[]): Campo[] {
  return Object.keys(muestras[0]).map((k): Campo => {
    const vs = muestras.map((m) => m[k]).filter((v) => v !== undefined);
    if (k.startsWith("_")) return { name: k, label: "Del diseño", type: "string", hidden: true };
    const base = { name: k, label: etiqueta(k) };
    if (Array.isArray(vs[0])) {
      const fields = campos((vs as Datos[][]).flat());
      const resumen = fields.find((f) => f.type !== "image" && f.type !== "object" && !f.hidden) ?? fields[0];
      return { ...base, type: "object", list: { collapsible: { collapsed: true, summary: `{${resumen.name}}` } }, fields };
    }
    if (typeof vs[0] === "object") return { ...base, type: "object", fields: campos(vs as Datos[]) };
    const textos = vs as string[];
    if (/^foto(_grande)?(_\d+)?$/.test(k)) return { ...base, type: "image", required: true };
    const largo = Math.max(...textos.map((t) => t.length));
    const conFormato = textos.some((t) => /\*\*|\n|\]\(/.test(t));
    if (/_enlace(_\d+)?$/.test(k)) return { ...base, type: "string", description: "Una dirección (https://…), un teléfono (tel:+34…) o un correo (mailto:…)" };
    if (largo > 90 || conFormato) return { ...base, type: "text", options: { maxlength: LIMITE(largo) }, ...(conFormato ? { description: "**negrita** · [texto](enlace)" } : {}) };
    // si algún elemento de la lista lo tiene vacío, no es obligatorio
    return { ...base, type: "string", ...(textos.every((t) => t) && !/descripcion/.test(k) ? { required: true } : {}), options: { maxlength: LIMITE(largo) } };
  });
}

const nombreDato = (ruta: string) => ruta.replace(/\.html?$/, "").replace(/\//g, "-");

export function panelizar(paginas: Map<string, string>): ConPanel {
  const rotulos = new Map<string, string>();
  const hechas = new Map([...paginas].map(([ruta, html]) => [ruta, unaPagina(ruta, html, rotulos)]));
  // lo que se repite igual en varias páginas (el pie, la dirección) pasa a «general» y se cambia una sola vez
  const general: Datos = {};
  const veces = new Map<string, string[]>();
  for (const [ruta, h] of hechas) for (const [k, v] of Object.entries(h.datos)) if (k !== "google") veces.set(`${k}\0${JSON.stringify(v)}`, [...(veces.get(`${k}\0${JSON.stringify(v)}`) ?? []), ruta]);
  for (const [quien, rutas] of [...veces].sort((a, b) => b[1].length - a[1].length)) {
    const k = quien.split("\0")[0];
    if (rutas.length < 2 || k in general) continue;
    general[k] = hechas.get(rutas[0])!.datos[k];
    rotulos.set(`general.html ${k}`, rotulos.get(`${rutas[0]} ${k}`)!);
    for (const r of rutas) {
      const h = hechas.get(r)!;
      delete h.datos[k];
      // solo las marcas de fuera de las listas llevan el nombre del apartado delante
      h.plantilla = h.plantilla.replaceAll(new RegExp(`\\{\\{([#&@/]?)${k}\\.`, "g"), (_, m) => `{{${m}general.${k}.`);
    }
  }
  // la prueba de que no se ha cambiado nada: si una página no sale igual, se deja entera como estaba
  const sinTocar: string[] = [];
  for (const [ruta, h] of hechas)
    if (!igualesParaElNavegador(paginas.get(ruta)!, pintar(h.plantilla, { ...h.datos, general }))) {
      hechas.set(ruta, { plantilla: paginas.get(ruta)!, datos: {}, fijos: [] });
      sinTocar.push(ruta);
    }
  const apartado = (ruta: string, d: Datos) => campos([d]).map((f) => ({ ...f, label: f.name === "google" ? "En Google" : (rotulos.get(`${ruta} ${f.name}`) ?? f.label) }));
  const titulo = (ruta: string) => (/^index\.html?$/.test(ruta) ? "Portada" : mayuscula(nombreDato(ruta).replace(/-index$/, "").replace(/[-_]+/g, " ")));
  const entrada = (ruta: string, label: string, d: Datos) => ({ name: clave(nombreDato(ruta)), label, path: `datos/${nombreDato(ruta)}.json`, type: "file", format: "json", fields: apartado(ruta, d) });
  const content = [...hechas].filter(([, h]) => Object.keys(h.datos).length).map(([ruta, h]) => entrada(ruta, titulo(ruta), h.datos));
  if (Object.keys(general).length) content.push(entrada("general.html", "En todas las páginas", general));
  const fotos: string[] = [];
  JSON.stringify([general, ...[...hechas.values()].map((h) => h.datos)], (k, v) => (/^foto(_grande)?(_\d+)?$/.test(k) && typeof v === "string" && fotos.push(v), v));
  const cuenta = new Map<string, number>();
  for (const f of fotos) cuenta.set(f.split("/")[0], (cuenta.get(f.split("/")[0]) ?? 0) + (f.includes("/") ? 1 : 0));
  const media = [...cuenta].sort((a, b) => b[1] - a[1]).find(([, n]) => n)?.[0] ?? "img";
  return {
    plantillas: new Map([...hechas].map(([r, h]) => [r, h.plantilla])),
    datos: Object.fromEntries([...hechas].map(([r, h]) => [r, h.datos])),
    general,
    panel: { media: { input: media, output: media }, content, settings: { content: { merge: true } } },
    sinTocar,
    fijos: [...hechas].flatMap(([pagina, h]) => h.fijos.map((texto) => ({ pagina, texto }))),
  };
}
