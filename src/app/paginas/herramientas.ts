// «Herramientas» (rondas 8 y 9): lo que le ahorra a Marcos trabajo a mano, aparte de vigilar. Sus pantallas y la
// portada. Todas funcionan igual: se elige la web, se ve qué va a cambiar y se propone en GitHub; nada cambia
// hasta que él lo acepta. Aquí solo están las pantallas; lo que hace cada una está en su archivo:
//   aviso con fechas → poner-aviso.ts     buscar y cambiar → buscar.ts     Excel → tabla.ts
//   examen de una web → src/examen/       fotos ligeras → aligerar.ts
import { type Dirent, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { archivosDelPanel, textosDelPanel } from "../../guardian/cambios.js";
import { escribirDatos, leerDatos } from "../../cliente-torpe/datos.js";
import type { CampoPanel } from "../../cliente-torpe/panel.js";
import { AREAS, veredicto, type Examen } from "../../examen/puntuar.js";
import { compararWebs, htmlDeLaComparacion, type ExamenGuardado } from "../../examen/comparar.js";
import { pdfDelInforme } from "../informe-pdf.js";
import { fotosSinUsar, type SinUsar } from "../sin-usar.js";
import { sitio } from "../../examen/informe.js";
import { lineasDeRedireccion, type Mudanza } from "../../mudanza/mudanza.js";
import { dondeSePublica } from "../../guardian/aviso-web.js";
import { qrSvg } from "../../carta/qr.js";
import { A_MANO, listaDeEntrega } from "../../entrega/lista.js";
import { estadoWeb } from "../estado.js";
import type { Aligerado } from "../aligerar.js";
import { buscarEnTextos, cambiarTexto, trozo, type TextoDelPanel } from "../buscar.js";
import { bajarContenido, leerVarios, listaDeArchivos } from "../contenido-web.js";
import { abrirPullRequest, ErrorGitHub, leerArchivo, leerBinario, versionesDe } from "../github.js";
import { DIBUJOS_ESTADO, ICONOS_MENU } from "../iconos.js";
import { archivoMiniatura } from "../miniatura.js";
import { archivosDelAviso } from "../poner-aviso.js";
import { buscarWeb, leerWebs, type Web } from "../registro.js";
import { aplicarTabla, destinos, emparejarColumnas, leerTabla, revisarTabla, type Destino } from "../tabla.js";
import { claveRecuperable, fotosQueFaltan, loQueHabia, meses, recuperar, type Recuperable } from "../tiempo.js";
import { enCurso, lanzar, type Tarea } from "../tareas.js";
import { bloque, chip, crudo, cuantos, fallo, fecha, html, inicial, mayuscula, num, pagina, punto, vacio, type Html } from "../vista.js";

/** Solo las webs que son suyas o de un cliente: en las del experimento no se propone nada. */
type ConRepo = Web & { repo: string };
export const webs = () => leerWebs().filter((w): w is ConRepo => !!w.repo && w.tipo !== "ajena");
export const webDe = (id: string | undefined) => webs().find((w) => w.id === id) ?? (webs().length === 1 ? webs()[0] : undefined);
const DIBUJO_BIEN = `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.bien}</svg>`;

export function pantalla(titulo: string, subtitulo: string, cuerpo: Html): string {
  return pagina({
    titulo,
    seccion: "herramientas",
    cuerpo: html`<div class="banda"><div class="migas"><a href="/herramientas">Herramientas</a> / ${titulo}</div><div class="encabezado"><div><h1>${titulo}</h1><p class="subtitulo">${subtitulo}</p></div></div></div>${cuerpo}`,
  });
}

export const elegirWeb = (ruta: string, actual?: Web) =>
  html`<nav class="elegir-web" aria-label="Elige una web">${webs().map((x) => html`<a href="${ruta}?web=${x.id}"${crudo(x.id === actual?.id ? ' aria-current="true"' : "")}>${inicial(x.nombre)}${x.nombre}</a>`)}</nav>${actual ? "" : html`<p class="nota">Elige la web.</p>`}`;

export const sinWebs = () => vacio("Aún no hay ninguna web", "Añade una web con su repositorio de GitHub para usar esta herramienta.", ["/anadir", "Añadir web"], "sin-webs");

/** Lo que falla al hablar con GitHub, dicho siempre igual. */
export function noSePudo(titulo: string, e: any, volver: string): Html {
  return e instanceof ErrorGitHub && [401, 403].includes(e.estado)
    ? fallo("GitHub no deja proponer el cambio", "El token necesita permiso de escritura en «Contents» y «Pull requests» de este repositorio.", ["/token", "Cambiar el token"], e.message)
    : fallo(titulo, e?.message ?? String(e), [volver, "Volver"]);
}

/** Una rama nueva cada vez: así una propuesta sin aceptar no se machaca con la siguiente. */
const ramaNueva = (que: string) => `guardian-${que}-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}`;

const propuestaLista = (texto: string, url: string) =>
  html`${bloque("bien", DIBUJO_BIEN, "Propuesta lista", texto)}<p class="acciones-herramienta"><a class="boton boton-principal" href="${url}">Abrir en GitHub</a> <a class="boton" href="/herramientas">Volver a Herramientas</a></p>`;

// ───────────────────────── Portada ─────────────────────────

// Cada dibujo enseña lo que hace la herramienta (decorativos: el texto de la tarjeta ya lo dice)
const HERRAMIENTAS: { ruta: string; nueva?: boolean; nombre: string; que: string; dibujo: Html }[] = [
  {
    ruta: "revision",
    nombre: "Revisión semanal",
    que: "Seguridad, enlaces, Google y faltas en tus webs publicadas. Te dice solo lo que es nuevo.",
    dibujo: html`<div class="dib-revision"><p><mark>Nuevo</mark><span></span></p><p class="si"><i></i><s></s></p><p class="si"><i></i><s></s></p></div>`,
  },
  {
    ruta: "aviso",
    nombre: "Aviso con fechas",
    que: "«Cerrado del 1 al 15 de agosto». El cliente lo escribe en su panel; sale y se quita solo.",
    dibujo: html`<div class="dib-web"><i></i><i></i><i></i><span>Cerrado del 1 al 15 de agosto</span></div>`,
  },
  {
    ruta: "tiempo",
    nombre: "Máquina del tiempo",
    que: "Elige un día y mira qué decía la web. Recupera un texto o algo borrado sin perder lo nuevo.",
    dibujo: html`<div class="dib-tiempo">${Array.from({ length: 21 }, (_, i) => html`<i${crudo([3, 8, 9, 17].includes(i) ? ' class="hay"' : i === 12 ? ' class="este"' : "")}></i>`)}</div>`,
  },
  {
    ruta: "excel",
    nombre: "Cargar un Excel",
    que: "Pega la carta o el catálogo que te manda el cliente. Se revisa celda a celda y entra de golpe.",
    dibujo: html`<div class="dib-tabla"><b>Plato</b><b>Precio</b><span>Gazpacho</span><span>6,50</span><span>Pisto</span><span>8,00</span><span class="mal">Ajo blanco</span><span class="mal">seis</span></div>`,
  },
  {
    ruta: "buscar",
    nombre: "Buscar y cambiar",
    que: "Un teléfono, un año o una marca en los textos de todas tus webs a la vez.",
    dibujo: html`<div class="dib-buscar"><p>Abierto desde <mark>2025</mark> en Madridejos</p><p>Tarifas de <mark>2025</mark></p><p>Temporada <mark>2025</mark> completa</p></div>`,
  },
  {
    ruta: "carta",
    nombre: "Carta e impresos con QR",
    que: "La carta o el catálogo en PDF, con lo que hay en el panel. El QR lleva a la web.",
    dibujo: html`<div class="dib-carta"><b>Carta</b><p><span>Gazpacho</span><i></i><span>6,50</span></p><p><span>Pisto</span><i></i><span>8,00</span></p><p><span>Flan</span><i></i><span>3,50</span></p>${crudo(qrSvg("https://a.es"))}</div>`,
  },
  {
    ruta: "examen",
    nueva: true,
    nombre: "Examinar una web",
    que: "La de cualquiera, solo con su dirección. Nota, fallos, comparación con otras y, si interesa, el presupuesto. Todo en PDF.",
    dibujo: html`<div class="dib-nota"><b>64</b><div><i style="--v:90%"></i><i style="--v:45%"></i><i style="--v:72%"></i><i style="--v:30%"></i></div></div>`,
  },
  {
    ruta: "maqueta",
    nueva: true,
    nombre: "Así quedaría tu web",
    que: "El nombre de un negocio, unas fotos y ya tienes su portada para enseñársela. Si dice que sí, esa misma es su web.",
    dibujo: html`<div class="dib-maqueta"><div><b>Casa Remedios</b><i></i></div><div><b>Casa<br>Remedios</b><i></i></div></div>`,
  },
  {
    ruta: "clientes",
    nueva: true,
    nombre: "Clientes y cobros",
    que: "En qué punto está cada uno, qué toca hacer hoy y qué te deben. Te avisa en Pendiente.",
    dibujo: html`<div class="dib-clientes"><p><span>Bar Olmo</span><i style="--v:80%"></i></p><p><span>Taller Ruiz</span><i style="--v:45%"></i></p><p><span>Casa Lola</span><i style="--v:20%"></i></p></div>`,
  },
  {
    ruta: "nueva",
    nueva: true,
    nombre: "Presupuesto y encargo",
    que: "Tipo de web, extras y tus precios. Sale el presupuesto y, cuando acepta, la hoja de encargo para firmar.",
    dibujo: html`<div class="dib-carta dib-cuenta"><b>Web nueva</b><p><span>Restaurante</span><i></i><span>···</span></p><p><span>Logo</span><i></i><span>···</span></p><p><strong>Total</strong><i></i><strong>··· €</strong></p></div>`,
  },
  {
    ruta: "material",
    nueva: true,
    nombre: "Lo que falta del cliente",
    que: "Fotos, textos, precios… Marcas lo que llega y el recordatorio se escribe solo.",
    dibujo: html`<div class="dib-lista"><span class="si"><i></i>El logo</span><span class="si"><i></i>La carta con precios</span><span><i></i>Las fotos</span></div>`,
  },
  {
    ruta: "panel",
    nueva: true,
    nombre: "Ponerle panel a una web",
    que: "Una web hecha en HTML pasa a tener panel: textos, fotos y tarjetas que el cliente cambia solo. Se ve igual.",
    dibujo: html`<div class="dib-panel"><div><i></i><i></i><i></i></div><b></b><div><span>Título</span><span>Foto</span><span>Precio</span></div></div>`,
  },
  {
    ruta: "mudanza",
    nueva: true,
    nombre: "Mudanza de web",
    que: "Cambias la web vieja por una nueva: qué direcciones se perderían y a dónde llevar cada una.",
    dibujo: html`<div class="dib-mudanza"><span>/contact</span><b>→</b><span class="si">/contacto</span><span>/la-carta-2019</span><b>→</b><span class="si">/carta</span><span>/about-us</span><b>→</b><span class="si">/el-bar</span></div>`,
  },
  {
    ruta: "legal",
    nueva: true,
    nombre: "Páginas legales",
    que: "Aviso legal, privacidad y cookies con los datos del negocio y lo que de verdad usa su web.",
    dibujo: html`<div class="dib-legal"><b>Aviso legal</b><i></i><i></i><i></i><p><span>Rechazar</span><span>Aceptar</span></p></div>`,
  },
  {
    ruta: "entrega",
    nueva: true,
    nombre: "Entregar una web",
    que: "Lo que se olvida al publicar, comprobado solo, y una guía en PDF para que el cliente use su panel.",
    dibujo: html`<div class="dib-lista"><span class="si"><i></i>Tiene candado</span><span class="si"><i></i>Sale en Google</span><span><i></i>Probar el formulario</span></div>`,
  },
  {
    ruta: "resenas",
    nueva: true,
    nombre: "Cartel para pedir reseñas",
    que: "Un cartel o tarjetas con un QR que abre la reseña en Google. Un detalle para dar al entregar la web.",
    dibujo: html`<div class="dib-resenas"><b>¿Has estado a gusto?</b>${crudo(qrSvg("https://g.page/r/x"))}</div>`,
  },
  {
    ruta: "demo",
    nueva: true,
    nombre: "Enséñalo",
    que: "Un bar inventado que cualquiera puede romper delante de ti. El Guardián lo revisa en segundos, sin internet.",
    dibujo: html`<div class="dib-demo"><p>Casa Olmo</p><p class="roto">Restaurante Casa Ol</p></div>`,
  },
  {
    ruta: "fotos",
    nombre: "Aligerar fotos",
    que: "Reduce de una vez las fotos que hacen lenta una web y encuentra las que ya nadie usa.",
    dibujo: html`<div class="dib-peso"><span style="--v:100%">5,2 MB</span><span class="bien" style="--v:16%">0,6 MB</span></div>`,
  },
];

const tarjetas = (hs: typeof HERRAMIENTAS) =>
  html`<ul class="herramientas de-${hs.length}">${hs.map((h) => html`<li><a class="herramienta" href="/herramientas/${h.ruta}"><div class="herramienta-dibujo" aria-hidden="true">${h.dibujo}</div><h3>${h.nombre}</h3><p>${h.que}</p></a></li>`)}</ul>`;

export function portadaHerramientas(): string {
  return pagina({
    titulo: "Herramientas",
    seccion: "herramientas",
    cuerpo: html`<div class="banda"><div class="encabezado"><div><h1>Herramientas</h1><p class="subtitulo">Trabajo que ya no haces a mano. Todo se propone en GitHub: nada cambia hasta que lo aceptas.</p></div></div></div>
      <h2 class="grupo-herramientas">Con las webs que ya llevas</h2>${tarjetas(HERRAMIENTAS.filter((h) => !h.nueva))}
      <h2 class="grupo-herramientas">Para conseguir y entregar webs</h2>${tarjetas(HERRAMIENTAS.filter((h) => h.nueva))}`,
  });
}

// ───────────────────────── Aviso con fechas ─────────────────────────

/** ¿Se ve hoy el aviso? Las fechas del panel son «2026-08-01» y se comparan como textos. */
export function estadoDelAviso(a: { texto?: string; desde?: string; hasta?: string }, hoy: string): { tono: "bien" | "neutro" | "acento"; que: string } {
  if (!a.texto?.trim()) return { tono: "neutro", que: "No hay ningún aviso escrito" };
  if (a.desde && hoy < a.desde.slice(0, 10)) return { tono: "acento", que: `Saldrá solo el ${fecha(a.desde, false)}` };
  if (a.hasta && hoy > a.hasta.slice(0, 10)) return { tono: "neutro", que: `Se quitó solo el ${fecha(a.hasta, false)}` };
  return { tono: "bien", que: a.hasta ? `Se está viendo, hasta el ${fecha(a.hasta, false)}` : "Se está viendo (sin fecha de fin)" };
}

export async function paginaAviso(id?: string): Promise<string> {
  const w = webDe(id);
  let cuerpo = html``;
  if (w)
    try {
      const archivos = await listaDeArchivos(w.repo, "contenido");
      const puesto = archivos.find((a) => /(^|\/)aviso\.json$/.test(a.ruta) && archivos.some((b) => b.ruta === a.ruta.replace(/json$/, "js")));
      if (puesto) {
        const a = JSON.parse((await leerArchivo(w.repo, puesto.ruta, "contenido")) || "{}");
        const e = estadoDelAviso(a, new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" }));
        cuerpo = html`<section class="bloque"><h2>${punto(e.tono)} ${e.que}</h2>${a.texto ? html`<blockquote class="aviso-puesto">${a.texto}</blockquote>` : ""}<p>Lo escribe el cliente en su panel, en «Aviso con fechas»: el texto y, si quiere, desde y hasta qué día.</p><p><a class="boton" href="https://app.pagescms.org/github/${w.repo}/contenido">Abrir el panel</a></p></section>`;
      } else
        cuerpo = html`<div class="dos-columnas">
          <form class="formulario" method="post" action="/herramientas/aviso" data-espera="Preparando…">
            <input type="hidden" name="web" value="${w.id}">
            <div class="campo"><label for="color">Color del aviso</label><input type="color" id="color" name="color" value="#1f2937" data-muestra><div class="ayuda">El que pegue con la web. La letra sale blanca o negra, la que mejor se lea.</div></div>
            <div class="campo"><label for="ejemplo">Prueba un texto</label><input type="text" id="ejemplo" value="Cerrado por vacaciones del 1 al 15 de agosto" maxlength="160" data-texto-muestra><div class="ayuda">Solo para verlo aquí. El de verdad lo escribe el cliente en su panel.</div></div>
            <div><button class="boton boton-principal" type="submit">Poner el aviso en esta web</button></div>
          </form>
          <figure class="muestra-aviso" id="muestra">${existsSync(archivoMiniatura(w.id)) ? html`<img src="/web/${w.id}/portada.jpg" alt="Portada de ${w.nombre}">` : ""}<figcaption><span>Cerrado por vacaciones del 1 al 15 de agosto</span><b aria-hidden="true">×</b></figcaption></figure>
        </div>`;
    } catch (e) {
      cuerpo = noSePudo("No se ha podido leer la web", e, "/herramientas");
    }
  return pantalla("Aviso con fechas", "Un aviso que sale el día que toca y se quita solo. Sin cookies y sin servicios de fuera.", webs().length ? html`${elegirWeb("/herramientas/aviso", w)}${cuerpo}` : sinWebs());
}

export async function proponerAviso(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  if (!w) return paginaAviso();
  let cuerpo: Html;
  try {
    const color = /^#[0-9a-f]{6}$/i.test(v.color ?? "") ? v.color : "#1f2937";
    // va a «main» porque cambia el código de la web, no lo que escribe el cliente; el Guardián lo pasa a «contenido»
    const archivos = await listaDeArchivos(w.repo, "main", true);
    const panel = await leerArchivo(w.repo, ".pages.yml", "main", true);
    if (!panel) throw new Error("Esta web no tiene panel (.pages.yml).");
    const salida = JSON.parse((await leerArchivo(w.repo, ".guardian.json", "main", true)) ?? "{}").salida ?? ".";
    const r = await archivosDelAviso({ archivos, salida, panel, color, leer: (rutas) => leerVarios(w.repo, rutas, "main", true) });
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("aviso"),
      titulo: "Aviso con fechas en el panel",
      cuerpo: ["Añade al panel el apartado «Aviso con fechas»: el cliente escribe el texto y, si quiere, desde y hasta qué día. La web lo enseña solo esos días.", "", `Se carga desde: ${r.paginas.map((p) => `\`${p}\``).join(", ")}`, "", "Mientras no haya nada escrito, la web se ve igual que antes."].join("\n"),
      archivos: r.archivos,
    });
    cuerpo = propuestaLista(`Al aceptarla, el panel de ${w.nombre} tendrá el apartado «Aviso con fechas». Hasta que el cliente escriba algo, la web se ve igual.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se ha podido poner el aviso", e, `/herramientas/aviso?web=${w.id}`);
  }
  return pantalla("Aviso con fechas", w.nombre, cuerpo);
}

// ───────────────────────── Máquina del tiempo ─────────────────────────

const NOMBRE_MES = (mes: string) => mayuscula(new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }));

