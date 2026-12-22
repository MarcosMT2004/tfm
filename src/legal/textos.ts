// «Páginas legales» (ronda 10, función 3): aviso legal, privacidad y cookies con los datos del negocio.
//
// No hay inteligencia artificial ni se inventa nada: cada frase sale de una condición que se puede leer aquí.
// Qué tiene que decir cada texto:
//   aviso legal → artículo 10 de la Ley 34/2002 (LSSI)
//   privacidad  → artículo 13 del Reglamento (UE) 2016/679 (RGPD) y el decálogo de la AEPD
//   cookies     → artículo 22.2 de la LSSI y la guía de cookies de la AEPD (apartado 3.1.1)
// Es un punto de partida: lo tiene que revisar quien lleve lo legal del negocio.

export type CualLegal = "aviso-legal" | "privacidad" | "cookies";

export interface DatosLegales {
  titular: string;
  nif: string;
  domicilio: string;
  correo: string;
  web: string;
  actividad: string; // «un bar», «la venta de cuadros»
  telefono?: string;
  registro?: string;
  colegio?: string; // solo profesiones con colegio
  autorizacion?: string; // solo actividades que la necesitan
  alojamiento?: string; // quién guarda la web
  formulario: boolean;
  recibe?: string; // servicio que reparte los mensajes del formulario
  conservacion: string;
  boletin?: boolean;
  servicios: string[]; // claves de SERVICIOS
}

interface Servicio {
  clave: string;
  nombre: string;
  patron: RegExp; // dominios que delatan que la web lo usa
  empresa: string;
  para: string;
  cookies: [nombre: string, duracion: string][];
  privacidad: string;
}

/** Lo de fuera que más se ve en webs pequeñas. Las cookies y su duración son las que publica cada empresa. */
export const SERVICIOS: Servicio[] = [
  { clave: "analytics", nombre: "Google Analytics", patron: /(^|\.)(google-analytics\.com|googletagmanager\.com)$/, empresa: "Google Ireland Limited", para: "contar las visitas y saber qué páginas se leen", cookies: [["_ga", "2 años"], ["_ga_*", "2 años"]], privacidad: "https://policies.google.com/privacy" },
  { clave: "mapa", nombre: "Mapa de Google", patron: /^(www\.|maps\.)?google\.[a-z.]+$|^maps\.(googleapis|gstatic)\.com$/, empresa: "Google Ireland Limited", para: "enseñar dónde está el negocio", cookies: [["NID", "6 meses"]], privacidad: "https://policies.google.com/privacy" },
  { clave: "youtube", nombre: "Vídeos de YouTube", patron: /(^|\.)(youtube\.com|youtu\.be)$/, empresa: "Google Ireland Limited", para: "ver los vídeos dentro de la web", cookies: [["YSC", "la visita"], ["VISITOR_INFO1_LIVE", "6 meses"]], privacidad: "https://policies.google.com/privacy" },
  { clave: "fuentes", nombre: "Letras de Google", patron: /^fonts\.(googleapis|gstatic)\.com$/, empresa: "Google Ireland Limited", para: "cargar el tipo de letra (recibe la dirección IP)", cookies: [], privacidad: "https://policies.google.com/privacy" },
  { clave: "meta", nombre: "Píxel, Facebook o Instagram", patron: /(^|\.)(facebook\.com|facebook\.net|instagram\.com)$/, empresa: "Meta Platforms Ireland Limited", para: "medir la publicidad y enseñar publicaciones", cookies: [["_fbp", "3 meses"]], privacidad: "https://www.facebook.com/privacy/policy" },
  { clave: "vimeo", nombre: "Vídeos de Vimeo", patron: /(^|\.)vimeo\.com$/, empresa: "Vimeo.com, Inc.", para: "ver los vídeos dentro de la web", cookies: [["vuid", "2 años"]], privacidad: "https://vimeo.com/privacy" },
];

