// El correo que recibe el cliente cuando el Guardián frena un cambio (ronda 18), o cuando lo publica pero ha visto
// algo raro (ronda 19: 155 de los 188 errores medidos acaban así, y antes solo se enteraba Marcos). Antes se mandaba el aviso en
// Markdown, que es también el del resumen de GitHub: llevaba al final los detalles técnicos y el registro de la
// generación, y muchos programas de correo los enseñan abiertos. Este dice solo lo que el cliente tiene que hacer.
//
// Los estilos van dentro de cada etiqueta porque Gmail y Outlook quitan buena parte de los que van aparte, y no
// hay imágenes de fuera: las capturas viajan dentro del propio correo («cid:», ronda 20) y se ven en su sitio, no
// como archivos sueltos al final. El texto se entiende igual aunque el programa no las enseñe.
import { execFileSync } from "node:child_process";
import type { Resultado } from "./resultado.js";

export interface DatosDelCorreo {
  web: string;
  avisos: (Resultado["avisos"][number] & { general?: boolean })[];
  cambios: Resultado["cambios"];
  /** Dirección del panel del cliente. Sin ella no sale el botón. */
  panel?: string;
  marca?: { nombre?: string; color?: string };
  /** Cuántas veces ha guardado sin que se publique nada. Con más de una, lo que frena puede no ser lo último. */
  sinPublicar?: number;
  /** Lo delicado que espera el visto bueno de Marcos («Carta › Precio: de «12» a «15»»). Vacío si no espera nada. */
  espera?: string[];
  /** Las imágenes que van en el correo (panel.png, comparacion.png). */
  adjuntos?: string[];
}

/**
 * Cuántos cambios del panel siguen guardados sin publicar: los que hay en «contenido» y no en lo publicado, menos los
 * deshechos (los firma el Guardián). Una foto subida no cuenta aparte: va con el cambio que la usa. Sin Git, no se sabe.
 */