/** Las dos versiones bajadas a este ordenador y lo que había entonces y hoy no está igual. */
async function compararVersion(w: ConRepo, sha: string, fresco = false) {
  const [antes, ahora] = [await bajarContenido(w.repo, sha), await bajarContenido(w.repo, "contenido", fresco)];
  return { antes, ahora, cosas: loQueHabia(antes.carpeta, ahora.carpeta) };
}

const TIPOS_RECUPERABLES: [Recuperable["tipo"], string][] = [["borrado", "Se quitó de una lista"], ["pagina", "Páginas borradas"], ["cambiado", "Decía otra cosa"]];

export async function paginaTiempo(id?: string, sha?: string): Promise<string> {
  const w = webDe(id);
  let cuerpo = html``;
  if (w)
    try {
      const versiones = await versionesDe(w.repo);
      const v = versiones.find((x) => x.sha === sha);
      const calendario = html`<div class="calendario">${meses(versiones).slice(0, 6).map((m) => html`<section><h2>${NOMBRE_MES(m.mes)}</h2><div class="dias" style="--hueco:${m.hueco + 1}">${m.dias.map((d) =>
        d.sha
          ? html`<a href="/herramientas/tiempo?web=${w.id}&version=${d.sha}" class="con-${Math.min(3, d.cambios)}"${crudo(v && d.sha === v.sha ? ' aria-current="true"' : "")} aria-label="${d.dia} de ${NOMBRE_MES(m.mes).toLowerCase()}, ${cuantos(d.cambios, "cambio", "cambios")}">${d.dia}</a>`
          : html`<span>${d.dia}</span>`,
      )}</div></section>`)}</div>`;
      if (!v) cuerpo = html`<p class="nota">Los días en lima tienen cambios. Pulsa uno para ver cómo quedó la web al acabar ese día.</p>${calendario}`;
      else {
        const { cosas } = await compararVersion(w, v.sha);
        const cuando = fecha(v.fecha, false);
        cuerpo = html`
          <p><a class="boton" href="/herramientas/tiempo?web=${w.id}">Elegir otro día</a></p>
          ${
            cosas.length
              ? html`<form method="post" action="/herramientas/tiempo" data-espera="Preparando…"><input type="hidden" name="web" value="${w.id}"><input type="hidden" name="version" value="${v.sha}">
            <p class="cuantos">El <strong>${cuando}</strong> había ${cuantos(cosas.length, "cosa que hoy no está igual", "cosas que hoy no están igual")}. Marca lo que quieras recuperar; lo demás no se toca.</p>
            ${TIPOS_RECUPERABLES.map(([tipo, titulo]) => {
              const suyas = cosas.filter((c) => c.tipo === tipo);
              return suyas.length
                ? html`<section class="bloque encontrados recuperables"><h2>${titulo}</h2>${suyas.slice(0, 100).map((c) => html`<label><input type="checkbox" name="${claveRecuperable(c)}" value="si"><span><small>${c.etiqueta}</small><span class="recortado">${c.antes}</span>${tipo === "cambiado" ? html`<span class="recortado hoy">Hoy: ${c.ahora}</span>` : ""}</span></label>`)}${suyas.length > 100 ? html`<p class="nota">Y ${suyas.length - 100} más.</p>` : ""}</section>`
                : "";
            })}
            <p class="acciones-herramienta"><button class="boton boton-principal" type="submit">Recuperar lo marcado</button></p></form>`
              : bloque("bien", DIBUJO_BIEN, "No se ha perdido nada", `Todo lo que había el ${cuando} sigue igual hoy. Lo que haya de más se añadió después.`)
          }`;
      }
    } catch (e) {
      cuerpo = noSePudo("No se han podido leer las versiones", e, `/herramientas/tiempo?web=${w.id}`);
    }
  return pantalla("Máquina del tiempo", "Lo que ha escrito el cliente en su panel, tal como estaba cualquier día.", webs().length ? html`${elegirWeb("/herramientas/tiempo", w)}${cuerpo}` : sinWebs());
}