/** Lo que ya vio «Examinar una web»: si hay formulario y qué servicios de fuera carga. */
export function queDetecta(paginas: { formularios: number; terceros: string[]; cookiesDeFuera: string[] }[]): { formulario: boolean; servicios: string[] } {
  const sitios = paginas.flatMap((p) => [...p.terceros, ...p.cookiesDeFuera]);
  return { formulario: paginas.some((p) => p.formularios > 0), servicios: SERVICIOS.filter((s) => sitios.some((x) => s.patron.test(x))).map((s) => s.clave) };
}

const OBLIGATORIOS: [keyof DatosLegales, string][] = [["titular", "el titular"], ["nif", "el NIF"], ["domicilio", "el domicilio"], ["correo", "el correo"], ["web", "la dirección de la web"], ["actividad", "a qué se dedica"]];
export const faltan = (d: DatosLegales): string[] => OBLIGATORIOS.filter(([k]) => !String(d[k] ?? "").trim()).map(([, n]) => n);

/** Un texto es una lista de apartados; de aquí salen igual el HTML y el Markdown. */
interface Apartado {
  titulo: string;
  parrafos?: string[];
  lista?: string[];
  tabla?: string[][]; // la primera fila son los títulos
}
export interface TextoLegal {
  titulo: string;
  apartados: Apartado[];
}

export function textoLegal(cual: CualLegal, datos: DatosLegales): TextoLegal {
  // lo obligatorio que falta sale marcado, para que no se publique un hueco sin querer
  const d = { ...datos };
  for (const [k, nombre] of OBLIGATORIOS) if (!String(d[k] ?? "").trim()) (d as any)[k] = `[FALTA: ${nombre}]`;
  const usados = SERVICIOS.filter((s) => d.servicios.includes(s.clave));
  return cual === "aviso-legal" ? avisoLegal(d) : cual === "privacidad" ? privacidad(d, usados) : cookies(d, usados);
}

const si = (valor: string | undefined, texto: (v: string) => string) => (valor?.trim() ? [texto(valor.trim())] : []);
const EE_UU = "Alguna de estas empresas puede tratar datos en Estados Unidos. Esa transferencia se apoya en la Decisión de adecuación (UE) 2023/1795 (Marco de Privacidad de Datos UE-EE. UU.) si la empresa está adherida o, si no, en las cláusulas tipo de la Comisión Europea que recoge su política de privacidad.";

function avisoLegal(d: DatosLegales): TextoLegal {
  return {
    titulo: "Aviso legal",
    apartados: [
      {
        titulo: "Quién está detrás de esta web",
        parrafos: ["Estos son los datos que pide el artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico:"],
        lista: [`Titular: ${d.titular}`, `NIF: ${d.nif}`, `Domicilio: ${d.domicilio}`, `Correo: ${d.correo}`, ...si(d.telefono, (v) => `Teléfono: ${v}`), `Web: ${d.web}`, ...si(d.registro, (v) => `Inscripción: ${v}`), ...si(d.autorizacion, (v) => `Autorización administrativa: ${v}`), ...si(d.colegio, (v) => `Colegio profesional: ${v}`)],
      },
      { titulo: "Para qué es esta web", parrafos: [`Esta web informa sobre ${d.actividad}. Entrar en ella es gratis y no obliga a nada.`] },
      { titulo: "Textos y fotos", parrafos: [`Los textos, las fotos y el diseño son de ${d.titular} o se usan con permiso de su autor. No se pueden copiar ni usar en otro sitio sin permiso, salvo en los casos que permite la ley.`] },
      { titulo: "Responsabilidad", parrafos: ["Procuramos que lo que se lee aquí esté al día. Si ves un error, escríbenos y lo corregimos. Los enlaces a otras webs se ponen por si son útiles; de su contenido responde quien las lleva."] },
      { titulo: "Ley que se aplica", parrafos: ["Esta web se rige por la ley española. Si eres consumidor, puedes acudir a los juzgados de tu domicilio."] },
    ],
  };
}

