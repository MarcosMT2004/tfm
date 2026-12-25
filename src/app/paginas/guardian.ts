// La pestaña «Guardián» de una web: ponerlo paso a paso, ver cómo está y actualizarlo.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { conBotones } from "../../guardian/botones.js";
import { INFORME } from "../ajustes.js";
import { flujosExtra } from "../actualizaciones.js";
import { enClaro, estadoWeb, EstadoWeb, guardadosEnElPanel } from "../estado.js";
import { abrirPullRequest, archivosDeLaRaiz, ErrorGitHub, leerArchivo, propuestaAbierta, releer } from "../github.js";
import { ICONO_ORDEN } from "../iconos.js";
import { archivosParaActualizar, archivosParaInstalar, assetsIgnoreConGuardian, CARPETA_HERRAMIENTA, versionLocal } from "../instalar.js";
import { DATOS_CORREO, DATOS_CORREO_OTROS, type PasoPuesta, pasosPuesta } from "../puesta-en-marcha.js";
import { leerWebs, Web } from "../registro.js";
import { aVerla, bloque, crudo, enlacePropuesta, fallo, fecha, html, Html, markdown, pagina, punto } from "../vista.js";
import { formularioAjustes } from "./ajustes.js";
import { ficha, noSePudoProponer, salioBien } from "./ficha.js";

/** La pestaña «Guardián» de una web que ya lo tiene: qué versión lleva, qué hace por ella y el botón de actualizar. */
export function guardianPuesto(w: Web, e: EstadoWeb): Html {
  const version = e.repo?.version?.fecha ? `Versión del ${fecha(e.repo.version.fecha, false)}.` : "";
  // hasta esa versión esperaba siempre 3 minutos antes de revisar
  const sinEspera = e.alDia !== false || (e.repo?.version?.fecha ?? "") >= "2026-12-24";
  const cabeza =
    e.alDia === false
      ? bloque("marca", ICONO_ORDEN, "Hay una versión nueva del Guardián", `La web sigue protegida con la que tiene. ${version}`)
      : bloque("bien", ICONO_ORDEN, "El Guardián está al día", `Revisa cada cambio del cliente antes de publicarlo. ${version}`);
  const boton = e.propuestaGuardian
    ? html`<p><a class="boton boton-principal" href="${enlacePropuesta(w.id, e.propuestaGuardian)}">Ver y aceptar la actualización</a></p>`
    : e.alDia === false
      ? html`<form class="acciones" method="post" action="/web/${w.id}/guardian"><button class="boton boton-principal" type="submit">Actualizar el Guardián</button> <span class="nota">Se prepara y la ves antes de aceptarla.</span></form>`
      : "";
  return html`${cabeza}${boton}
    <h2>Qué hace en esta web</h2>
    <ul class="lista-guardian">
      <li>${punto(e.repo?.ramaContenido ? "bien" : "aviso")}<span>Revisa lo que el cliente guarda en su panel y, si rompe la web, no lo publica y le explica cómo arreglarlo.</span></li>
      <li>${punto("bien")}<span>${sinEspera ? "Si está bien, lo publica solo, en un minuto o dos. Si hay algo que avisar, espera hasta 3 minutos por si el cliente guarda algo más, y lo revisa todo junto." : "Si está bien, lo publica solo, en unos 4 minutos. Al actualizarlo, en un minuto o dos."}</span></li>
      <li>${punto("bien")}<span>Guarda cada cambio, para poder <a href="/web/${w.id}/deshacer">deshacerlo</a>.</span></li>
      ${e.repo?.ramaPublicado ? html`<li>${punto("bien")}<span>Deja lo revisado en la rama «publicado». Tu alojamiento tiene que publicar esa rama, no «main»: así no sale nada sin revisar.</span></li>` : ""}
    </ul>`;
}

