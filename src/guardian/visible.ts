// Idea 1 de la tercera ronda: «¿se ve el cambio?». El cliente guarda, la web se publica sin ningún error…
// y su cambio no sale: una fecha de mañana (Hugo y Jekyll no publican lo que tiene fecha futura), una
// entrada marcada como borrador, una portada que solo enseña las últimas… Ni el panel ni el detector lo
// ven, porque no falla nada.
//
// La comprobación: lo que escribió el cliente tiene que aparecer en alguna página de la web generada.
// Solo se mira cuando el texto antiguo SÍ se veía (si la web nunca enseñó ese campo, no es un fallo), o,
// en una entrada nueva, cuando sus hermanas sí salen. Así no hay falsas alarmas por campos ocultos.
// No frena: avisa y explica la causa más probable.
import type { Aviso } from "./comprobaciones.js";

/** Lo que se busca en la web: el principio del texto, sin marcas de Markdown ni HTML. */
export function fragmento(texto: string): string {
  return texto
    .replace(/<(?=[a-z/!?])[^>]+>/gi, " ") // etiquetas HTML («5 < 6» no lo es)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // [texto](enlace) y fotos
    .replace(/[#*_`>~|]/g, " ") // marcas de Markdown
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40)
    .trim();
}

// comillas y apóstrofos «bonitos» (“ ” ‘ ’ « ») cuentan como los normales: muchos generadores los cambian
// y las marcas de Markdown se quitan de los dos lados: «Menú* (*laborables)» se publica con sus asteriscos
const normal = (t: string) => t.replace(/[#*_`>~|]/g, " ").replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").toLowerCase();
const seVe = (texto: string, enLaWeb: string) => normal(enLaWeb).includes(normal(fragmento(texto)));
const fechaCorta = (d: Date) => `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;

const CLAVES_FECHA = /^(date|fecha|pubDate|publishDate|published|publicado|datePublished)$/i;
const CLAVES_BORRADOR = /^(draft|borrador|hidden|oculto|published|publicado)$/i;

/** La causa más probable de que una entrada no salga, mirando sus datos. */
export function porQueNoSeVe(datos: Record<string, any>, ahora: Date): string {
  for (const [k, v] of Object.entries(datos ?? {})) {
    // «published: false» o «draft: true»
    if (CLAVES_BORRADOR.test(k) && typeof v === "boolean" && (/^(published|publicado)$/i.test(k) ? v === false : v === true))
      return "la entrada está marcada como borrador u oculta";
  }
  for (const [k, v] of Object.entries(datos ?? {})) {
    if (!CLAVES_FECHA.test(k) || (typeof v !== "string" && !(v instanceof Date))) continue;
    const f = v instanceof Date ? v : new Date(v);
    if (!isNaN(f.getTime()) && f.getTime() > ahora.getTime())
      return `tiene fecha ${fechaCorta(f)}, en el futuro: muchas webs no enseñan lo que tiene fecha futura hasta ese día`;
  }
  return "la web no lo enseña en ninguna página (puede que la portada solo enseñe las últimas, o que esa sección no se muestre)";
}

export interface EntradaVisibilidad {
  cambios: { etiqueta: string; archivo: string; antes: any; despues: any }[];
  textoAntes: string; // todo el texto visible de la web publicada
  textoDespues: string; // todo el texto visible de la web con el cambio
  datos: Record<string, Record<string, any>>; // datos de cada archivo cambiado, en la versión nueva
  hermanas?: Record<string, string[]>; // para entradas nuevas: textos de las otras entradas de su colección
  datosAntes?: Record<string, Record<string, any>>; // datos de cada archivo cambiado, en la versión publicada
  htmlDespues?: string; // el HTML de la web con el cambio: hay textos que solo van en atributos (la descripción de una foto)
  ahora: Date;
}

/** Los textos que la página lleva sin enseñarlos en el cuerpo: título de la pestaña, descripción para Google, texto de una foto. */
export function textosDeAtributos(html: string): string {
  const trozos = [...html.matchAll(/<title[^>]*>([^<]*)<|\s(?:alt|title|content|aria-label|placeholder)="([^"]*)"/gi)].map((m) => m[1] ?? m[2]);
  return trozos.join(" · ").replace(/&(?:quot|#34);/g, '"').replace(/&(?:#39|#x27|apos);/gi, "'").replace(/&amp;/g, "&");
}

const MINIMO = 6; // textos más cortos («Hola», «12») aparecen por casualidad: no dicen nada

export function avisosDeVisibilidad(e: EntradaVisibilidad): Aviso[] {
  const avisos: Aviso[] = [];
  const nuevasVistas = new Set<string>();
  const enAtributos = textosDeAtributos(e.htmlDespues ?? "");
  // 1. Campos que ya existían: el texto antiguo se veía y el nuevo no.
  for (const c of e.cambios) {
    if (typeof c.despues !== "string" || fragmento(c.despues).length < MINIMO) continue;
    if (c.antes === undefined) continue; // entrada nueva: se mira abajo, entera
    if (typeof c.antes !== "string" || fragmento(c.antes).length < MINIMO || !seVe(c.antes, e.textoAntes)) continue;
    if (seVe(c.despues, e.textoDespues) || seVe(c.despues, enAtributos)) continue;
    if (seVe(c.antes, e.textoDespues)) continue; // el viejo sigue ahí: lo ponía otro campo, y este la web no lo enseñaba
    if (e.cambios.some((x) => x !== c && x.archivo === c.archivo && x.antes === c.despues)) continue; // ha cambiado de sitio en una lista (ronda 12)
    avisos.push({
      grave: false,
      donde: c.etiqueta,
      que: `el cambio se publica, pero no aparece en la web: ${porQueNoSeVe(e.datos[c.archivo], e.ahora)}`,
      hacer: "revisa la fecha o si está marcado como borrador; si es a propósito, no hace falta nada",
    });
  }
  // 2. Entradas nuevas: ninguno de sus textos sale, y los de sus hermanas sí salían.
  for (const c of e.cambios) {
    if (c.antes !== undefined || typeof c.despues !== "string" || fragmento(c.despues).length < MINIMO) continue;
    if (seVe(c.despues, e.textoDespues)) nuevasVistas.add(c.archivo);
  }
  const nuevas = [...new Set(e.cambios.filter((c) => c.antes === undefined && typeof c.despues === "string" && fragmento(c.despues).length >= MINIMO).map((c) => c.archivo))];
  for (const archivo of nuevas) {
    if (nuevasVistas.has(archivo)) continue;
    const hermanasSeVen = (e.hermanas?.[archivo] ?? []).some((t) => fragmento(t).length >= MINIMO && seVe(t, e.textoAntes));
    if (!hermanasSeVen) continue;
    const donde = e.cambios.find((c) => c.archivo === archivo)!.etiqueta.split(" › ")[0];
    avisos.push({
      grave: false,
      donde,
      que: `la entrada nueva se publica, pero no aparece en la web: ${porQueNoSeVe(e.datos[archivo], e.ahora)}`,
      hacer: "revisa la fecha o si está marcada como borrador; si es a propósito, no hace falta nada",
    });
  }
  // 3. Entradas que ya existían y desaparecen enteras: ninguno de sus textos que se veían se ve ahora
  //    (lo típico: el cliente solo cambia la fecha a una futura o marca «borrador»).
  const yaAvisados = new Set(avisos.map((a) => a.donde));
  for (const archivo of new Set(e.cambios.filter((c) => c.antes !== undefined).map((c) => c.archivo))) {
    const textos = Object.values(e.datosAntes?.[archivo] ?? {}).filter((v): v is string => typeof v === "string" && fragmento(v).length >= MINIMO);
    const visibles = textos.filter((t) => seVe(t, e.textoAntes));
    if (!visibles.length || visibles.some((t) => seVe(t, e.textoDespues))) continue;
    // si se ve lo que acaba de escribir, la entrada sigue ahí: ha cambiado el único texto suyo que se leía
    if (e.cambios.some((c) => c.archivo === archivo && typeof c.despues === "string" && fragmento(c.despues).length >= MINIMO && (seVe(c.despues, e.textoDespues) || seVe(c.despues, enAtributos)))) continue;
    const donde = e.cambios.find((c) => c.archivo === archivo)!.etiqueta.split(" › ")[0];
    if ([...yaAvisados].some((d) => d.startsWith(donde))) continue;
    avisos.push({
      grave: false,
      donde,
      que: `esta entrada se veía en la web y con el cambio desaparece: ${porQueNoSeVe(e.datos[archivo], e.ahora)}`,
      hacer: "si quieres que siga saliendo, revisa la fecha o quita la marca de borrador; si es a propósito, no hace falta nada",
    });
  }
  return avisos;
}