export async function proponerRecuperar(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  if (!w || !/^\w{6,40}$/.test(v.version ?? "")) return paginaTiempo(v.web);
  const volver = `/herramientas/tiempo?web=${w.id}&version=${v.version}`;
  let cuerpo: Html;
  try {
    const { antes, ahora, cosas } = await compararVersion(w, v.version, true);
    const elegidas = cosas.filter((c) => v[claveRecuperable(c)]);
    if (!elegidas.length) throw new Error("No has marcado nada, o el cliente lo ha vuelto a cambiar mientras tanto.");
    const archivos = new Map<string, Buffer>(recuperar(ahora.carpeta, antes.carpeta, elegidas).map((a) => [a, readFileSync(join(ahora.carpeta, a))]));
    for (const f of fotosQueFaltan(elegidas, antes.archivos.map((a) => a.ruta), ahora.archivos.map((a) => a.ruta))) archivos.set(f, await leerBinario(w.repo, antes.archivos.find((a) => a.ruta === f)!.sha));
    const cuando = fecha((await versionesDe(w.repo)).find((x) => x.sha === v.version)?.fecha, false);
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("recuperar"),
      base: "contenido",
      titulo: `Recuperar ${cuantos(elegidas.length, "cosa", "cosas")}${cuando ? ` del ${cuando}` : ""}`,
      cuerpo: ["Vuelve a poner esto, sin quitar nada de lo que se ha añadido después:", "", ...elegidas.slice(0, 100).map((c) => `- ${c.etiqueta}`), "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
      archivos,
    });
    cuerpo = propuestaLista(`${mayuscula(cuantos(elegidas.length, "cosa recuperada", "cosas recuperadas"))} en ${w.nombre}. Al aceptarla, el Guardián revisa la web y la publica.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se ha podido recuperar", e, volver);
  }
  return pantalla("Máquina del tiempo", w.nombre, cuerpo);
}

// ───────────────────────── Buscar y cambiar ─────────────────────────

/** Todos los textos del panel de una web, tal como están en «contenido». */
async function textosDe(w: ConRepo, fresco = false) {
  const c = await bajarContenido(w.repo, "contenido", fresco);
  const archivos = archivosDelPanel(c.carpeta, ".pages.yml").filter((a) => existsSync(join(c.carpeta, a.archivo)));
  return { carpeta: c.carpeta, textos: textosDelPanel(c.carpeta, archivos) as TextoDelPanel[] };
}
const claveDe = (t: TextoDelPanel) => `${t.archivo}|${JSON.stringify(t.ruta)}`;

export async function paginaBuscar(q = ""): Promise<string> {
  q = q.trim().slice(0, 200);
  let resultado = html``;
  if (q.length > 1) {
    const todas = await Promise.all(
      webs().map(async (w) => {
        try {
          return { w, hay: buscarEnTextos((await textosDe(w)).textos, q) };
        } catch (e: any) {
          return { w, hay: [], error: e.message as string };
        }
      }),
    );
    const total = todas.reduce((s, x) => s + x.hay.length, 0);
    const conAlgo = todas.filter((x) => x.hay.length);
    const sinLeer = todas.filter((x) => x.error);
    resultado = html`
      ${sinLeer.length ? html`<p class="nota">${punto("aviso")} No se ha podido mirar en ${sinLeer.map((x) => x.w.nombre).join(" ni en ")}.</p>` : ""}
      ${
        !total
          ? vacio(`«${q}» no sale en ninguna web`, "Se busca en lo que se escribe desde el panel, sin fijarse en tildes ni mayúsculas. El código de las webs no se mira.")
          : html`<form method="post" action="/herramientas/buscar" data-espera="Proponiendo…">
        <input type="hidden" name="q" value="${q}">
        <p class="cuantos"><strong>${cuantos(total, "texto", "textos")}</strong> en ${cuantos(conAlgo.length, "web", "webs")}</p>
        ${conAlgo.map(({ w, hay }) => html`<section class="bloque encontrados"><h2>${w.nombre}</h2>${hay.slice(0, 200).map((t) => {
          const p = trozo(t.valor, q);
          return html`<label><input type="checkbox" name="${w.id}|${claveDe(t)}" value="si" checked><span><small>${t.etiqueta}${t.veces > 1 ? ` · ${t.veces} veces` : ""}</small>${p.antes}<mark>${p.encontrado}</mark>${p.despues}</span></label>`;
        })}${hay.length > 200 ? html`<p class="nota">Y ${hay.length - 200} más: busca algo más concreto.</p>` : ""}</section>`)}
        <div class="formulario cambiar-por"><div class="campo"><label for="nuevo">Cambiar lo marcado por</label><input type="text" id="nuevo" name="nuevo" required maxlength="500" autocomplete="off"></div><div><button class="boton boton-principal" type="submit">Proponer el cambio</button></div></div>
      </form>`
      }`;
  }
  return pantalla(
    "Buscar y cambiar",
    "En los textos que se escriben desde el panel, en todas tus webs a la vez.",
    webs().length
      ? html`<form class="buscador" method="get" action="/herramientas/buscar" role="search"><label class="solo-lector" for="q">Qué buscar</label><input type="search" id="q" name="q" value="${q}" required minlength="2" placeholder="Un teléfono, un año, un nombre…" autocomplete="off"><button class="boton boton-principal" type="submit">Buscar</button></form>${resultado}`
      : sinWebs(),
  );
}

/** Pone un valor en un sitio de los datos («servicios», 2, «nombre»). */
export function ponerValor(datos: any, ruta: (string | number)[], valor: unknown) {
  let o = datos;
  for (const k of ruta.slice(0, -1)) o = o[k];
  o[ruta[ruta.length - 1]] = valor;
}

export async function proponerCambio(v: Record<string, string>): Promise<string> {
  const { q = "", nuevo = "" } = v;
  const volver = `/herramientas/buscar?q=${encodeURIComponent(q)}`;
  const hechas: Html[] = [];
  for (const w of webs()) {
    const elegidos = new Set(Object.keys(v).filter((k) => k.startsWith(`${w.id}|`)).map((k) => k.slice(w.id.length + 1)));
    if (!elegidos.size || !q.trim() || !nuevo.trim()) continue;
    try {
      const { carpeta, textos } = await textosDe(w, true);
      const cambios = buscarEnTextos(textos, q).filter((t) => elegidos.has(claveDe(t)));
      if (!cambios.length) throw new Error("Esos textos han cambiado mientras tanto. Vuelve a buscar.");
      const archivos = new Map<string, Buffer>();
      for (const archivo of new Set(cambios.map((t) => t.archivo))) {
        const suyos = cambios.filter((t) => t.archivo === archivo);
        const datos = leerDatos(join(carpeta, archivo), suyos[0].formato);
        for (const t of suyos) ponerValor(datos, t.ruta, cambiarTexto(t.valor, q, nuevo));
        escribirDatos(join(carpeta, archivo), suyos[0].formato, datos);
        archivos.set(archivo, readFileSync(join(carpeta, archivo)));
      }
      const url = await abrirPullRequest(w.repo, {
        rama: ramaNueva("buscar"),
        base: "contenido",
        titulo: `Cambiar «${q.slice(0, 40)}» por «${nuevo.slice(0, 40)}»`,
        cuerpo: [`En ${cuantos(cambios.length, "texto", "textos")}:`, "", ...cambios.slice(0, 100).map((t) => `- ${t.etiqueta}`), "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
        archivos,
      });
      hechas.push(html`<li>${punto("bien")}<div><strong>${w.nombre}</strong><p>${cuantos(cambios.length, "texto cambiado", "textos cambiados")}</p></div><a class="boton boton-principal" href="${url}">Abrir en GitHub</a></li>`);
    } catch (e: any) {
      hechas.push(html`<li>${punto("mal")}<div><strong>${w.nombre}</strong><p>${e.message}</p></div><a class="boton" href="${volver}">Volver</a></li>`);
    }
  }
  return pantalla(
    "Buscar y cambiar",
    `«${q}» por «${nuevo}»`,
    hechas.length ? html`<ul class="propuestas">${hechas}</ul><p class="nota">Cada web tiene su propuesta. Al aceptarla, el Guardián la revisa antes de publicar.</p>` : fallo("No se ha cambiado nada", "Marca algún texto y escribe por qué se cambia.", [volver, "Volver"]),
  );
}

// ───────────────────────── Cargar un Excel ─────────────────────────

/** «Fecha (opcional; sin fecha sale la primera)» → «Fecha»: en la hoja solo hace falta el nombre. */
const nombreCorto = (c: CampoPanel) => (c.label ?? c.name).replace(/\s*\([^)]*\)/g, "").trim() || c.name;

const ayudaCampo = (c: CampoPanel): string => {
  const o = (c.options ?? {}) as Record<string, any>;
  return [
    c.required ? "obligatorio" : "",
    c.type === "number" ? "número" : c.type === "date" ? "día/mes/año" : c.type === "boolean" ? "sí o no" : c.type === "select" ? (o.values ?? []).map((x: any) => x?.label ?? x?.value ?? x).join(" / ") : c.type === "image" ? "ruta de una foto ya subida" : o.maxlength ? `hasta ${o.maxlength} letras` : "",
  ].filter(Boolean).join(", ");
};

/** La hoja en blanco para mandársela al cliente: con «;», que es como abre los CSV el Excel en español. */
export async function plantillaExcel(id: string, destino: string): Promise<{ datos: Buffer; nombre: string } | undefined> {
  const w = webDe(id);
  if (!w) return undefined;
  const { carpeta } = await bajarContenido(w.repo);
  const d = destinos(carpeta, ".pages.yml").find((x) => x.id === destino);
  if (!d) return undefined;
  const celda = (t: string) => (/[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
  // la marca del principio (BOM) hace que Excel lea bien las tildes
  return { datos: Buffer.from("\uFEFF" + d.campos.map((c) => celda(nombreCorto(c))).join(";") + "\r\n"), nombre: `${w.id}-${d.etiqueta.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "tabla"}.csv` };
}

/** El formulario y, si ya se ha pegado algo, la tabla revisada. */
export async function paginaExcel(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  let cuerpo = html``;
  if (w)
    try {
      const { carpeta } = await bajarContenido(w.repo);
      const sitios = destinos(carpeta, ".pages.yml");
      const d = sitios.find((x) => x.id === v.destino) ?? sitios[0];
      cuerpo = !d
        ? vacio("Esta web no tiene ninguna lista", "En su panel no hay ningún apartado donde se puedan añadir varias cosas (platos, noticias, servicios…).")
        : v.tabla?.trim()
          ? tablaRevisada(w, d, v)
          : html`
        <nav class="filtros-sueltos" aria-label="Dónde se carga">${sitios.map((x) => html`<a href="/herramientas/excel?web=${w.id}&destino=${encodeURIComponent(x.id)}"${crudo(x.id === d.id ? ' aria-current="true"' : "")}>${x.etiqueta} <small>${x.hay}</small></a>`)}</nav>
        <div class="dos-columnas">
          <form class="formulario" method="post" action="/herramientas/excel" data-espera="Revisando…">
            <input type="hidden" name="web" value="${w.id}"><input type="hidden" name="destino" value="${d.id}">
            <div class="campo"><label for="tabla">Pega aquí las celdas</label><textarea id="tabla" name="tabla" rows="10" required spellcheck="false" class="pegar" placeholder="${d.campos.slice(0, 3).map(nombreCorto).join("\t")}"></textarea><div class="ayuda">En Excel o Google Sheets, selecciona la tabla con la fila de los títulos, copia y pega. Todavía no se cambia nada.</div></div>
            <div><button class="boton boton-principal" type="submit">Revisar la tabla</button></div>
          </form>
          <section class="bloque"><h2>Columnas que reconoce</h2><ul class="columnas">${d.campos.map((c) => html`<li><strong>${nombreCorto(c)}</strong> <span>${ayudaCampo(c)}</span></li>`)}</ul>
          <p>¿Aún no tienes la tabla? Manda al cliente la hoja en blanco, con estas columnas ya puestas.</p><p><a class="boton" href="/herramientas/excel/hoja.csv?web=${w.id}&destino=${encodeURIComponent(d.id)}" download>Descargar la hoja</a></p></section>
        </div>`;
    } catch (e) {
      cuerpo = noSePudo("No se ha podido leer la web", e, "/herramientas");
    }
  return pantalla("Cargar un Excel", "La carta, el catálogo o las noticias que te mandan en una hoja, sin copiar campo a campo.", webs().length ? html`${elegirWeb("/herramientas/excel", w)}${cuerpo}` : sinWebs());
}

/** Qué campo lleva cada columna: lo que se haya elegido a mano o, si no, lo que se reconoce por el título. */
function columnasDe(tabla: string[][], d: Destino, v: Record<string, string>): (string | undefined)[] {
  const solas = emparejarColumnas(tabla[0] ?? [], d.campos);
  return solas.map((c, i) => (v[`col${i}`] === undefined ? c : d.campos.find((x) => x.name === v[`col${i}`])?.name));
}

function tablaRevisada(w: ConRepo, d: Destino, v: Record<string, string>): Html {
  const tabla = leerTabla(v.tabla);
  const columnas = columnasDe(tabla, d, v);
  const { filas, fallos } = revisarTabla(tabla, columnas, d.campos);
  const repetidas = columnas.filter((c, i) => c && columnas.indexOf(c) !== i);
  const sobran = d.maximo ? d.hay + filas.length - d.maximo : 0;
  const vale = filas.length > 0 && !fallos.length && columnas.some(Boolean) && !repetidas.length && sobran <= 0;
  const mal = new Map(fallos.map((f) => [`${f.fila}|${f.columna}`, f.que]));
  const VISTAS = 60;
  const titulo = vale ? `${mayuscula(cuantos(filas.length, "fila lista", "filas listas"))}` : !filas.length ? "Falta la fila de los títulos" : !columnas.some(Boolean) ? "No se reconoce ninguna columna" : sobran > 0 ? `Sobran ${sobran}: en «${d.etiqueta}» caben ${d.maximo}` : repetidas.length ? "Hay dos columnas para el mismo campo" : `${cuantos(fallos.length, "cosa que corregir", "cosas que corregir")}`;
  const texto = vale ? `Se añaden al final de «${d.etiqueta}», que ahora tiene ${d.hay}.` : !filas.length ? "Copia también la primera fila, la que dice qué es cada columna." : !columnas.some(Boolean) ? "Elige arriba de cada columna a qué campo va." : "Corrígelo en tu hoja y vuelve a pegarla, o cambia aquí a qué campo va cada columna.";
  return html`
    ${bloque(vale ? "bien" : "mal", vale ? DIBUJO_BIEN : `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.mal}</svg>`, titulo, texto)}
    ${fallos.length ? html`<section class="bloque"><h2>Qué corregir</h2><ul class="corregir">${fallos.slice(0, 20).map((f) => html`<li><strong>Fila ${f.fila}, ${f.columna}:</strong> ${f.que}</li>`)}</ul>${fallos.length > 20 ? html`<p class="nota">Y ${fallos.length - 20} más.</p>` : ""}</section>` : ""}
    <form method="post" action="/herramientas/excel" data-espera="Revisando…">
      <input type="hidden" name="web" value="${w.id}"><input type="hidden" name="destino" value="${d.id}"><textarea name="tabla" hidden>${v.tabla}</textarea>
      <div class="hoja" tabindex="0" role="region" aria-label="La tabla pegada"><table><thead><tr><th scope="col"><span class="solo-lector">Fila</span></th>${(tabla[0] ?? []).map((c, i) => html`<th scope="col"><span>${c || "(sin título)"}</span><select name="col${i}" aria-label="Campo para la columna «${c || i + 1}»"><option value="">No se usa</option>${d.campos.map((x) => html`<option value="${x.name}"${crudo(x.name === columnas[i] ? " selected" : "")}>${nombreCorto(x)}</option>`)}</select></th>`)}</tr></thead>
      <tbody>${tabla.slice(1, VISTAS + 1).map((f, i) => html`<tr><th scope="row">${i + 2}</th>${(tabla[0] ?? []).map((c, k) => {
        const que = mal.get(`${i + 2}|${c}`);
        return html`<td class="${que ? "mal" : columnas[k] ? "" : "fuera"}"${que ? html` title="${mayuscula(que)}"` : ""}>${f[k] ?? ""}</td>`;
      })}</tr>`)}</tbody></table></div>
      ${tabla.length - 1 > VISTAS ? html`<p class="nota">Se ven las ${VISTAS} primeras de ${tabla.length - 1} filas; se han revisado todas.</p>` : ""}
      <p class="acciones-herramienta">${vale ? html`<button class="boton boton-principal" type="submit" formaction="/herramientas/excel/proponer">Proponer en la web</button>` : ""}<button class="boton" type="submit">Volver a revisar</button><a class="boton" href="/herramientas/excel?web=${w.id}&destino=${encodeURIComponent(d.id)}">Pegar otra</a></p>
    </form>`;
}

export async function proponerExcel(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  if (!w || !v.tabla) return paginaExcel(v);
  let cuerpo: Html;
  try {
    // otra vez desde el principio con lo último de la web: el cliente ha podido guardar algo mientras tanto
    const { carpeta } = await bajarContenido(w.repo, "contenido", true);
    const d = destinos(carpeta, ".pages.yml").find((x) => x.id === v.destino);
    if (!d) throw new Error("Ese apartado ya no está en el panel.");
    const tabla = leerTabla(v.tabla);
    const { filas, fallos } = revisarTabla(tabla, columnasDe(tabla, d, v), d.campos);
    if (fallos.length || !filas.length) return paginaExcel(v);
    const tocados = aplicarTabla(carpeta, d, filas);
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("excel"),
      base: "contenido",
      titulo: `${d.etiqueta}: ${cuantos(filas.length, "entrada nueva", "entradas nuevas")} desde Excel`,
      cuerpo: [`${cuantos(filas.length, "fila", "filas")} en «${d.etiqueta}», revisadas con las reglas del panel.`, "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
      archivos: new Map(tocados.map((a) => [a, readFileSync(join(carpeta, a))])),
    });
    cuerpo = propuestaLista(`${mayuscula(cuantos(filas.length, "fila", "filas"))} en «${d.etiqueta}» de ${w.nombre}. Al aceptarla, el Guardián revisa la web y la publica.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se ha podido cargar la tabla", e, `/herramientas/excel?web=${w.id}`);
  }
  return pantalla("Cargar un Excel", w.nombre, cuerpo);
}