export async function instalarWeb(w: Web): Promise<string> {
  // aquí se vuelve de GitHub después de cada paso: se lee de nuevo, para no enseñar lo de hace cinco minutos
  if (w.repo) releer(w.repo);
  const e = await estadoWeb(w);
  const puesto = !!e.repo?.guardianInstalado;
  const carpeta = join(w.resultados!, "instalar");
  const leeme = existsSync(join(carpeta, "LEEME.md")) ? readFileSync(join(carpeta, "LEEME.md"), "utf-8") : "";
  const archivos: string[] = [];
  const recorrer = (d: string) => {
    for (const f of readdirSync(d)) {
      const r = join(d, f);
      if (f === "herramienta") archivos.push(relative(carpeta, r) + "/ (copia de la herramienta)");
      else if (statSync(r).isDirectory()) recorrer(r);
      else archivos.push(relative(carpeta, r));
    }
  };
  if (existsSync(carpeta)) recorrer(carpeta);
  const piezas = html`
      <div class="rejilla-2">
        <div class="caja">${markdown(leeme.replace(/^# .*\n/, "").replace(/^##(#?) /gm, "#$1 "))}</div>
        <div class="caja">
          <h2 style="margin-top:0">Archivos preparados</h2>
          <p class="nota">En <code>${carpeta}</code>. Se copian tal cual en la web.</p>
          <ul>${archivos.map((a) => html`<li><code>${a}</code></li>`)}</ul>
        </div>
      </div>`;
  const pasos = w.repo && e.repo ? pasosPuesta(datosPuesta(e, await propuestasDePuesta(w.repo))) : [];
  const falta = pasos.some((p) => p.estado === "ahora");
  return ficha(
    e,
    "instalar",
    html`
      ${falta ? listaPuesta(pasos, puesto) : ""}
      ${puesto && (!falta || e.alDia === false) ? guardianPuesto(w, e) : ""}
      ${puesto ? await formularioAjustes(w, falta) : ""}
      <details class="plegado"${falta || puesto ? "" : crudo(" open")}><summary>${puesto ? "Cómo se genera la web y archivos preparados" : falta ? "Ponerlo a mano, sin los botones" : "Archivos preparados"}</summary>${piezas}</details>`,
    `${puesto ? "Guardián" : "Instalar"} · ${w.nombre}`,
  );
}

/** Lo que se sabe de la web, para decidir qué paso toca (puesta-en-marcha.ts). */
export function datosPuesta(e: EstadoWeb, propuestas: { propuestaReglas?: string; propuestaGuardian?: string } = {}) {
  return {
    id: e.web.id,
    repo: e.web.repo!,
    revisada: !!e.resumen,
    fallos: e.resumen?.rompenRealistas,
    reglas: e.reglas,
    sinPoner: e.reglasSinPoner,
    instalado: !!e.repo?.guardianInstalado,
    ramaContenido: e.repo?.ramaContenido,
    ramaPublicado: e.repo?.ramaPublicado,
    ramaPrincipal: e.repo?.ramaPrincipal ?? "main",
    correo: e.correo,
    alDia: e.alDia,
    cambios: guardadosEnElPanel(e.pasos),
    ...propuestas,
  };
}

/** Las propuestas que ya están hechas y esperan en GitHub: entonces lo que toca es aceptarlas, no hacer otra. */
async function propuestasDePuesta(repo: string) {
  const [propuestaReglas, propuestaGuardian] = await Promise.all(["guardian-reglas", "guardian-instalar"].map((r) => propuestaAbierta(repo, r, "").catch(() => undefined)));
  return { propuestaReglas, propuestaGuardian };
}