export function cambiosSinPublicar(antes: string, despues: string): number | undefined {
  const git = (carpeta: string, ...a: string[]) => execFileSync("git", ["-C", carpeta, ...a], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  try {
    const lineas = git(despues, "log", "--no-merges", "--grep=(via Pages CMS)", "--format=%an|%s", `${git(antes, "rev-parse", "HEAD")}..HEAD`).split("\n").filter(Boolean);
    const cuentan = lineas.filter((l) => !/Create \S.*\.(jpe?g|png|webp|avif|gif|heic|svg|pdf|mp4)\b/i.test(l));
    const deshechos = cuentan.filter((l) => l.startsWith("Guardián|")).length;
    return cuentan.length - 2 * deshechos;
  } catch {
    return undefined;
  }
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** «/img/subidas/bodegon.jpg» → «bodegon.jpg»: el cliente elige la foto por su nombre, y la carpeta solo estorba. */
export function sinCarpetas<C extends { antes: string; despues: string }>(c: C): C {
  const corta = (v: string) => v.replace(/^«[^\s»]*\/([^\s\/»]+\.(?:jpe?g|png|webp|avif|gif|svg|heic|pdf))»$/i, "«$1»");
  const [antes, despues] = [corta(c.antes), corta(c.despues)];
  return antes === despues ? c : { ...c, antes, despues }; // si solo cambia la carpeta, hay que verla
}

/** No se sabe qué campo es: el aviso habla de todo lo que se ha cambiado a la vez. */
const esDeTodo = (a: { donde: string }) => a.donde === "los cambios de esta vez";

/** «Carta › Platos (nº 2) › Precio» → «Abre Carta, Platos (nº 2) y busca Precio». */
function camino(donde: string): string {
  const partes = donde.split(" › ");
  const campo = partes.pop()!;
  return partes.length ? `Abre ${partes.map((p) => `<b>${esc(p)}</b>`).join(", ")} y busca <b>${esc(campo)}</b>.` : "";
}

const LETRA = "font-family:Figtree,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;";
const colorDe = (marca: DatosDelCorreo["marca"]) => (/^#[0-9a-f]{6}$/i.test(marca?.color ?? "") ? marca!.color! : "#00463c");
const subtitulo = (t: string) => `<h2 style="margin:28px 0 8px;font-size:18px;line-height:1.3;">${t}</h2>`;

/** La hoja de todos los correos: la franja con el color de quien hace la web, el contenido y el pie. */
function hoja(d: { web: string; marca?: DatosDelCorreo["marca"]; titulo: string; frase: string; cuerpo: string; pie: string }): string {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(d.titulo)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;color:#1b1d21;${LETRA}font-size:16px;line-height:1.5;">
<div style="max-width:600px;margin:0 auto;">
<div style="padding:26px 24px 24px;background:${colorDe(d.marca)};color:#ffffff;">
<p style="margin:0 0 14px;font-size:14px;">${esc(d.web)}</p>
<h1 style="margin:0 0 8px;font-size:28px;line-height:1.15;">${esc(d.titulo)}</h1>
<p style="margin:0;">${d.frase}</p></div>
<div style="padding:0 24px 28px;">
${d.cuerpo}
<p style="margin:28px 0 0;padding-top:16px;border-top:1px solid #dde1e6;font-size:14px;color:#5b616b;">${d.pie}${d.marca?.nombre ? `<br>${esc(d.marca.nombre)}` : ""}</p>
</div></div></body></html>`;
}

/** Una captura dentro del correo. «cid:» es el nombre con el que el paso de envío adjunta el archivo. */
const imagen = (archivo: string, alt: string) => `<img src="cid:${archivo}" alt="${alt}" width="552" style="display:block;width:100%;max-width:552px;height:auto;border:1px solid #dde1e6;border-radius:8px;">`;

/** Un aviso, en su recuadro: qué campo es, qué pasa y qué hacer. */
const aviso = (a: DatosDelCorreo["avisos"][number]) => {
  const donde = a.general ? "" : camino(a.donde);
  return `<div style="margin:0 0 12px;padding:16px 18px;border-radius:8px;background:#f1f3f5;">
<p style="margin:0 0 6px;font-size:17px;font-weight:bold;">${esDeTodo(a) ? "Tu web" : esc(mayuscula(a.donde.split(" › ").pop()!))}</p>
<p style="margin:0 0 10px;">${esc(mayuscula(a.que.replace(/ \([^)]*→[^)]*\)/, "")))}.</p>
<p style="margin:0;"><b>Qué hacer:</b> ${esc(mayuscula(a.hacer))}.${donde ? ` ${donde}` : ""}</p></div>`;
};

/** Lo que se ha cambiado, diez cosas como mucho. `ahora`: cómo se llama lo nuevo («Ahora», «Tu cambio»). */
const listaDeCambios = (titulo: string, cambios: DatosDelCorreo["cambios"], ahora: string) => {
  const uno = (c: DatosDelCorreo["cambios"][number]) => `<li style="margin:0 0 6px;"><b>${esc(c.campo)}</b><br>Antes: ${esc(c.antes)}<br>${ahora}: ${esc(c.despues)}</li>`;
  return cambios.length ? `${subtitulo(titulo)}<ul style="margin:0;padding-left:20px;">${cambios.slice(0, 10).map(sinCarpetas).map(uno).join("")}${cambios.length > 10 ? `<li>Y ${cambios.length - 10} más.</li>` : ""}</ul>` : "";
};

/** «Se borra la página «eventos/vendimia.json»» → «vendimia»: el cliente no sabe de archivos. */
const sinArchivo = (e: string) => e.replace(/^(Se borra la página «)(?:[^»]*\/)?([^\/»]+)\.\w+»$/, "$1$2»");

/**
 * El cambio está bien, pero Marcos quiere verlo antes (un precio, una página borrada…). Sin este correo el cliente
 * miraba la web, la veía igual y no sabía por qué; en el mes simulado del 23-12, hasta 23 horas.
 */
function correoDeEspera(d: DatosDelCorreo, espera: string[]): string {
  const varios = (d.sinPublicar ?? 0) > 1;
  const leves = d.avisos.filter((a) => !a.grave);
  return hoja({
    web: d.web,
    marca: d.marca,
    titulo: "Tu cambio está guardado",
    frase: `${esc(d.marca?.nombre || "Quien lleva tu web")} lo mira antes de publicarlo. No tienes que hacer nada: cuando dé el visto bueno, saldrá en tu web.`,
    cuerpo: [
      varios ? `<p style="margin:24px 0 0;"><b>Tienes ${d.sinPublicar} cambios guardados sin publicar.</b> Saldrán juntos.</p>` : "",
      subtitulo("Lo que se va a mirar") + `<ul style="margin:0;padding-left:20px;">${espera.slice(0, 10).map(sinArchivo).map((e) => `<li style="margin:0 0 6px;">${esc(e)}</li>`).join("")}${espera.length > 10 ? `<li>Y ${espera.length - 10} más.</li>` : ""}</ul>`,
      // con varios, el botón podría quitar otro cambio
      d.panel && !varios ? `<p style="margin:14px 0 0;">¿Lo has cambiado sin querer? En <a href="${esc(d.panel)}" style="color:${colorDe(d.marca)};">tu panel</a>, en «Acciones», pulsa «Deshacer mi último cambio».</p>` : "",
      d.adjuntos?.includes("comparacion.png") ? subtitulo("Cómo está tu web y cómo quedaría") + imagen("comparacion.png", "Tu web en el móvil: a la izquierda, como está; a la derecha, con tu cambio") : "",
      leves.length ? subtitulo("Ya que estás, mira también") + leves.map(aviso).join("\n") : "",
      listaDeCambios("Lo que has cambiado", d.cambios, "Tu cambio"),
    ].filter(Boolean).join("\n"),
    pie: "¿Corre prisa o tienes dudas? Responde a este correo.",
  });
}

export function htmlDelCorreo(d: DatosDelCorreo): string {
  // si ya se dice qué foto falta y en qué campo, el aviso de «una página enlaza una foto que no existe» es el mismo
  const fotoYaDicha = d.avisos.some((a) => a.grave && !esDeTodo(a) && /no existe/.test(a.que));
  if (d.espera?.length) return correoDeEspera(d, d.espera);
  const publicado = !d.avisos.some((a) => a.grave);
  const graves = d.avisos.filter((a) => a.grave && !(fotoYaDicha && esDeTodo(a) && /^una página enlaza/.test(a.que)));
  const leves = d.avisos.filter((a) => !a.grave);
  // con varios cambios parados, el botón quitaría el último, que puede ser bueno (mes simulado del 23-12: así se perdían)
  const varios = !publicado && (d.sinPublicar ?? 0) > 1;
  const cuerpo = [
    varios ? `<p style="margin:24px 0 0;"><b>Tienes ${d.sinPublicar} cambios guardados sin publicar.</b> Saldrán todos en cuanto corrijas esto.${d.panel ? " Es mejor corregir que deshacer: el botón «Deshacer mi último cambio» quita solo lo último que guardaste, y el fallo puede venir de antes." : ""}</p>` : "",
    publicado ? subtitulo("Lo que hemos visto") : subtitulo(graves.length === 1 ? "Corrige esto y guarda otra vez" : `Corrige estas ${graves.length} cosas y guarda otra vez`),
    ...(publicado ? leves : graves).map(aviso),
    d.panel ? `<p style="margin:20px 0 0;"><a href="${esc(d.panel)}" style="display:inline-block;padding:13px 22px;border-radius:8px;background:${colorDe(d.marca)};color:#ffffff;font-weight:bold;text-decoration:none;">Abrir mi panel</a></p>` : "",
    // el botón lo pone el Guardián en «Acciones»: una foto borrada, por ejemplo, vuelve con él (probado en Pages CMS el 23-12-2026)
    d.panel && !publicado && !varios ? `<p style="margin:14px 0 0;">¿Prefieres dejarlo como estaba? En tu panel, en «Acciones», pulsa «Deshacer mi último cambio».</p>` : "",
    d.adjuntos?.includes("panel.png") ? subtitulo("El campo, en tu panel") + imagen("panel.png", "Dibujo de tu panel con el campo que hay que corregir marcado en rojo") : "",
    d.adjuntos?.includes("comparacion.png")
      ? subtitulo(publicado ? "Cómo se veía y cómo se ve ahora" : "Cómo está tu web y cómo quedaría") + imagen("comparacion.png", `Tu web en el móvil: a la izquierda, como ${publicado ? "estaba" : "está"}; a la derecha, con tu cambio`)
      : "",
    !publicado && leves.length ? subtitulo("Ya que estás, mira también") + leves.map(aviso).join("\n") : "",
    listaDeCambios(publicado ? "Lo que has cambiado" : "Lo que habías cambiado", d.cambios, publicado ? "Ahora" : "Tu cambio"),
  ];
  return hoja({
    web: d.web,
    marca: d.marca,
    titulo: publicado ? "Tu cambio ya está en la web" : "Tu cambio no se ha publicado",
    frase: publicado ? "Pero mira esto, por si no es lo que querías. Si está bien así, no tienes que hacer nada." : "Tu web sigue como estaba y nadie ha visto nada raro.",
    cuerpo: cuerpo.filter(Boolean).join("\n"),
    pie: `${publicado ? "¿Tienes dudas?" : "¿No sabes cómo arreglarlo?"} Responde a este correo y lo vemos.`,
  });
}

/** El correo que acompaña al PDF del informe del mes: las cifras a la vista y el resto, en el PDF. */
export function correoDelInforme(d: { web: string; mes: string; cifras: { n: number; que: string }[]; marca?: DatosDelCorreo["marca"] }): string {
  return hoja({
    web: d.web,
    marca: d.marca,
    titulo: `Tu web en ${d.mes}`,
    frase: d.cifras.length ? "Esto es lo que ha pasado este mes." : "Este mes no ha habido cambios.",
    cuerpo: [
      ...d.cifras.map((c) => `<p style="margin:20px 0 0;"><b style="font-size:28px;line-height:1.15;">${c.n}</b> ${esc(c.que)}</p>`),
      `<p style="margin:24px 0 0;">En el PDF adjunto tienes el detalle, para leerlo o guardarlo.</p>`,
    ].join("\n"),
    pie: "¿Tienes dudas o quieres cambiar algo? Responde a este correo.",
  });
}

/**
 * El mismo correo solo con texto. Lo enseñan los relojes, los lectores de pantalla y los programas antiguos, y los
 * filtros de correo no deseado desconfían de los correos que no la llevan. Sale del HTML para que digan siempre lo mismo.
 */
export function textoDelCorreo(html: string): string {
  return html
    .replace(/<head>[^]*?<\/head>/, "")
    .replace(/\n/g, " ")
    .replace(/<a href="([^"]*)"[^>]*>(.*?)<\/a>/g, "$2: $1")
    .replace(/<img [^>]*alt="([^"]*)"[^>]*>/g, "($1)\n")
    .replace(/<h2/g, "\n\n<h2")
    .replace(/<li[^>]*>/g, "\n- ")
    .replace(/<br>|<\/h2>/g, "\n")
    .replace(/<\/(p|h1|ul|div)>/g, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
    .split("\n").map((l) => l.trim()).join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim() + "\n";
}