// ───────────────────────── Examinar una web ─────────────────────────

const EXAMENES = join("resultados", "examenes");
const carpetaExamen = (host: string) => join(EXAMENES, host);
export const leerExamen = (host: string): ExamenGuardado | undefined => {
  const f = join(carpetaExamen(host), "examen.json");
  return /^[\w.-]+$/.test(host) && !host.includes("..") && existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
};
export const archivoExamen = (host: string, cual: "examen.pdf" | "movil.jpg") => (leerExamen(host) && existsSync(join(carpetaExamen(host), cual)) ? readFileSync(join(carpetaExamen(host), cual)) : undefined);

export function paginaExaminar(error?: string, v: Record<string, string> = {}): string {
  const hechos = (existsSync(EXAMENES) ? readdirSync(EXAMENES) : [])
    .flatMap((host) => {
      const e = leerExamen(host);
      return e ? [{ host, e }] : [];
    })
    .sort((a, b) => b.e.fecha.localeCompare(a.e.fecha));
  return pantalla(
    "Examinar una web",
    "Cómo está la web de cualquiera, solo con su dirección. Se mira como un visitante más: no se toca nada ni se envían formularios.",
    html`${error ? html`<p class="error" role="alert">${error}</p>` : ""}
      <form class="formulario" method="post" action="/herramientas/examen" data-espera="Empezando…">
        <div class="campo"><label for="url">Dirección de la web</label><input type="text" id="url" name="url" required placeholder="ejemplo.es" value="${v.url ?? ""}" autocomplete="off" spellcheck="false" inputmode="url"></div>
        <div class="campo"><label for="rivales">Compararla con <span class="opcional">(opcional)</span></label><input type="text" id="rivales" name="rivales" placeholder="otro-bar.es, bar-de-al-lado.com" value="${v.rivales ?? ""}" autocomplete="off" spellcheck="false"><div class="ayuda">Hasta tres webs de la competencia, separadas por comas.</div></div>
        <div class="campo-doble"><div class="campo"><label for="marca">Quién firma el PDF</label><input type="text" id="marca" name="marca" value="${v.marca ?? ""}" placeholder="Tu nombre o tu marca" maxlength="60"></div>
        <div class="campo"><label for="colorpdf">Color del PDF</label><input type="color" id="colorpdf" name="color" value="${v.color ?? "#00463c"}"></div></div>
        <div><button class="boton boton-principal" type="submit">Examinar</button></div>
      </form>
      ${
        hechos.length
          ? html`<form method="get" action="/herramientas/comparar"><div class="cabeza-lista"><h2>Webs examinadas</h2>${hechos.length > 1 ? html`<button class="boton" type="submit">Comparar las marcadas</button>` : ""}</div><ul class="examinadas">${hechos.map(({ host, e }) => {
              const t = veredicto(e.nota);
              return html`<li>${hechos.length > 1 ? html`<input type="checkbox" name="web" value="${host}" aria-label="Comparar ${host}">` : ""}<a href="/herramientas/examen/${host}"><b class="nota-${t.tono}">${e.nota}</b><span><strong>${host}</strong><small>${t.texto} · ${fecha(e.fecha, false)}</small></span></a></li>`;
            })}</ul></form>`
          : ""
      }`,
  );
}

