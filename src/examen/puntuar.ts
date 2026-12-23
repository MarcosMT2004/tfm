// Ronda 8, función 6: el examen de una web cualquiera. Aquí se decide qué está mal y qué nota lleva, a partir
// de lo que se ha medido al visitarla (visitar.ts). Está separado para poder probarlo sin abrir un navegador.
//
// Cada apartado empieza en 100 y pierde puntos por cada cosa encontrada: 35 si es importante, 15 si es media y
// 6 si es un detalle. La nota de la web es la media de los seis, con un tope: con una cosa importante sin arreglar
// no pasa de 80 («Bien»), con dos de 65 («Regular») y con tres o más, de 50 (ronda 15). Sin el tope, una web que no
// sale en Google o sin candado sacaba un 94: es lo que hace también SSL Labs con sus notas. Es una regla sencilla, para poder explicarla;
// no es la nota de Google ni una auditoría legal, y el informe lo dice.

import { cuandoCaduca } from "../app/salud.js";

export interface PaginaVisitada {
  ruta: string; // «/contacto»
  estado: number;
  titulo: string;
  descripcion: string;
  h1: number;
  idioma: string;
  viewport: boolean;
  noindex: boolean;
  compartir: boolean; // og:image: la foto que sale al mandar el enlace por WhatsApp
  fotos: number;
  fotosSinAlt: number;
  /** Fotos que se bajan mucho más grandes de lo que se ven (el doble de píxeles de los que caben, o más). */
  fotosGrandes: number;
  bytes: number;
  segundos: number;
  desborda: number; // píxeles que la página se sale por la derecha en el móvil
  rotos: string[]; // fotos, estilos o scripts de la propia web que no cargan
  erroresJs: number;
  accesibilidad: Record<string, number>; // regla de axe-core → en cuántos sitios falla
  terceros: string[]; // sitios de fuera que cargan sin preguntar
  cookiesDeFuera: string[];
  formularios: number;
  telefonos: number; // teléfonos escritos en el texto
  enlacesTel: number;
  enlaces: string[]; // texto y dirección de los enlaces, para buscar las páginas legales
  negocio: boolean; // datos de negocio para Google (JSON-LD)
  anio?: number; // el del © del pie
}

export interface Visita {
  url: string;
  fecha: string;
  https: boolean;
  redirigeAHttps?: boolean;
  sitemap: boolean;
  paginas: PaginaVisitada[];
  enlacesRotos: { url: string; porque: string }[];
  candadoDias?: number;
  dominioDias?: number;
  hechaCon?: string; // «WordPress 6.4»
}

export const AREAS = {
  funciona: "Funciona",
  movil: "En el móvil",
  rapidez: "Rapidez",
  google: "En Google",
  legal: "Privacidad y legal",
  todos: "Para todo el mundo",
} as const;
export type Area = keyof typeof AREAS;
export type Peso = "importante" | "medio" | "detalle";
const RESTA: Record<Peso, number> = { importante: 35, medio: 15, detalle: 6 };

export interface Hallazgo {
  id: string; // siempre el mismo para la misma cosa: así se sabe si se ha arreglado (antes-despues.ts)
  area: Area;
  peso: Peso;
  que: string; // qué pasa, en palabras normales
  porque: string; // por qué le importa al dueño
  arreglo: string;
  donde: string[]; // en qué páginas
}

export interface Examen {
  url: string;
  fecha: string;
  nota: number;
  areas: { id: Area; nombre: string; nota: number }[];
  hallazgos: Hallazgo[]; // lo más importante, primero
  bien: string[];
  paginas: number;
}

const MB = 1048576;
const coma = (n: number, d = 1) => n.toFixed(d).replace(".", ",");
const veces = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const LEGAL = { avisoLegal: /aviso.?legal|legal.?notice|t[eé]rminos|condiciones/i, privacidad: /privacidad|privacy|protecci[oó]n.?de.?datos|aviso.?legal/i, cookies: /cookies/i };

// Reglas de axe-core que el dueño entiende. Las demás se juntan en una sola línea.
export const ACCESIBILIDAD: Record<string, [que: string, arreglo: string]> = {
  "color-contrast": ["textos que se leen mal porque su color se parece al del fondo", "oscurecer el texto o aclarar el fondo"],
  "link-name": ["enlaces sin texto, que un lector de pantalla no sabe decir", "poner nombre a esos enlaces (suelen ser iconos)"],
  "button-name": ["botones sin nombre, que un lector de pantalla no sabe decir", "poner nombre a esos botones"],
  label: ["casillas de formulario sin nombre", "poner una etiqueta a cada casilla"],
  "meta-viewport": ["la web no deja ampliar la letra con los dedos", "quitar ese bloqueo de la configuración"],
};