function privacidad(d: DatosLegales, usados: Servicio[]): TextoLegal {
  const conCookies = usados.filter((s) => s.cookies.length);
  const sinCookies = usados.filter((s) => !s.cookies.length);
  const usos: string[][] = [["Para qué", "Por qué se puede", "Cuánto tiempo"]];
  if (d.formulario) usos.push(["Responder a lo que nos escribes por el formulario", "Lo pides tú antes de contratar o para informarte (artículo 6.1.b del RGPD) o, si no va de eso, nuestro interés en contestarte (artículo 6.1.f)", d.conservacion]);
  else usos.push(["Responder si nos escribes o nos llamas", "Lo pides tú antes de contratar o para informarte (artículo 6.1.b del RGPD) o, si no va de eso, nuestro interés en contestarte (artículo 6.1.f)", d.conservacion]);
  if (d.boletin) usos.push(["Mandarte el boletín", "Tu consentimiento, que das aparte (artículo 6.1.a del RGPD)", "Hasta que te des de baja"]);
  for (const s of conCookies) usos.push([`${s.nombre}: ${s.para}`, "Tu consentimiento, que das en el aviso de cookies (artículo 6.1.a del RGPD)", "Lo que dice la política de cookies"]);
  for (const s of sinCookies) usos.push([`${s.nombre}: ${s.para}`, "Nuestro interés en que la web se vea bien (artículo 6.1.f del RGPD)", "Solo al cargar la página"]);
  const destinos = [...si(d.alojamiento, (v) => `${v}, que guarda la web en sus servidores.`), ...(d.formulario ? si(d.recibe, (v) => `${v}, que nos hace llegar los mensajes del formulario.`) : []), ...usados.map((s) => `${s.empresa} (${s.nombre}). Su política de privacidad: ${s.privacidad}`)];
  return {
    titulo: "Política de privacidad",
    apartados: [
      { titulo: "Quién es el responsable de tus datos", lista: [`Responsable: ${d.titular}`, `NIF: ${d.nif}`, `Domicilio: ${d.domicilio}`, `Correo: ${d.correo}`] },
      { titulo: "Para qué los usamos", tabla: usos },
      ...(d.formulario ? [{ titulo: "Qué datos hacen falta", parrafos: ["En el formulario, las casillas obligatorias son las que necesitamos para poder contestarte. Si no las rellenas, no podremos responder. Lo demás es voluntario."] }] : []),
      {
        titulo: "Quién más los ve",
        parrafos: [destinos.length ? "No vendemos tus datos. Solo los ven estas empresas, porque hacen falta para que la web funcione, y quien nos lo exija por ley:" : "No vendemos ni damos tus datos a nadie, salvo que nos lo exija la ley."],
        lista: destinos,
      },
      ...(usados.length ? [{ titulo: "Datos fuera de la Unión Europea", parrafos: [EE_UU] }] : []),
      {
        titulo: "Tus derechos",
        parrafos: [
          `Puedes acceder a tus datos, corregirlos, borrarlos, oponerte a que los usemos, pedir que dejemos de usarlos por un tiempo y llevártelos a otro sitio. Escribe a ${d.correo} diciendo qué quieres. Contestamos en un mes como mucho y es gratis.`,
          ...(d.boletin || conCookies.length ? ["Si nos diste permiso para algo, lo puedes retirar cuando quieras. Lo que se hizo antes de retirarlo sigue siendo válido."] : []),
          "Si crees que no lo hacemos bien, puedes reclamar ante la Agencia Española de Protección de Datos (https://www.aepd.es).",
        ],
      },
      { titulo: "Decisiones automáticas", parrafos: ["No tomamos decisiones automatizadas con tus datos ni hacemos perfiles tuyos."] },
    ],
  };
}