/** La lista de pasos: el que toca, abierto y en lima; los hechos, con su marca (con el Guardián ya puesto, no salen: solo estorban); los demás se pueden abrir igual. */
export function listaPuesta(pasos: PasoPuesta[], soloLoQueFalta = false): Html {
  const hechos = pasos.filter((p) => p.estado === "hecho").length;
  const boton = (p: PasoPuesta) => {
    const clase = p.estado === "ahora" ? "boton boton-principal" : "boton";
    if (!p.boton) return "";
    return p.boton.enviar ? html`<form method="post" action="${p.boton.url}"><button class="${clase}" type="submit">${p.boton.texto}</button></form>` : html`<p><a class="${clase}" href="${p.boton.url}">${p.boton.texto}</a></p>`;
  };
  const datos = (lista: typeof DATOS_CORREO) => html`<dl class="datos-correo">${lista.map(([n, q]) => html`<div><dt><button class="copiar" type="button" data-copiar="${n}" title="Copiar el nombre"><code>${n}</code><span>Copiar</span></button></dt><dd>${q}</dd></div>`)}</dl>`;
  const datosCorreo = html`${datos(DATOS_CORREO)}
    <details><summary>No uso Gmail, o quiero la copia en otra dirección</summary>${datos(DATOS_CORREO_OTROS)}</details>
    <p class="nota">La contraseña de aplicación se crea en <a href="https://myaccount.google.com/apppasswords">tu cuenta de Google</a>. Hace falta tener puesta la verificación en dos pasos.</p>`;
  return html`<h2 class="titulo-puesta">Paso a paso <span>${hechos} de ${pasos.length} hechos</span></h2>
    <div class="puesta-avance" aria-hidden="true">${pasos.map((p) => html`<i class="${p.estado}"></i>`)}</div>
    <ol class="puesta">${pasos.map(
      (p, i) => soloLoQueFalta && p.estado === "hecho" ? "" : html`<li class="puesta-${p.estado}"><details id="${p.id}"${p.estado === "ahora" ? crudo(" open") : ""}>
        <summary><span class="puesta-numero" aria-hidden="true">${p.estado === "hecho" ? crudo(MARCA_HECHO) : i + 1}</span><strong>${p.titulo}</strong><span class="puesta-estado">${{ hecho: "Hecho", ahora: "Ahora", luego: "", opcional: "Cuando quieras" }[p.estado]}</span></summary>
        <div><p>${p.texto}</p>${p.id === "correo" ? datosCorreo : ""}${boton(p)}</div>
      </details></li>`,
    )}</ol>`;
}

const MARCA_HECHO = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-7"/></svg>`;

/** Prepara en GitHub la propuesta de instalar o poner al día el Guardián y devuelve su dirección. Con `reglas`, las lleva también: así se acepta todo de una vez. */
export async function prepararPropuesta(w: Web, e: EstadoWeb, reglas?: { panel: string; cuantas: number; lista: string[] }): Promise<string> {
  if (!w.repo) throw new Error("Esta web no tiene repositorio de GitHub apuntado.");
  const instalado = e.repo?.guardianInstalado;
  if (!instalado && !e.instalar) throw new Error("Primero hay que preparar la web (Añadir web) para tener sus archivos de instalación.");
  const flujoActual = (await leerArchivo(w.repo, ".github/workflows/guardian.yml", "main", true)) ?? "";
  const archivos = instalado ? archivosParaActualizar(flujoActual) : archivosParaInstalar(join(w.resultados!, "instalar"), ".", !(await leerArchivo(w.repo, ".pages.yml", "main", true)));
  // ronda 6: informe del mes, actualizaciones probadas solas y dependabot.yml (según lo que usa la web)
  for (const [ruta, datos] of flujosExtra(await archivosDeLaRaiz(w.repo).catch(() => []), flujoActual || archivos.get(".github/workflows/guardian.yml")?.toString() || "", ".", instalado ? await leerArchivo(w.repo, INFORME, "main", true) : "")) archivos.set(ruta, datos);
  // si la web tiene lista de lo que no se publica (se publica desde la raíz), que no publique lo del Guardián
  const ignorar = await leerArchivo(w.repo, ".assetsignore", "main", true);
  const ignorarNuevo = ignorar === undefined ? undefined : assetsIgnoreConGuardian(ignorar);
  if (ignorarNuevo) archivos.set(".assetsignore", Buffer.from(ignorarNuevo));
  // ronda 7: los botones del cliente en su panel (deshacer y volver a revisar), si todavía no los tiene
  const panel = reglas?.panel ?? archivos.get(".pages.yml")?.toString("utf-8") ?? (await leerArchivo(w.repo, ".pages.yml", "main", true));
  const panelNuevo = panel && conBotones(panel);
  if (panelNuevo || reglas) archivos.set(".pages.yml", Buffer.from(panelNuevo || reglas!.panel));
  const v = versionLocal();
  return abrirPullRequest(w.repo, {
    rama: instalado ? "guardian-actualizar" : "guardian-instalar",
    titulo: instalado ? `Guardián: poner al día (versión del ${v.fecha})` : `Guardián: revisar los cambios del panel antes de publicarlos${reglas ? `, y ${reglas.cuantas} ${reglas.cuantas === 1 ? "regla" : "reglas"}` : ""}`,
    cuerpo: [
      instalado ? "Pone al día el Guardián que lleva la web. Se ve igual y conserva sus ajustes." : "La web se ve igual. A partir de ahora:",
      "",
      instalado ? "" : "- **El Guardián mira cada cambio del cliente** antes de publicarlo. Si rompe la web, no sale.",
      panelNuevo ? "- **En el panel del cliente salen dos botones**: «Deshacer mi último cambio» y «Volver a revisar mi web»." : "",
      ...(reglas ? ["- **El panel no deja guardar los errores típicos**. Son las reglas que has elegido:", "", ...reglas.lista] : []),
      "",
      "<details><summary>Datos técnicos</summary>",
      "",
      `- Versión del Guardián: \`${v.huella}\` (${v.fecha})`,
      `- Archivos: ${archivos.size}`,
      instalado ? "- Se conservan su flujo de publicar y sus paquetes" : "- El cliente guarda en la rama `contenido`, que se crea sola; el Guardián pasa a `main` lo que está bien",
      "",
      "</details>",
      "",
      "Propuesta hecha desde la app del Guardián.",
    ].join("\n"),
    archivos,
    renovar: CARPETA_HERRAMIENTA,
  });
}