export const conTope = (media: number, hallazgos: Pick<Hallazgo, "peso">[]): number => {
  const importantes = hallazgos.filter((h) => h.peso === "importante").length;
  return importantes ? Math.min(media, Math.max(50, 95 - 15 * importantes)) : media;
};

export function puntuar(v: Visita, hoy = new Date(v.fecha)): Examen {
  const hallazgos: Hallazgo[] = [];
  const bien: string[] = [];
  const ps = v.paginas.filter((p) => p.estado < 400);
  const caidas = v.paginas.filter((p) => p.estado >= 400);
  const portada = ps[0];
  const donde = (f: (p: PaginaVisitada) => unknown) => ps.filter(f).map((p) => p.ruta);
  const mal = (id: string, area: Area, peso: Peso, que: string, porque: string, arreglo: string, rutas: string[] = []) => hallazgos.push({ id, area, peso, que, porque, arreglo, donde: rutas });

  // Funciona
  if (!portada) mal("portada", "funciona", "importante", "la portada no se abre", "nadie puede ver la web", "mirar el alojamiento", caidas.map((p) => p.ruta));
  else if (caidas.length) mal("caidas", "funciona", "importante", `${veces(caidas.length, "página da", "páginas dan")} error`, "quien llega a ellas se va", "arreglarlas o quitar los enlaces que llevan allí", caidas.map((p) => p.ruta));
  if (v.enlacesRotos.length) mal("enlaces", "funciona", v.enlacesRotos.length > 3 ? "importante" : "medio", `${veces(v.enlacesRotos.length, "enlace no lleva", "enlaces no llevan")} a ningún sitio`, "da sensación de web abandonada", "corregirlos o quitarlos", v.enlacesRotos.slice(0, 5).map((e) => e.url));
  else if (ps.length && !caidas.length) bien.push("Todos los enlaces que se han probado funcionan");
  const rotos = [...new Set(ps.flatMap((p) => p.rotos))];
  if (rotos.length) mal("archivos", "funciona", "medio", `${veces(rotos.length, "archivo de la web no carga", "archivos de la web no cargan")} (fotos, letras o estilos)`, "se ven huecos o cosas descolocadas", "volver a subirlos", rotos.slice(0, 5));
  const conErrores = donde((p) => p.erroresJs);
  if (conErrores.length) mal("errores", "funciona", "medio", "hay fallos de programación al abrir la web", "puede haber botones o menús que no responden", "revisar el código", conErrores);
  if (!v.https) mal("candado", "funciona", "importante", "la web no tiene candado (https)", "el navegador la marca como «No es seguro»", "activar el certificado, que es gratis");
  else {
    bien.push("Tiene candado (https)");
    if (v.redirigeAHttps === false) mal("sin-redirigir", "funciona", "medio", "si se escribe la dirección sin https, se abre sin candado", "parte de las visitas ve «No es seguro»", "redirigir siempre a https");
  }
  if (v.candadoDias !== undefined && v.candadoDias < 14) mal("candado-caduca", "funciona", "importante", `el candado ${cuandoCaduca(v.candadoDias)}`, "después, el navegador no deja entrar", "renovarlo ya");
  if (v.dominioDias !== undefined && v.dominioDias < 45) mal("dominio-caduca", "funciona", v.dominioDias < 15 ? "importante" : "medio", `el dominio ${cuandoCaduca(v.dominioDias)}`, "si no se renueva, se pierde la dirección y el correo", "renovarlo y activar la renovación automática");
  const anio = Math.max(0, ...ps.map((p) => p.anio ?? 0));
  if (anio && anio < hoy.getFullYear() - 1) mal("anio", "funciona", "detalle", `el pie de página dice © ${anio}`, "parece que nadie se ocupa de la web", "poner el año solo, sin escribirlo a mano");

  // En el móvil
  const sinMovil = donde((p) => !p.viewport);
  if (sinMovil.length) mal("sin-movil", "movil", "importante", "la web no está preparada para el móvil: sale en pequeño, como en un ordenador", "muchas visitas llegan desde el móvil", "adaptar el diseño", sinMovil);
  const desbordan = donde((p) => p.desborda > 5);
  if (desbordan.length) mal("desborda", "movil", "importante", `${veces(desbordan.length, "página se sale", "páginas se salen")} de la pantalla y hay que moverla de lado`, "se corta el texto y cuesta leer", "ajustar lo que sobresale", desbordan);
  if (ps.length && !sinMovil.length && !desbordan.length) bien.push("Se adapta al móvil sin salirse de la pantalla");
  if (ps.some((p) => p.telefonos) && !ps.some((p) => p.enlacesTel)) mal("telefono", "movil", "medio", "el teléfono está escrito, pero no se puede pulsar para llamar", "desde el móvil hay que copiarlo a mano", "convertirlo en un botón de llamar", donde((p) => p.telefonos));
  else if (ps.some((p) => p.enlacesTel)) bien.push("Se puede llamar con un toque");

  // Rapidez
  const pesada = [...ps].sort((a, b) => b.bytes - a.bytes)[0];
  if (pesada?.bytes > 5 * MB) mal("peso", "rapidez", "importante", `hay páginas que pesan mucho (${coma(pesada.bytes / MB)} MB la que más)`, "con mala cobertura tarda y gasta datos; mucha gente no espera", "reducir fotos y vídeos", donde((p) => p.bytes > 5 * MB));
  else if (pesada?.bytes > 2.5 * MB) mal("peso", "rapidez", "medio", `hay páginas algo pesadas (${coma(pesada.bytes / MB)} MB la que más)`, "con mala cobertura tarda en abrirse", "reducir las fotos", donde((p) => p.bytes > 2.5 * MB));
  else if (pesada) bien.push(`Pesa poco (${coma(pesada.bytes / MB)} MB la página que más)`);
  const grandes = ps.reduce((n, p) => n + p.fotosGrandes, 0);
  if (grandes) mal("fotos-grandes", "rapidez", grandes > 5 ? "medio" : "detalle", `${veces(grandes, "foto se baja", "fotos se bajan")} mucho más grande de lo que se ve`, "se gasta tiempo y datos en algo que no se nota", "guardarlas al tamaño justo", donde((p) => p.fotosGrandes));
  const lentas = donde((p) => p.segundos > 4);
  if (lentas.length) mal("lentas", "rapidez", lentas.length > ps.length / 2 ? "importante" : "medio", `${veces(lentas.length, "página tarda", "páginas tardan")} más de 4 segundos en cargar del todo`, "quien espera mucho se va", "aligerar la página o cambiar de alojamiento", lentas);

  // En Google
  if (portada?.noindex) mal("noindex", "google", "importante", "la web le pide a Google que no la enseñe", "no sale en las búsquedas, ni por su nombre", "quitar esa orden (suele quedarse puesta de cuando se hizo la web)", donde((p) => p.noindex));
  const sinTitulo = donde((p) => !p.titulo);
  if (sinTitulo.length) mal("sin-titulo", "google", "importante", "hay páginas sin título", "es lo primero que se lee en Google", "ponerles un título", sinTitulo);
  const repetidos = ps.filter((p) => p.titulo && ps.filter((x) => x.titulo === p.titulo).length > 1).map((p) => p.ruta);
  if (repetidos.length) mal("titulo-repetido", "google", "medio", `${repetidos.length} páginas tienen el mismo título`, "Google no sabe cuál enseñar", "un título distinto para cada una", repetidos);
  const sinDescripcion = donde((p) => !p.descripcion);
  if (sinDescripcion.length) mal("sin-descripcion", "google", sinDescripcion.includes(portada!.ruta) ? "medio" : "detalle", `${veces(sinDescripcion.length, "página no tiene", "páginas no tienen")} descripción`, "Google pone debajo del título un trozo de texto cualquiera", "escribir una frase para cada página", sinDescripcion);
  const sinH1 = donde((p) => !p.h1);
  if (sinH1.length) mal("sin-h1", "google", "detalle", `${veces(sinH1.length, "página no tiene", "páginas no tienen")} un título principal`, "Google entiende peor de qué trata", "marcar el título principal de cada página", sinH1);
  if (ps.length && !v.sitemap) mal("sitemap", "google", "detalle", "no hay mapa de la web para Google (sitemap)", "tarda más en encontrar las páginas nuevas", "añadirlo");
  if (portada && !ps.some((p) => p.negocio)) mal("negocio", "google", "detalle", "no le da a Google los datos del negocio (horario, teléfono, dirección) en su formato", "es más difícil que salgan junto al resultado", "añadir esos datos");
  if (portada && !portada.compartir) mal("compartir", "google", "medio", "al mandar la web por WhatsApp no sale ninguna foto", "un enlace sin foto se abre menos", "elegir la foto que se comparte");
  if (portada && !portada.noindex && !sinTitulo.length && !sinDescripcion.length) bien.push("Todas las páginas tienen título y descripción para Google");

  // Privacidad y legal
  const enlaces = ps.flatMap((p) => p.enlaces).join("\n");
  if (portada && !LEGAL.avisoLegal.test(enlaces)) mal("aviso-legal", "legal", "importante", "no se ha encontrado el aviso legal", "la ley española (LSSI) lo pide a cualquier web de un negocio", "añadir la página con los datos del titular");
  const conFormulario = donde((p) => p.formularios);
  if (conFormulario.length && !LEGAL.privacidad.test(enlaces)) mal("privacidad", "legal", "importante", "hay un formulario, pero no se ha encontrado la política de privacidad", "recoge datos personales, y hay que explicar qué se hace con ellos (RGPD)", "añadirla y enlazarla junto al formulario", conFormulario);
  const cookies = [...new Set(ps.flatMap((p) => p.cookiesDeFuera))];
  if (cookies.length) mal("cookies", "legal", "importante", `guarda cookies de otras empresas antes de pedir permiso (${cookies.slice(0, 3).join(", ")})`, "hace falta el permiso del visitante antes de guardarlas", "cargarlas solo después de aceptar", donde((p) => p.cookiesDeFuera.length));
  else if (portada) bien.push("No guarda cookies de otras empresas sin permiso");
  const terceros = [...new Set(ps.flatMap((p) => p.terceros))].filter((t) => /google-analytics|googletagmanager|facebook|doubleclick|hotjar|clarity|tiktok/.test(t));
  if (terceros.length && !cookies.length) mal("seguimiento", "legal", "medio", `carga herramientas que siguen al visitante sin preguntar (${terceros.slice(0, 3).join(", ")})`, "también suelen necesitar permiso", "cargarlas solo después de aceptar", donde((p) => p.terceros.some((t) => terceros.includes(t))));

  // Para todo el mundo
  const sinAlt = ps.reduce((n, p) => n + p.fotosSinAlt, 0);
  if (sinAlt) mal("fotos-sin-alt", "todos", sinAlt > 5 ? "medio" : "detalle", `${veces(sinAlt, "foto no tiene", "fotos no tienen")} descripción`, "una persona ciega no sabe qué hay, y Google tampoco", "escribir una frase corta para cada foto", donde((p) => p.fotosSinAlt));
  else if (ps.some((p) => p.fotos)) bien.push("Las fotos llevan descripción");
  const sinIdioma = donde((p) => !p.idioma);
  if (sinIdioma.length) mal("idioma", "todos", "medio", "la web no dice en qué idioma está", "los lectores de pantalla la leen con mal acento y el navegador ofrece traducirla", "indicarlo en el código (una palabra)", sinIdioma);
  const reglas = new Map<string, number>();
  for (const p of ps) for (const [r, n] of Object.entries(p.accesibilidad)) reglas.set(r, (reglas.get(r) ?? 0) + n);
  for (const r of ["image-alt", "html-has-lang", "document-title"]) reglas.delete(r); // ya están dichas arriba
  for (const [r, [que, arreglo]] of Object.entries(ACCESIBILIDAD)) {
    const n = reglas.get(r);
    reglas.delete(r);
    if (n) mal(`axe-${r}`, "todos", n > 10 || r === "label" ? "importante" : "medio", r === "meta-viewport" ? que : `hay ${que} (${veces(n, "sitio", "sitios")})`, "hay visitas que no pueden usar bien la web", arreglo, donde((p) => p.accesibilidad[r]));
  }
  if (reglas.size) mal("lector", "todos", "detalle", `${veces(reglas.size, "cosa más que cuesta", "cosas más que cuestan")} usar con un lector de pantalla`, "deja fuera a algunas visitas", "revisarlas una a una en el código");

  const areas = (Object.keys(AREAS) as Area[]).map((id) => ({ id, nombre: AREAS[id], nota: portada ? Math.max(0, 100 - hallazgos.filter((h) => h.area === id).reduce((s, h) => s + RESTA[h.peso], 0)) : 0 }));
  const orden: Peso[] = ["importante", "medio", "detalle"];
  return {
    url: v.url,
    fecha: v.fecha,
    nota: conTope(Math.round(areas.reduce((s, a) => s + a.nota, 0) / areas.length), hallazgos),
    areas,
    hallazgos: hallazgos.sort((a, b) => orden.indexOf(a.peso) - orden.indexOf(b.peso)),
    bien,
    paginas: ps.length,
  };
}

/** La nota en una palabra, con el color de la app que le toca. */
export function veredicto(nota: number): { texto: string; tono: "bien" | "aviso" | "mal" } {
  if (nota >= 85) return { texto: "Muy bien", tono: "bien" };
  if (nota >= 70) return { texto: "Bien, con cosas que mejorar", tono: "bien" };
  if (nota >= 50) return { texto: "Regular", tono: "aviso" };
  return { texto: "Necesita un repaso", tono: "mal" };
}