/** Solo direcciones web normales: ni archivos del ordenador ni órdenes. */
export function hostDe(direccion: string): string | undefined {
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(direccion.trim()) ? direccion.trim() : `https://${direccion.trim()}`);
    return /^https?:$/.test(u.protocol) && /^[\w.-]+\.[a-z]{2,}$/i.test(u.hostname) ? u.hostname.replace(/^www\./, "") : undefined;
  } catch {
    return undefined;
  }
}

export const TSX = resolve("node_modules/tsx/dist/cli.mjs");

export function examinar(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  const host = hostDe(v.url ?? "");
  if (!host) return { error: "Eso no parece una dirección de internet. Escribe algo como «ejemplo.es»." };
  const escritas = (v.rivales ?? "").split(/[\s,;]+/).filter(Boolean);
  const rivales = escritas.map(hostDe);
  if (rivales.includes(undefined)) return { error: `«${escritas[rivales.indexOf(undefined)]}» no parece una dirección de internet.` };
  if (escritas.length > 3) return { error: "Se puede comparar con tres webs como mucho." };
  const id = `examen-${host.replace(/\./g, "-")}`;
  const ya = enCurso(id);
  if (ya) return { tarea: ya };
  const marca = [...(v.marca?.trim() ? ["--marca", v.marca.trim()] : []), ...(/^#[0-9a-f]{6}$/i.test(v.color ?? "") ? ["--color", v.color] : [])];
  const args = [TSX, "src/examen/main.ts", "--url", v.url.trim(), "--carpeta", carpetaExamen(host), ...marca];
  const otras = [...new Set(rivales as string[])].filter((r) => r !== host);
  const escrita = (r: string) => escritas[rivales.indexOf(r)]; // tal cual: hay webs que solo abren con «www»
  if (otras.length)
    return {
      tarea: lanzar({
        titulo: `Comparar ${host} con ${cuantos(otras.length, "web", "webs")}`,
        webId: id,
        pasos: [{ titulo: host, orden: process.execPath, args }, ...otras.map((r) => ({ titulo: r, orden: process.execPath, args: [TSX, "src/examen/main.ts", "--url", escrita(r), "--carpeta", carpetaExamen(r), ...marca], codigosBien: [1] }))],
        resultado: { url: `/herramientas/comparar?${[host, ...otras].map((h) => `web=${h}`).join("&")}`, texto: "Ver la comparación" },
      }),
    };
  return { tarea: lanzar({ titulo: `Examinar ${host}`, webId: id, pasos: [{ titulo: "Visitar la web", orden: process.execPath, args }], resultado: { url: `/herramientas/examen/${host}`, texto: "Ver el examen" } }) };
}

const PESOS = { importante: ["Importante", "mal"], medio: ["Conviene", "aviso"], detalle: ["Detalles", "neutro"] } as const;

export function paginaExamen(host: string): string | undefined {
  const e = leerExamen(host);
  if (!e) return undefined;
  const t = veredicto(e.nota);
  const antes = e.historial?.[0]; // la primera vez que se miró: así se ve lo que se ha ganado
  return pantalla(
    host,
    `Examinada el ${fecha(e.fecha)}. ${mayuscula(cuantos(e.paginas, "página mirada", "páginas miradas"))}.`,
    html`<section class="examen-cabeza examen-${t.tono}">
        <div><b class="examen-nota">${e.nota}</b><h2>${t.texto}</h2><p>${e.hallazgos.length ? cuantos(e.hallazgos.length, "cosa que mejorar", "cosas que mejorar") : "Nada que mejorar"} · sobre 100</p>${antes ? html`<p class="examen-antes"><strong>${antes.nota}</strong> el ${fecha(antes.fecha, false)}${e.nota > antes.nota ? `: ha subido ${e.nota - antes.nota}` : e.nota < antes.nota ? `: ha bajado ${antes.nota - e.nota}` : ": sigue igual"}</p>` : ""}
        <p class="acciones-herramienta"><a class="boton boton-oscuro" href="/herramientas/examen/${host}/examen.pdf" download>Descargar el PDF</a>${e.hallazgos.length ? html` <a class="boton boton-contorno" href="/herramientas/presupuesto/${host}">Hacer un presupuesto</a>` : ""}</p></div>
        ${archivoExamen(host, "movil.jpg") ? html`<img src="/herramientas/examen/${host}/movil.jpg" alt="${host} vista en un móvil" width="390" height="844">` : ""}
      </section>
      <ul class="areas">${e.areas.map((a) => html`<li class="area-${a.nota >= 80 ? "bien" : a.nota >= 50 ? "aviso" : "mal"}"><span>${a.nombre}</span><b>${antes && antes.areas.find((x) => x.nombre === a.nombre)?.nota !== a.nota ? html`<small>${antes.areas.find((x) => x.nombre === a.nombre)?.nota} → </small>` : ""}${a.nota}</b><i style="--v:${a.nota}%"></i></li>`)}</ul>
      ${(["importante", "medio", "detalle"] as const).map((p) => {
        const de = e.hallazgos.filter((h) => h.peso === p);
        return de.length ? html`<section class="bloque hallazgos"><h2>${punto(PESOS[p][1])} ${PESOS[p][0]}</h2>${de.map((h) => html`<div><h3>${mayuscula(h.que)}</h3><p>${mayuscula(h.porque)}. <strong>Arreglo:</strong> ${h.arreglo}.</p>${h.donde.length ? html`<small>${h.donde.slice(0, 5).map(sitio).join(" · ")}</small>` : ""}</div>`)}</section>` : "";
      })}
      ${e.bien.length ? html`<section class="bloque"><h2>${punto("bien")} Lo que ya está bien</h2><ul class="corregir">${e.bien.map((b) => html`<li>${b}</li>`)}</ul></section>` : ""}
      <p class="nota">Cada apartado (${Object.values(AREAS).join(", ").toLowerCase()}) empieza en 100 y baja 35 puntos por cada cosa importante, 15 por cada una que conviene y 6 por cada detalle. No es una nota de Google ni una revisión legal.</p>`,
  );
}

const paraComparar = (hosts: string[]) => [...new Set(hosts)].slice(0, 4).flatMap((h) => leerExamen(h) ?? []);

export function paginaComparar(hosts: string[]): string {
  const es = paraComparar(hosts);
  if (es.length < 2) return pantalla("Comparar webs", "", html`${bloque("marca", ICONOS_MENU.herramientas, "Faltan webs", "Marca al menos dos webs examinadas.")}<p class="acciones-herramienta"><a class="boton boton-principal" href="/herramientas/examen">Elegirlas</a></p>`);
  const c = compararWebs(es);
  const si = (x: boolean) => html`<span class="${x ? "nota-bien" : "nota-mal"}">${x ? "Sí" : "No"}</span>`;
  return pantalla(
    "Comparar webs",
    `${c.webs[0].host} al lado de ${c.webs.slice(1).map((w) => w.host).join(", ")}.`,
    html`<div class="envoltura-tabla" tabindex="0" role="region" aria-label="Comparación"><table class="comparar"><thead><tr><td></td>${c.webs.map((w) => html`<th scope="col"><a href="/herramientas/examen/${w.host}">${w.host}</a><b class="nota-${veredicto(w.nota).tono}">${w.nota}</b></th>`)}</tr></thead><tbody>
      ${c.areas.map((a) => html`<tr><th scope="row">${a.nombre}</th>${a.notas.map((n, i) => html`<td class="${a.mejores.includes(i) ? "gana" : ""}"><strong>${n}</strong><i style="--v:${n}%"></i></td>`)}</tr>`)}
      ${c.tiene.map((t) => html`<tr><th scope="row">${t.que}</th>${t.cada.map((x) => html`<td>${si(x)}</td>`)}</tr>`)}
    </tbody></table></div>
    ${c.leFalta.length ? html`<section class="bloque"><h2>Lo que otras tienen y ${c.webs[0].host} no</h2><ul class="corregir">${c.leFalta.map((t) => html`<li>${t}</li>`)}</ul></section>` : ""}
    <form class="formulario" method="get" action="/herramientas/comparar/comparacion.pdf" data-descarga>${c.webs.map((w) => html`<input type="hidden" name="web" value="${w.host}">`)}<h2 class="sin-margen">Para enseñársela al dueño</h2><div class="campo-doble"><div class="campo"><label for="marca">Quién firma el PDF</label><input type="text" id="marca" name="marca" placeholder="Tu nombre o tu marca" maxlength="60"></div><div class="campo"><label for="colorpdf">Color del PDF</label><input type="color" id="colorpdf" name="color" value="#00463c"></div></div><div><button class="boton boton-principal" type="submit">Descargar el PDF</button></div></form>`,
  );
}

export async function pdfComparar(url: URL): Promise<{ datos: Buffer; nombre: string } | undefined> {
  const es = paraComparar(url.searchParams.getAll("web"));
  if (es.length < 2) return undefined;
  const c = compararWebs(es);
  const salida = join(EXAMENES, `comparacion-${c.webs[0].host}.pdf`);
  await pdfDelInforme(htmlDeLaComparacion(c, { nombre: url.searchParams.get("marca") ?? undefined, color: url.searchParams.get("color") ?? undefined }, es[0].fecha), salida, { top: "0", bottom: "0", left: "0", right: "0" });
  return { datos: readFileSync(salida), nombre: `comparacion-${c.webs[0].host}.pdf` };
}

// ───────────────────────── Mudanza ─────────────────────────

const MUDANZAS = join("datos", "cache", "mudanzas");
const leerMudanza = (host: string): Mudanza | undefined => {
  const f = join(MUDANZAS, `${host}.json`);
  return /^[\w-]+(\.[\w-]+)+$/.test(host) && existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
};

export function paginaMudanza(error?: string, v: Record<string, string> = {}): string {
  const hechas = (existsSync(MUDANZAS) ? readdirSync(MUDANZAS) : []).flatMap((f) => leerMudanza(f.replace(/\.json$/, "")) ?? []);
  return pantalla(
    "Mudanza de web",
    "Al estrenar una web, las direcciones de la vieja dejan de existir y con ellas lo que ya había en Google y los enlaces que la gente guardó.",
    html`${error ? html`<p class="error" role="alert">${error}</p>` : ""}
      <form class="formulario" method="post" action="/herramientas/mudanza" data-espera="Empezando…">
        <div class="campo"><label for="vieja">Web vieja</label><input type="text" id="vieja" name="vieja" required placeholder="bar-pepe.com" value="${v.vieja ?? ""}" autocomplete="off" spellcheck="false" inputmode="url"></div>
        <label class="casilla"><input type="checkbox" name="archivo" value="si"${crudo(v.archivo ? " checked" : "")}><span>Ya no está publicada<small>Se usan las copias de archive.org, el archivo público de internet. Tarda más.</small></span></label>
        <div class="campo"><label for="nueva">Web nueva</label><input type="text" id="nueva" name="nueva" required placeholder="bar-pepe.pages.dev" value="${v.nueva ?? ""}" autocomplete="off" spellcheck="false" inputmode="url"><div class="ayuda">Vale una dirección de prueba: solo se mira qué páginas tiene.</div></div>
        <div><button class="boton boton-principal" type="submit">Comparar las dos</button></div>
      </form>
      ${hechas.length ? html`<h2>Mudanzas miradas</h2><ul class="propuestas">${hechas.map((m) => html`<li><div><strong>${hostDe(m.vieja)}</strong><p>${cuantos(m.casadas.length, "página", "páginas")} · ${fecha(m.fecha, false)}</p></div><a class="boton" href="/herramientas/mudanza/${hostDe(m.vieja)}">Ver</a></li>`)}</ul>` : ""}`,
  );
}

export function mudar(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  const [vieja, nueva] = [hostDe(v.vieja ?? ""), hostDe(v.nueva ?? "")];
  if (!vieja || !nueva) return { error: "Escribe las dos direcciones, por ejemplo «bar-pepe.com» y «bar-pepe.pages.dev»." };
  if (vieja === nueva && !v.archivo) return { error: "Las dos direcciones son la misma. Si la nueva ya ha sustituido a la vieja, marca «Ya no está publicada»." };
  const id = `mudanza-${vieja.replace(/\./g, "-")}`;
  const ya = enCurso(id);
  if (ya) return { tarea: ya };
  mkdirSync(MUDANZAS, { recursive: true });
  const args = [TSX, "src/mudanza/mudanza.ts", "--vieja", v.vieja.trim(), "--nueva", v.nueva.trim(), "--salida", join(MUDANZAS, `${vieja}.json`), ...(v.archivo ? ["--archivo"] : [])];
  return { tarea: lanzar({ titulo: `Mudanza de ${vieja}`, webId: id, pasos: [{ titulo: "Comparar las dos webs", orden: process.execPath, args }], resultado: { url: `/herramientas/mudanza/${vieja}`, texto: "Ver las direcciones" } }) };
}

export function paginaMudanzaDe(host: string): string | undefined {
  const m = leerMudanza(host);
  if (!m) return undefined;
  const iguales = m.casadas.filter((c) => c.seguridad === "igual");
  const cambian = m.casadas.filter((c) => c.seguridad !== "igual");
  const orden = { ninguna: 0, dudoso: 1, seguro: 2, igual: 3 };
  const mirar = cambian.filter((c) => c.seguridad !== "seguro").length;
  const etiqueta = { ninguna: ["Sin pareja", "neutro"], dudoso: ["Mírala", "acento"], seguro: ["Segura", "bien"], igual: ["Igual", "bien"] } as const;
  return pantalla(
    `Mudanza de ${host}`,
    `A ${hostDe(m.nueva)}. Mirada el ${fecha(m.fecha)}${m.delArchivo ? ", con las copias de archive.org" : ""}.`,
    cambian.length
      ? html`${bloque("marca", ICONOS_MENU.herramientas, `${cuantos(cambian.length, "dirección se perdería", "direcciones se perderían")}`, mirar ? `${mayuscula(cuantos(cambian.length - mirar, "ya tiene", "ya tienen"))} su página nueva. ${mayuscula(cuantos(mirar, "necesita", "necesitan"))} que la mires tú.` : "Todas tienen ya su página nueva.", [[iguales.length, "siguen igual"]])}
      <form method="post" action="/herramientas/mudanza/${host}/archivo">
        <ul class="direcciones">${cambian.sort((a, b) => orden[a.seguridad] - orden[b.seguridad]).map((c, i) => html`<li><div><code>${decodificada(c.de)}</code><small>${c.titulo}</small></div><input type="hidden" name="de${i}" value="${c.de}"><select name="a${i}" aria-label="A dónde lleva ${decodificada(c.de)}"><option value="">No redirigir</option>${m.paginasNuevas.map((p) => html`<option value="${p}"${crudo(p === c.a ? " selected" : "")}>${p === "/" ? "La portada" : decodificada(p)}</option>`)}</select>${chipDe(etiqueta[c.seguridad])}</li>`)}</ul>
        <p class="nota">Las que se quedan sin redirigir darán «página no encontrada». Es lo correcto si ya no existe nada parecido.</p>
        <div class="formulario"><div class="campo"><label for="web">Ponerlo en</label><select id="web" name="web" required><option value="">Elige la web</option>${webs().map((w) => html`<option value="${w.id}"${crudo(hostDe(w.url ?? "") === hostDe(m.nueva) ? " selected" : "")}>${w.nombre}</option>`)}</select><div class="ayuda">Se escribe en el archivo «_redirects», que entienden Cloudflare y Netlify.</div></div>
        <p class="acciones-herramienta"><button class="boton boton-principal" type="submit" formaction="/herramientas/mudanza/${host}/proponer">Proponer en la web</button><button class="boton" type="submit" formnovalidate data-descarga="si">Descargar el archivo</button></p></div>
      </form>`
      : bloque("bien", DIBUJO_BIEN, "No se pierde nada", `Las ${iguales.length} direcciones de la web vieja existen también en la nueva.`),
  );
}
const decodificada = (r: string) => {
  try {
    return decodeURI(r);
  } catch {
    return r;
  }
};
const chipDe = ([texto, tono]: readonly [string, "neutro" | "acento" | "bien"]) => chip(texto, tono);
const paresDe = (v: Record<string, string>) => Object.keys(v).filter((k) => /^de\d+$/.test(k)).map((k) => ({ de: v[k], a: v[`a${k.slice(2)}`] ?? "" })).filter((p) => p.a);

export const archivoMudanza = (v: Record<string, string>) => ({ datos: Buffer.from(lineasDeRedireccion(paresDe(v))), nombre: "_redirects" });

export async function proponerMudanza(host: string, v: Record<string, string>): Promise<string> {
  const w = webs().find((x) => x.id === v.web);
  const volver = `/herramientas/mudanza/${host}`;
  let cuerpo: Html;
  try {
    if (!w) throw new Error("Elige en qué web se ponen.");
    const rutas = (await listaDeArchivos(w.repo, "main", true)).map((a) => a.ruta);
    const salida = JSON.parse((await leerArchivo(w.repo, ".guardian.json", "main", true)) ?? "{}").salida ?? ".";
    const sitio = dondeSePublica(rutas, salida, undefined);
    if (!sitio) throw new Error("No se sabe en qué carpeta va «_redirects» en esta web (no hay «public» ni «static»). Descarga el archivo y ponlo a mano.");
    const archivo = sitio.carpeta ? `${sitio.carpeta}/_redirects` : "_redirects";
    const hay = (rutas.includes(archivo) ? await leerArchivo(w.repo, archivo, "main", true) : "") ?? "";
    const ya = new Set(hay.split("\n").map((l) => l.trim().split(/\s+/)[0]));
    const nuevas = lineasDeRedireccion(paresDe(v)).split("\n").filter((l) => l && !ya.has(l.split(" ")[0]));
    if (!nuevas.length) throw new Error("No hay ninguna dirección que añadir: o están todas en «No redirigir», o la web ya las tiene.");
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("mudanza"),
      titulo: `Redirigir las direcciones de ${host}`,
      cuerpo: [`Quien entre por una dirección de la web vieja llegará a su página nueva. ${cuantos(nuevas.length, "línea", "líneas")} en \`${archivo}\`.`, "", "Google tarda unas semanas en cambiar las direcciones; mientras, las viejas siguen llevando a la nueva."].join("\n"),
      archivos: new Map([[archivo, Buffer.from((hay && !hay.endsWith("\n") ? `${hay}\n` : hay) + nuevas.join("\n") + "\n")]]),
    });
    cuerpo = propuestaLista(`Las direcciones de ${host} llevarán a ${w.nombre} cuando la aceptes.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se han podido proponer", e, volver);
  }
  return pantalla(`Mudanza de ${host}`, w?.nombre ?? "", cuerpo);
}

// ───────────────────────── Entregar una web ─────────────────────────

const carpetaEntrega = (id: string) => join("datos", "cache", "entregas", id);
const ENTREGAS = "datos/entregas.json"; // lo que Marcos ha marcado a mano, por web
const leerHechas = (): Record<string, string[]> => (existsSync(ENTREGAS) ? JSON.parse(readFileSync(ENTREGAS, "utf-8")) : {});
const urlDe = (e: { web: Web; repo?: { web?: string } }) => e.web.url ?? e.repo?.web;

export const guiaEntrega = (id: string) => {
  const f = join(carpetaEntrega(id), "guia.pdf");
  return buscarWeb(id) && existsSync(f) ? { datos: readFileSync(f), nombre: `guia-${id}.pdf` } : undefined;
};

export async function paginaEntrega(id?: string): Promise<string> {
  const w = webDe(id);
  let cuerpo = html``;
  if (w) {
    const e = await estadoWeb(w, false);
    const f = join(carpetaEntrega(w.id), "examen.json");
    const examen: Examen | undefined = existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
    const lista = listaDeEntrega({ repo: e.repo, alDia: e.alDia, examen, hechas: leerHechas()[w.id] ?? [], instalar: `/web/${w.id}/instalar` });
    const faltan = lista.filter((p) => p.estado === "mal").length;
    const tuyas = lista.filter((p) => p.estado === "tuya").length;
    const guia = existsSync(join(carpetaEntrega(w.id), "guia.pdf"));
    cuerpo = html`
      ${examen ? bloque(faltan ? "aviso" : tuyas ? "marca" : "bien", faltan ? `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.aviso}</svg>` : DIBUJO_BIEN, faltan ? `${mayuscula(cuantos(faltan, "cosa que arreglar", "cosas que arreglar"))}` : tuyas ? "Falta tu parte" : "Lista para entregar", tuyas ? `${mayuscula(cuantos(tuyas, "cosa solo la puedes", "cosas solo las puedes"))} comprobar tú. Mirada el ${fecha(examen.fecha)}.` : `Mirada el ${fecha(examen.fecha)}.`) : ""}
      ${guia ? html`<section class="bloque guia-lista"><div><h2>La guía del cliente</h2><p>Cómo entrar en su panel, qué cambia cada campo y dónde sale en la web, con capturas.</p></div><a class="boton boton-principal" href="/herramientas/entrega/${w.id}/guia.pdf" download>Descargar el PDF</a></section>` : ""}
      ${
        examen
          ? html`<ul class="puntos">${lista.map((p) => html`<li class="punto-${p.estado}">${p.estado === "tuya" || A_MANO.some((a) => a.id === p.id) ? html`<form method="post" action="/herramientas/entrega/${w.id}/marcar"><input type="hidden" name="que" value="${p.id}"><button type="submit" class="marca-hecha" aria-label="${p.estado === "bien" ? "Quitar la marca" : "Marcar como hecho"}: ${p.que}">${p.estado === "bien" ? punto("bien") : ""}</button></form>` : punto(p.estado === "bien" ? "bien" : "aviso")}<div><strong>${p.que}</strong>${p.hacer ? html`<p>${p.hacer}.</p>` : ""}</div>${p.enlace ? html`<a class="boton" href="${p.enlace}">Ir</a>` : ""}</li>`)}</ul>`
          : ""
      }
      <form class="formulario" method="post" action="/herramientas/entrega" data-espera="Empezando…"><input type="hidden" name="web" value="${w.id}">
        <h2 class="sin-margen">${examen ? "Prepararla otra vez" : "Preparar la entrega"}</h2>
        <p class="nota">Se visita la web publicada como un cliente más${w.copia && w.config && existsSync(w.copia) ? " y se hacen las capturas de la guía en la copia de este ordenador. Tarda unos minutos" : ". En este ordenador no hay copia de la web, así que la guía irá sin capturas"}.</p>
        <div class="campo-doble"><div class="campo"><label for="marca">Quién firma la guía</label><input type="text" id="marca" name="marca" placeholder="Tu nombre o tu marca" maxlength="60"></div><div class="campo"><label for="colorguia">Color</label><input type="color" id="colorguia" name="color" value="#00463c"></div></div>
        <div class="campo"><label for="contacto">Cómo te piden ayuda</label><input type="text" id="contacto" name="contacto" placeholder="Escríbeme y te contesto en el día" maxlength="160"></div>
        <div><button class="boton${examen ? "" : " boton-principal"}" type="submit">Preparar</button></div>
      </form>`;
  }
  return pantalla("Entregar una web", "Lo que hay que mirar antes de darle la web al cliente y la guía para que la use sin llamarte.", webs().length ? html`${elegirWeb("/herramientas/entrega", w)}${cuerpo}` : sinWebs());
}

export function marcarEntrega(id: string, que: string) {
  if (!buscarWeb(id) || !A_MANO.some((p) => p.id === que)) return;
  const todas = leerHechas();
  const suyas = new Set(todas[id] ?? []);
  if (!suyas.delete(que)) suyas.add(que);
  writeFileSync(ENTREGAS, JSON.stringify({ ...todas, [id]: [...suyas] }, null, 2) + "\n");
}

export async function prepararEntrega(v: Record<string, string>): Promise<{ tarea?: Tarea; error?: string }> {
  const w = webDe(v.web);
  if (!w) return { error: "Elige una web." };
  const id = `entrega-${w.id}`;
  const ya = enCurso(id);
  if (ya) return { tarea: ya };
  const e = await estadoWeb(w, false);
  const url = urlDe(e);
  if (!url) return { error: "No se sabe la dirección de esta web. Ponla en GitHub, en «Website» del repositorio." };
  const carpeta = carpetaEntrega(w.id);
  mkdirSync(carpeta, { recursive: true });
  const panel = await leerArchivo(w.repo, ".pages.yml", "main").catch(() => undefined);
  const guia = [TSX, "src/entrega/main.ts", "--nombre", w.nombre, "--panel", `https://app.pagescms.org/github/${w.repo}/contenido`, "--web", url, "--carpeta", carpeta];
  if (panel?.includes("deshacer.yml")) guia.push("--botones");
  if (v.marca?.trim()) guia.push("--marca", v.marca.trim());
  if (/^#[0-9a-f]{6}$/i.test(v.color ?? "")) guia.push("--color", v.color);
  if (v.contacto?.trim()) guia.push("--contacto", v.contacto.trim());
  const conCopia = w.copia && w.config && existsSync(w.copia) && existsSync(w.config);
  return {
    tarea: lanzar({
      titulo: `Preparar la entrega de ${w.nombre}`,
      webId: id,
      pasos: [
        { titulo: "Mirar la web publicada", orden: process.execPath, args: [TSX, "src/examen/main.ts", "--url", url, "--carpeta", carpeta], codigosBien: [1] }, // si no se abre, la lista lo dice y la guía sale igual
        // si la copia no se puede generar, la guía sale sin capturas en vez de quedarse sin guía
        ...(conCopia ? [{ titulo: "Capturas de la guía", orden: process.execPath, args: [TSX, "src/cliente-torpe/mapa.ts", "--web", w.config!, "--copia", w.copia!, "--salida", join(carpeta, "guia")], codigosBien: [1] }] : []),
        { titulo: "Guía en PDF", orden: process.execPath, args: guia },
      ],
      resultado: { url: `/herramientas/entrega?web=${w.id}`, texto: "Ver la lista" },
    }),
  };
}

export const errorEntrega = (error: string) => pantalla("Entregar una web", "", fallo("No se puede preparar", error, ["/herramientas/entrega", "Volver"]));

// ───────────────────────── Aligerar fotos ─────────────────────────

const carpetaFotos = (id: string) => join("datos", "cache", "fotos", id);
type ResumenFotos = Aligerado & { repo: string; rama: string; fecha: string };
const leerFotos = (id: string): ResumenFotos | undefined => {
  const f = join(carpetaFotos(id), "resumen.json");
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
};
const carpetaSinUsar = (id: string) => join("datos", "cache", "fotos-sin-usar", id);
const leerSinUsar = (id: string): SinUsar | undefined => {
  const f = join(carpetaSinUsar(id), "resumen.json");
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
};
export const fotoSinUsar = (id: string, n: number) => {
  const f = buscarWeb(id) && leerSinUsar(id)?.fotos[n] && join(carpetaSinUsar(id), String(n));
  return f && existsSync(f) ? readFileSync(f) : undefined;
};
const megas = (b: number) => (b < 104858 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${num(b / 1048576)} MB`);

/** Una foto de antes o de después, solo si está en la lista (no vale cualquier ruta del ordenador). */
export function fotoAligerada(id: string, cual: "antes" | "despues", n: number): { datos: Buffer; png: boolean } | undefined {
  const f = buscarWeb(id) && leerFotos(id)?.fotos[n];
  const ruta = f && join(carpetaFotos(id), cual === "antes" ? "originales" : "nuevas", f.archivo);
  return ruta && existsSync(ruta) ? { datos: readFileSync(ruta), png: /\.png$/i.test(ruta) } : undefined;
}

export function paginaFotos(id?: string): string {
  const w = webDe(id);
  const r = w && leerFotos(w.id);
  const total = (k: "antes" | "despues") => r!.fotos.reduce((s, f) => s + f[k].bytes, 0);
  let cuerpo = html``;
  if (w && r?.fotos.length) {
    const [antes, despues] = [total("antes"), total("despues")];
    cuerpo = html`
      ${bloque("marca", ICONOS_MENU.herramientas, `De ${megas(antes)} a ${megas(despues)}`, `${mayuscula(cuantos(r.fotos.length, "foto pesa", "fotos pesan"))} un ${Math.round((1 - despues / antes) * 100)} % menos. Mantienen su nombre y su forma, con 2000 píxeles como mucho.`)}
      <form class="acciones-herramienta" method="post" action="/herramientas/fotos/proponer" data-espera="Subiendo las fotos…"><input type="hidden" name="web" value="${w.id}"><button class="boton boton-principal" type="submit">Proponer en la web</button><button class="boton" type="submit" formaction="/herramientas/fotos">Mirar otra vez</button></form>
      <ul class="galeria">${r.fotos.slice(0, 60).map((f, i) => html`<li><div class="antes-despues"><img loading="lazy" src="/herramientas/fotos/${w.id}/antes/${i}" alt="Antes"><img loading="lazy" src="/herramientas/fotos/${w.id}/despues/${i}" alt="Después"></div><p><strong>${f.archivo.split("/").pop()}</strong><span>${megas(f.antes.bytes)} → ${megas(f.despues.bytes)}</span></p></li>`)}</ul>
      ${r.fotos.length > 60 ? html`<p class="nota">Y ${r.fotos.length - 60} más.</p>` : ""}
      ${r.fallidas.length ? html`<p class="nota">No se han podido abrir: ${r.fallidas.join(", ")}.</p>` : ""}`;
  } else if (w)
    cuerpo = html`${r ? bloque("bien", DIBUJO_BIEN, "Las fotos ya están bien", `${r.miradas ? `Se han mirado las ${r.miradas} que pesan más de 300 KB y no se gana nada reduciéndolas` : "Ninguna pesa más de 300 KB"} (${fecha(r.fecha)}).`) : ""}
      <section class="bloque"><h2>${r ? "Mirarlo otra vez" : "Buscar fotos pesadas"}</h2><p>Se bajan las fotos de más de 300 KB, se reducen en este ordenador y se enseñan las de antes y las de después. En la web no cambia nada hasta que aceptas la propuesta.</p>
      <form method="post" action="/herramientas/fotos" data-espera="Empezando…"><input type="hidden" name="web" value="${w.id}"><button class="boton boton-principal" type="submit">Buscar en ${w.nombre}</button></form></section>`;
  const s = w && leerSinUsar(w.id);
  if (w && s?.fotos.length)
    cuerpo = html`${cuerpo}<form method="post" action="/herramientas/fotos/borrar" data-espera="Proponiendo…"><input type="hidden" name="web" value="${w.id}">
      <div class="cabeza-lista"><div><h2>${mayuscula(cuantos(s.fotos.length, "foto que nadie usa", "fotos que nadie usa"))}</h2><p class="nota">Su nombre no sale en ningún archivo de la web. Suelen ser las viejas que el cliente cambió. Marca las que sobren: ${megas(s.fotos.reduce((n, f) => n + f.bytes, 0))} en total.</p></div><button class="boton" type="submit">Proponer quitar las marcadas</button></div>
      <ul class="galeria sin-usar">${s.fotos.slice(0, 60).map((f, i) => html`<li><label><img loading="lazy" src="/herramientas/fotos/${w.id}/sin-usar/${i}" alt=""><p><input type="checkbox" name="foto-${i}" value="si"><strong>${f.archivo.split("/").pop()}</strong><span>${megas(f.bytes)}</span></p></label></li>`)}</ul>
      ${s.fotos.length > 60 ? html`<p class="nota">Se enseñan las 60 que más pesan.</p>` : ""}</form>`;
  else if (w && s) cuerpo = html`${cuerpo}<p class="nota">Ninguna de las ${s.de} fotos de la web sobra: todas salen en algún sitio.</p>`;
  return pantalla("Aligerar fotos", "Las fotos pesadas son lo que más tarda en cargar una web, sobre todo en el móvil.", webs().length ? html`${elegirWeb("/herramientas/fotos", w)}${cuerpo}` : sinWebs());
}

export function aligerarFotos(v: Record<string, string>): Tarea | undefined {
  const w = webDe(v.web);
  if (!w) return undefined;
  const id = `fotos-${w.id}`;
  return (
    enCurso(id) ??
    lanzar({
      titulo: `Aligerar las fotos de ${w.nombre}`,
      webId: id,
      pasos: [{ titulo: "Reducir las fotos", orden: process.execPath, args: [TSX, "src/app/aligerar.ts", "--repo", w.repo, "--rama", "contenido", "--salida", carpetaFotos(w.id)] }, { titulo: "Buscar las que nadie usa", orden: process.execPath, args: [TSX, "src/app/sin-usar.ts", "--repo", w.repo, "--rama", "contenido", "--salida", carpetaSinUsar(w.id)], codigosBien: [1] }],
      resultado: { url: `/herramientas/fotos?web=${w.id}`, texto: "Ver las fotos" },
    })
  );
}

export async function proponerFotos(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  const r = w && leerFotos(w.id);
  if (!w || !r?.fotos.length) return paginaFotos(v.web);
  let cuerpo: Html;
  try {
    // si el cliente ha cambiado una foto desde entonces, esa se deja como está
    const ahora = new Map((await listaDeArchivos(w.repo, "contenido", true)).map((a) => [a.ruta, a.sha]));
    const siguen = r.fotos.filter((f) => ahora.get(f.archivo) === f.huella);
    if (!siguen.length) throw new Error("Las fotos de la web han cambiado desde que se miraron. Vuelve a buscar.");
    const suma = (k: "antes" | "despues") => megas(siguen.reduce((s, f) => s + f[k].bytes, 0));
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("fotos"),
      base: "contenido",
      titulo: `Fotos más ligeras: de ${suma("antes")} a ${suma("despues")}`,
      cuerpo: [`${cuantos(siguen.length, "foto", "fotos")} con el mismo nombre y la misma forma, reducidas a 2000 píxeles como mucho.`, "", "| Foto | Antes | Después |", "|---|---|---|", ...siguen.map((f) => `| ${f.archivo} | ${megas(f.antes.bytes)} | ${megas(f.despues.bytes)} |`), "", "Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
      archivos: new Map(siguen.map((f) => [f.archivo, readFileSync(join(carpetaFotos(w.id), "nuevas", f.archivo))])),
    });
    cuerpo = propuestaLista(`${mayuscula(cuantos(siguen.length, "foto", "fotos"))} de ${w.nombre}: de ${suma("antes")} a ${suma("despues")}.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se han podido proponer las fotos", e, `/herramientas/fotos?web=${w.id}`);
  }
  return pantalla("Aligerar fotos", w.nombre, cuerpo);
}

export async function proponerBorrarFotos(v: Record<string, string>): Promise<string> {
  const w = webDe(v.web);
  const s = w && leerSinUsar(w.id);
  const marcadas = s?.fotos.filter((_f, i) => v[`foto-${i}`]) ?? [];
  if (!w || !marcadas.length) return paginaFotos(v.web);
  let cuerpo: Html;
  try {
    // el cliente puede haber puesto una de ellas mientras tanto: se vuelve a mirar lo último que ha guardado
    const { carpeta, archivos } = await bajarContenido(w.repo, "contenido", true);
    const textos = new Map((readdirSync(carpeta, { recursive: true, withFileTypes: true }) as Dirent[]).filter((f) => f.isFile()).map((f) => [join(f.parentPath, f.name), readFileSync(join(f.parentPath, f.name), "utf-8")]));
    const sobran = new Set(fotosSinUsar(archivos, textos).map((f) => `${f.ruta} ${f.sha}`));
    const quitar = marcadas.filter((f) => sobran.has(`${f.archivo} ${f.huella}`));
    if (!quitar.length) throw new Error("Las fotos marcadas ya se usan o han cambiado. Vuelve a buscar.");
    const url = await abrirPullRequest(w.repo, {
      rama: ramaNueva("fotos-sin-usar"),
      base: "contenido",
      titulo: `Quitar ${cuantos(quitar.length, "foto", "fotos")} que no se ${quitar.length === 1 ? "usa" : "usan"}`,
      cuerpo: ["Su nombre no sale en ningún archivo de la web:", "", ...quitar.map((f) => `- ${f.archivo} (${megas(f.bytes)})`), "", "Si alguna hace falta, siempre se puede recuperar del historial. Al aceptarla, el Guardián revisa la web y, si está bien, la publica."].join("\n"),
      archivos: new Map(),
      borrar: quitar.map((f) => f.archivo),
    });
    cuerpo = propuestaLista(`Quitar ${cuantos(quitar.length, "foto", "fotos")} de ${w.nombre}.`, url);
  } catch (e) {
    cuerpo = noSePudo("No se ha podido proponer", e, `/herramientas/fotos?web=${w.id}`);
  }
  return pantalla("Aligerar fotos", w.nombre, cuerpo);
}