function cookies(d: DatosLegales, usados: Servicio[]): TextoLegal {
  const con = usados.filter((s) => s.cookies.length);
  const que: Apartado = { titulo: "Qué es una cookie", parrafos: ["Es un archivo pequeño que una web guarda en tu navegador para recordar algo: que ya has entrado, qué idioma prefieres o qué páginas has visto."] };
  if (!con.length) return { titulo: "Política de cookies", apartados: [que, { titulo: "Esta web no usa cookies", parrafos: [`${d.web} no usa cookies propias ni de otras empresas que necesiten tu permiso. Por eso no te enseñamos ningún aviso al entrar.`] }] };
  return {
    titulo: "Política de cookies",
    apartados: [
      que,
      {
        titulo: "Cuáles usa esta web",
        parrafos: ["Ninguna de estas se guarda hasta que la aceptas:"],
        tabla: [["Cookie", "Quién la pone", "Para qué", "Cuánto dura"], ...con.flatMap((s) => s.cookies.map(([nombre, dura]) => [nombre, `${s.empresa} (${s.nombre})`, mayuscula(s.para), mayuscula(dura)]))],
      },
      { titulo: "Cómo aceptarlas, rechazarlas o cambiar de idea", parrafos: ["Al entrar puedes aceptar o rechazar con un botón igual de grande para cada cosa. Si las rechazas, la web funciona igual, menos lo que depende de ellas. Puedes cambiar de idea en cualquier momento desde el enlace «Cookies» del pie de la página, y también borrarlas en los ajustes de tu navegador. Te lo volvemos a preguntar a los 24 meses como mucho."] },
      { titulo: "Datos fuera de la Unión Europea", parrafos: [EE_UU] },
      { titulo: "Más información", parrafos: [`Quién es el responsable y cuáles son tus derechos está en la política de privacidad. Para cualquier duda, escribe a ${d.correo}.`] },
    ],
  };
}

const mayuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const conMarcas = (t: string) => esc(t).replace(/\[FALTA: [^\]]+\]/g, "<mark>$&</mark>").replace(/https?:\/\/[^\s)<]+[^\s)<.,]/g, (u) => `<a href="${u}">${u}</a>`);

/** Solo el contenido (sin <html>): se pega dentro de una página de la web y coge su letra y sus colores. */
export const aHtml = (t: TextoLegal): string =>
  [
    `<h1>${esc(t.titulo)}</h1>`,
    ...t.apartados.flatMap((a) => [
      `<h2>${esc(a.titulo)}</h2>`,
      ...(a.parrafos ?? []).map((p) => `<p>${conMarcas(p)}</p>`),
      ...(a.lista?.length ? [`<ul>\n${a.lista.map((l) => `  <li>${conMarcas(l)}</li>`).join("\n")}\n</ul>`] : []),
      ...(a.tabla ? [`<div style="overflow-x:auto"><table>\n  <thead><tr>${a.tabla[0].map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>\n  <tbody>\n${a.tabla.slice(1).map((f) => `    <tr>${f.map((c) => `<td>${conMarcas(c)}</td>`).join("")}</tr>`).join("\n")}\n  </tbody>\n</table></div>`] : []),
    ]),
  ].join("\n") + "\n";

const sinBarras = (t: string) => t.replace(/([|<*\\])/g, "\\$1");
export const aMarkdown = (t: TextoLegal): string =>
  [
    `# ${t.titulo}`,
    ...t.apartados.flatMap((a) => [
      `## ${a.titulo}`,
      ...(a.parrafos ?? []).map(sinBarras),
      ...(a.lista?.length ? [a.lista.map((l) => `- ${sinBarras(l)}`).join("\n")] : []),
      ...(a.tabla ? [[a.tabla[0], a.tabla[0].map(() => "---"), ...a.tabla.slice(1)].map((f) => `| ${f.map((c) => (c === "---" ? c : sinBarras(c))).join(" | ")} |`).join("\n")] : []),
    ]),
  ].join("\n\n") + "\n";