/** «Actualizar el Guardián» o «Preparar la propuesta»: al acabar, a verla y aceptarla. */
export async function proponerGuardian(w: Web): Promise<string | { redirigir: string }> {
  const e = await estadoWeb(w, false);
  let cuerpo: Html;
  try {
    return aVerla(w, await prepararPropuesta(w, e));
  } catch (err: any) {
    const yaAlDia = err instanceof ErrorGitHub && err.estado === 200; // «No hay nada que cambiar»
    cuerpo = yaAlDia
      ? salioBien("La web ya está al día.", "Ya lleva esta versión del Guardián (seguramente aceptaste la propuesta hace un momento). No hace falta hacer nada.", html`<a class="boton" href="/web/${w.id}">Volver a la web</a>`)
      : noSePudoProponer(err, "No se ha podido preparar la propuesta", [`/web/${w.id}`, "Volver"]);
  }
  return ficha(e, e.repo?.guardianInstalado ? "resumen" : "instalar", cuerpo, `Guardián · ${w.nombre}`);
}

/** Una versión nueva del Guardián, en todas las webs que la necesitan de una vez. Después se aceptan juntas en «Propuestas». */
export async function actualizarGuardianes(): Promise<string | { redirigir: string }> {
  const estados = await Promise.all(leerWebs().filter((w) => w.repo && w.tipo !== "ajena").map((w) => estadoWeb(w)));
  const mal: string[] = [];
  await Promise.all(
    estados.filter((e) => e.alDia === false && !e.propuestaGuardian).map((e) =>
      prepararPropuesta(e.web, e).catch((err) => {
        // estado 200: «no hay nada que cambiar», la web ya la tenía
        if (!(err instanceof ErrorGitHub && err.estado === 200)) mal.push(`${e.web.nombre}: ${enClaro(err, e.web.repo)}.`);
      }),
    ),
  );
  if (!mal.length) return { redirigir: "/propuestas" };
  return pagina({ titulo: "Actualizar el Guardián", seccion: "pendiente", cuerpo: fallo("Alguna web no se ha podido preparar", mal.join(" "), ["/propuestas", "Ver las que sí"]) });
}
