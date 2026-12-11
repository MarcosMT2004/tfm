// Pantalla «Mis webs» y la ficha de cada web (resumen, informe, historial, instalar).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { cambiosDelCliente, EstadoWeb, estadoWeb } from "../estado.js";
import { explicarCausa, leerReglas, campoLegible, reglaLegible, type Regla } from "../explicar.js";
import type { Paso } from "../github.js";
import { leerWebs, Web } from "../registro.js";
import { comparar } from "../../cliente-torpe/comparar.js";
import { chip, crudo, duracion, fecha, haceCuanto, html, Html, markdown, num, pagina, punto, Tono } from "../vista.js";

const TIPOS: Record<Web["tipo"], string> = { cliente: "Clientes", prueba: "Pruebas", ajena: "Webs ajenas del experimento" };

export async function misWebs(): Promise<string> {
  const webs = leerWebs();
  const estados = await Promise.all(webs.map((w) => estadoWeb(w)));
  const grupos = (["cliente", "prueba", "ajena"] as const).map((t) => [t, estados.filter((e) => e.web.tipo === t)] as const).filter(([, es]) => es.length);
  const activas = estados.filter((e) => e.repo?.guardianInstalado).length;
  const frenados = estados.reduce((n, e) => n + cambiosDelCliente(e.pasos).filter((p) => p.estado === "frenado").length, 0);
  const sinToken = estados.find((e) => e.errorGitHub);
  const medidas = estados.filter((e) => e.resumen && e.conReglas);
  const hoy = medidas.reduce((n, e) => n + e.resumen!.rompenRealistas, 0);
  const luego = medidas.reduce((n, e) => n + e.conReglas!.rompenRealistas, 0);
  const evita = hoy ? Math.round((1 - luego / hoy) * 100) : 0;
  const tope = Math.max(1, ...estados.map((e) => e.resumen?.rompenRealistas ?? 0));
  return pagina({
    titulo: "Mis webs",
    seccion: "webs",
    cuerpo: html`
      <div class="banda">
        <div class="encabezado">
          <div>
            <h1>Mis webs</h1>
            <p class="subtitulo">${hoy ? `Con las reglas propuestas para el panel, tus webs se libran de ${evita} de cada 100 fallos que hoy el cliente puede provocar sin querer. Lo demás lo frena el Guardián antes de publicar.` : "Cada cambio que hace el cliente en el panel pasa por el Guardián antes de publicarse."}</p>
          </div>
          <div class="acciones"><form method="post" action="/actualizar"><button class="boton" type="submit" title="Volver a leer GitHub">Actualizar</button></form><a class="boton boton-principal" href="/anadir">Añadir web</a></div>
        </div>
        <div class="cifras">
          <div class="cifra"><b>${webs.length}</b><span>webs, ${activas} con el Guardián</span></div>
          <div class="cifra cifra-acento"><b>${hoy || "—"}</b><span>fallos que el panel de hoy deja pasar</span></div>
          <div class="cifra"><b>${hoy ? luego : "—"}</b><span>con las reglas propuestas</span></div>
          <div class="cifra"><b>${sinToken ? "—" : frenados}</b><span>cambios frenados por el Guardián</span></div>
        </div>
      </div>
      ${sinToken ? html`<p class="error">${sinToken.errorGitHub!.startsWith("Sin token") ? "Falta el token de GitHub" : sinToken.errorGitHub}, así que no se ve el recorrido de los cambios ni el historial. <a href="/token">Pon o cambia el token aquí</a>: son dos minutos.</p>` : ""}
      ${grupos.map(
        ([tipo, es]) => html`
          <h2 class="grupo-titulo">${TIPOS[tipo]} <span>${es.length}</span></h2>
          <div class="tablero">
            <div class="tablero-cabeza" aria-hidden="true"><span>Web</span><span>Último cambio del cliente</span><span>Fallos: hoy → con reglas</span><span></span></div>
            ${es.map((e) => filaWeb(e, tope))}
          </div>`,
      )}
      ${webs.length ? "" : html`<p class="vacio">Todavía no hay ninguna web. <a href="/anadir">Añade la primera</a>.</p>`}`,
  });
}

/** El camino del último cambio del cliente: Panel → Guardián → Web publicada. */
export function ruta(e: EstadoWeb): Html {
  const ultimo = cambiosDelCliente(e.pasos)[0];
  const con = !!e.repo?.guardianInstalado;
  const desconocido = !e.repo && e.web.tipo !== "ajena";
  const frenado = ultimo?.estado === "frenado";
  const [g, v2, w] = frenado ? ["e-stop", "v-off", "e-off"] : con ? ["e-on e-guardian", "", "e-on"] : ["e-salto", "", "e-on"];
  const pie = frenado
    ? html`<span class="frenado">Frenado</span> ${haceCuanto(ultimo.fecha)}<small>${ultimo.titulo}</small>`
    : ultimo
      ? html`Publicado ${haceCuanto(ultimo.fecha)}<small>${ultimo.titulo}</small>`
      : e.web.tipo === "ajena"
        ? html`Web del experimento<small>Sin Guardián: el Cliente Torpe la prueba en una copia</small>`
        : html`${e.frase}<small>${e.detalle}</small>`;
  return html`
    <div class="ruta${desconocido ? " ruta-gris" : ""}" role="img" aria-label="${frenado ? "El último cambio lo frenó el Guardián" : con ? "Los cambios pasan por el Guardián" : "Los cambios van directos a la web, sin Guardián"}">
      <span class="estacion e-on"></span><span class="via"></span><span class="estacion ${g}"></span><span class="via ${v2}"></span><span class="estacion ${w}"></span>
      <span class="ruta-nombres"><span>Panel</span><span>${con ? "Guardián" : "Sin Guardián"}</span><span>Web</span></span>
    </div>
    <div class="ruta-pie">${pie}</div>`;
}

function mini(e: EstadoWeb, tope: number): Html {
  const r = e.resumen;
  if (!r) return html`<div class="mini-cifras"><span class="sin">Sin probar todavía</span></div>`;
  const x = (n: number) => `${(n / tope) * 100}%`;
  const despues = e.conReglas?.rompenRealistas;
  return html`
    <div class="mini-pista" title="${r.rompenRealistas} fallos hoy${despues !== undefined ? `, ${despues} con las reglas propuestas` : ""}">
      ${despues !== undefined ? html`<span class="mini-tramo" style="left:${x(despues)};width:${x(r.rompenRealistas - despues)}"></span><span class="mini-luego" style="left:${x(despues)}"></span>` : ""}
      <span class="mini-hoy" style="left:${x(r.rompenRealistas)}"></span>
    </div>
    <div class="mini-cifras"><b>${r.rompenRealistas}</b>${despues !== undefined ? html` → <b>${despues}</b> <span class="sin">fallos</span>` : html` <span class="sin">fallos · reglas sin comprobar</span>`}</div>`;
}

function filaWeb(e: EstadoWeb, tope: number): Html {
  return html`
    <a class="web" href="/web/${e.web.id}">
      <div>
        <div class="web-nombre">${e.web.nombre}</div>
        <div class="web-repo">${e.web.repo ?? "solo en el ordenador"}</div>
      </div>
      <div class="web-ruta">${ruta(e)}</div>
      <div class="web-fallos">${mini(e, tope)}</div>
      <span class="web-ir" aria-hidden="true">→</span>
    </a>`;
}

type Pestana = "resumen" | "informe" | "historial" | "instalar";

function ficha(e: EstadoWeb, actual: Pestana, cuerpo: Html, titulo?: string): string {
  const w = e.web;
  const pestanas: [Pestana, string, boolean][] = [
    ["resumen", "Resumen", true],
    ["informe", "Informe", !!e.resumen],
    ["historial", "Historial", !!e.repo?.guardianInstalado],
    ["instalar", "Instalar el Guardián", e.instalar],
  ];
  return pagina({
    titulo: titulo ?? w.nombre,
    seccion: "webs",
    cuerpo: html`
      <div class="banda"><div class="migas"><a href="/">Mis webs</a> / ${w.nombre}</div>
      <div class="encabezado">
        <div>
          <h1>${w.nombre}</h1>
          <p class="subtitulo" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${punto(e.tono)} ${e.frase}${e.repo ? html` · <a href="${e.repo.url}">${w.repo}</a>` : ""}</p>
        </div>
        ${w.copia || w.config ? html`<a class="boton" href="/probar?web=${w.id}">Probar un cambio</a>` : ""}
      </div>
      <nav class="pestanas">${pestanas.filter(([, , si]) => si).map(([p, t]) => html`<a href="/web/${w.id}${p === "resumen" ? "" : "/" + p}"${crudo(p === actual ? ' aria-current="page"' : "")}>${t}</a>`)}</nav></div>
      ${cuerpo}`,
  });
}

export async function resumenWeb(w: Web): Promise<string> {
  const e = await estadoWeb(w);
  const r = e.resumen;
  const cambios = cambiosDelCliente(e.pasos);
  const frenados = cambios.filter((p) => p.estado === "frenado").length;
  const si = (b: boolean | undefined, s = "Sí", n = "No") => (b ? chip(s, "bien") : chip(n, "neutro"));
  return ficha(
    e,
    "resumen",
    html`
      ${w.nota ? html`<p class="nota" style="margin-bottom:24px">${w.nota}</p>` : ""}
      <div class="cifras">
        <div class="cifra"><b>${r ? r.probados : "—"}</b><span>cambios raros probados</span></div>
        <div class="cifra cifra-acento"><b>${r ? r.rompenRealistas : "—"}</b><span>rompen algo y el panel los deja guardar</span></div>
        <div class="cifra"><b>${e.reglas || "—"}</b><span>reglas propuestas para el panel</span></div>
        <div class="cifra"><b>${e.repo?.guardianInstalado ? cambios.length : "—"}</b><span>cambios del cliente revisados${frenados ? ` (${frenados} frenados)` : ""}</span></div>
      </div>
      ${e.conReglas && r ? html`<p class="nota">Con el panel propuesto, los cambios realistas que rompen algo bajan de <strong>${r.rompenRealistas}</strong> a <strong>${e.conReglas.rompenRealistas}</strong>. Lo que queda lo vigila el Guardián.</p>` : ""}
      <h2>Guardián</h2>
      <div class="caja">
        ${
          e.repo
            ? html`<dl class="lista-datos">
                <dt>Instalado</dt><dd>${si(e.repo.guardianInstalado)}</dd>
                <dt>Rama «contenido»</dt><dd>${si(e.repo.ramaContenido, "Existe", "No existe")}</dd>
                <dt>El panel guarda en</dt><dd>${e.repo.ramaPrincipal === "contenido" ? chip("contenido (pasa por el Guardián)", "bien") : chip(`${e.repo.ramaPrincipal} (no pasa por el Guardián)`, e.repo.guardianInstalado ? "aviso" : "neutro")}</dd>
                <dt>Repositorio</dt><dd><a href="${e.repo.url}">${w.repo}</a> ${e.repo.privado ? chip("privado") : chip("público")}</dd>
              </dl>`
            : html`<p class="nota">${e.errorGitHub ?? "Esta web no tiene repositorio en GitHub apuntado."}</p>`
        }
      </div>
      ${cambios.length ? html`<h2>Últimos cambios del cliente</h2><ul class="historial">${cambios.slice(0, 3).map((p) => filaPaso(w, p))}</ul><p style="margin-top:10px"><a href="/web/${w.id}/historial">Ver todo el historial</a></p>` : ""}
      <h2>Archivos</h2>
      <div class="caja"><dl class="lista-datos">
        <dt>Configuración</dt><dd>${w.config ? html`<code>${w.config}</code>` : "—"}</dd>
        <dt>Resultados</dt><dd>${w.resultados ? html`<code>${w.resultados}</code>` : "—"}</dd>
        <dt>Copia de prueba</dt><dd>${w.copia ? html`<code>${w.copia}</code> ${existsSync(w.copia) ? "" : chip("no está en este ordenador", "aviso")}` : "—"}</dd>
      </dl></div>`,
  );
}

const ORDEN_TONO = (f: { grave: boolean; realista: boolean }) => (f.realista ? 0 : 2) + (f.grave ? 0 : 1);

export async function informeWeb(w: Web): Promise<string> {
  const e = await estadoWeb(w, false);
  const r = e.resumen!;
  const fallos = r.causas.map(explicarCausa).sort((a, b) => ORDEN_TONO(a) - ORDEN_TONO(b) || b.campos.length - a.campos.length);
  const realistas = fallos.filter((f) => f.realista);
  const otros = fallos.filter((f) => !f.realista);
  const reglas = leerReglas(w.resultados!);
  const comp = comparar(w.resultados!);
  const filaFallo = (f: ReturnType<typeof explicarCausa>) => html`
    <li class="fallo">
      ${punto(f.grave ? "mal" : "aviso")}
      <div class="fallo-frase">${f.frase}</div>
      <div class="fallo-solucion"><strong>Solución:</strong> ${f.solucion}.</div>
      <details><summary>Detalle técnico</summary><div class="tecnico">${f.tecnico}${f.campos.filter((c) => c !== "?").length ? html`<br>Campos: ${f.campos.filter((c) => c !== "?").join(", ")}` : ""}${f.detalle ? html`<br>${f.detalle}` : ""}</div></details>
    </li>`;
  return ficha(
    e,
    "informe",
    html`
      <p class="subtitulo" style="margin-bottom:20px">El Cliente Torpe probó en una copia ${r.probados} cambios raros en los ${r.campos} campos del panel (${fecha(r.fecha, false)}, ${num(r.minutos)} min). Aquí están, en palabras normales, los que rompen algo.</p>
      <div class="cifras">
        <div class="cifra"><b>${r.realistas}</b><span>cambios que el panel deja guardar hoy</span></div>
        <div class="cifra cifra-acento"><b>${r.rompenRealistas}</b><span>de ellos rompen algo</span></div>
        <div class="cifra"><b>${realistas.length}</b><span>fallos distintos</span></div>
        <div class="cifra"><b>${e.conReglas ? e.conReglas.rompenRealistas : "—"}</b><span>rompen algo con el panel propuesto</span></div>
      </div>
      <p class="nota">${punto("mal")} grave: la web no se publica o queda rota · ${punto("aviso")} leve: se ve mal pero se publica</p>
      ${comp ? html`<p class="nota">Frente a cambios al azar con el mismo número de pruebas (media de ${comp.semillas} semillas): el Cliente Torpe encuentra <strong>${comp.torpe.pares}</strong> fallos distintos y el azar ${num(comp.azar.pares)}${comp.soloAzar.length ? `; el azar encontró ${comp.soloAzar.length} que el Cliente Torpe no` : ", y nada que el Cliente Torpe no encontrase"}. Ver <a href="/cifras">Cifras</a>.</p>` : ""}
      <h2>Lo que puede hacer el cliente hoy y rompe la web</h2>
      ${realistas.length ? html`<ul class="fallos">${realistas.map(filaFallo)}</ul>` : html`<p class="vacio">Ningún cambio que el panel deja guardar rompe la web.</p>`}
      ${otros.length ? html`<details style="margin-top:16px"><summary>${otros.length} fallos más que el panel ya impide (solo pasarían editando los archivos a mano)</summary><ul class="fallos">${otros.map(filaFallo)}</ul></details>` : ""}
      ${
        reglas
          ? html`
        <h2>Reglas propuestas para el panel</h2>
        <p class="nota">Se añaden al <code>.pages.yml</code>. Así el propio panel no deja guardar lo que la web rechaza.</p>
        <div class="envoltura-tabla"><table class="tabla tabla-apilada">
          <thead><tr><th>Campo</th><th>Regla</th><th>Por qué</th><th>De dónde sale</th></tr></thead>
          <tbody>${agruparReglas(reglas.reglas).map(({ g, veces }) => html`<tr><td><strong>${campoLegible(g.campo)}</strong>${veces > 1 ? html` <span class="nota">(en ${veces} sitios)</span>` : ""}</td><td>${reglaLegible(g)}</td><td>${g.porque}</td><td class="nota">${g.origen}</td></tr>`)}</tbody>
        </table></div>
        ${
          reglas.notas.length
            ? html`<h2>Lo que el panel no puede impedir</h2>
        <p class="nota">Pages CMS no tiene forma de exigir esto. Lo vigila el Guardián antes de publicar.</p>
        <ul class="fallos">${reglas.notas.map((n) => html`<li class="fallo">${punto("acento")}<div class="fallo-frase">${campoLegible(n.campo)}: ${n.que}.</div><div class="fallo-solucion"><strong>Arreglo:</strong> ${n.arreglo}.</div></li>`)}</ul>`
            : ""
        }`
          : ""
      }
      <p class="nota" style="margin-top:24px">Informe completo: <code>${w.resultados}/informe.md</code></p>`,
    `Informe · ${w.nombre}`,
  );
}

const ESTADO_PASO: Record<Paso["estado"], [string, Tono]> = {
  publicado: ["Publicado", "bien"],
  "publicado-con-avisos": ["Publicado con avisos", "aviso"],
  frenado: ["Frenado", "mal"],
  "sin-cambios": ["Sin cambios de contenido", "neutro"],
  sincronizado: ["Puesta al día", "neutro"],
  "en-curso": ["Revisando…", "acento"],
  error: ["Error del Guardián", "aviso"],
};

/** «Update datos/fotografia.json (via Pages CMS)» → «Cambio desde el panel en fotografia.json». */
export function tituloLegible(t: string): string {
  const m = t.match(/^(Update|Create|Delete) (.+?) \(via Pages CMS\)$/);
  if (!m) return t;
  const verbo = { Update: "Cambio", Create: "Nuevo", Delete: "Borrado" }[m[1] as "Update"];
  return `${verbo} desde el panel en ${m[2].split("/").pop()}`;
}

function filaPaso(w: Web, p: Paso): Html {
  const [texto, tono] = ESTADO_PASO[p.estado];
  if (p.estado === "sincronizado")
    return html`<li class="cambio cambio-sincro"><div class="cambio-cabeza">${punto("neutro")}<span class="cambio-titulo">Marcos cambió la web (${tituloLegible(p.titulo)}); la rama del cliente se puso al día</span><span class="cambio-fecha">${fecha(p.fecha)}</span></div></li>`;
  const r = p.resultado;
  const graves = r?.avisos.filter((a) => a.grave) ?? [];
  const leves = r?.avisos.filter((a) => !a.grave) ?? [];
  return html`
    <li class="cambio">
      <div class="cambio-cabeza">${chip(texto, tono)}<span class="cambio-titulo">${tituloLegible(p.titulo)}</span><span class="cambio-fecha" title="${fecha(p.fecha)}">${haceCuanto(p.fecha)}</span></div>
      <div class="cambio-cuerpo">
        ${graves.map((a) => html`<div class="aviso"><b>${a.donde}:</b> ${a.que}. <span class="nota">Qué hacer: ${a.hacer}.</span></div>`)}
        ${leves.map((a) => html`<div class="aviso aviso-leve"><b>${a.donde}:</b> ${a.que}. <span class="nota">Qué hacer: ${a.hacer}.</span></div>`)}
        ${r?.cambios.length ? html`<ul>${r.cambios.slice(0, 6).map((c) => html`<li>${c.campo}: <span class="antes">${c.antes}</span> → ${c.despues}</li>`)}${r.cambios.length > 6 ? html`<li class="nota">y ${r.cambios.length - 6} cambios más</li>` : ""}</ul>` : ""}
        ${r && (r.nuevas.length || r.borradas.length || r.fotosNuevas.length || r.fotosBorradas.length) ? html`<ul>${r.nuevas.map((x) => html`<li>Nuevo: ${x}</li>`)}${r.borradas.map((x) => html`<li>Borrado: ${x}</li>`)}${r.fotosNuevas.map((x) => html`<li>Foto subida: ${x.split("/").pop()}</li>`)}${r.fotosBorradas.map((x) => html`<li>Foto borrada: ${x.split("/").pop()}</li>`)}</ul>` : ""}
        ${!r && p.estado !== "en-curso" ? html`<p class="nota">No se pudo leer el aviso de esta ejecución.</p>` : ""}
      </div>
      <div class="enlaces">
        <span>${p.autor}</span>${p.segundos ? html`<span>revisado en ${duracion(p.segundos)}</span>` : ""}
        ${p.estado === "frenado" ? html`<a href="/web/${w.id}/correo/${p.id}">Ver el correo al cliente</a>` : ""}
        ${p.resultado?.casos?.length ? html`<form method="post" action="/web/${w.id}/aprender/${p.id}" style="display:inline"><button type="submit" class="enlace-boton" title="El Cliente Torpe probará este valor en todos los campos del mismo tipo de todas las webs">Aprender este caso</button></form>` : ""}
        <a href="${p.url}">Ver en GitHub</a>
      </div>
    </li>`;
}

export async function historialWeb(w: Web, filtro?: string): Promise<string> {
  const e = await estadoWeb(w);
  const cambios = cambiosDelCliente(e.pasos);
  const pasos = filtro === "cliente" ? e.pasos.filter((p) => p.rama === "contenido") : filtro === "frenados" ? e.pasos.filter((p) => p.estado === "frenado") : e.pasos;
  const enlace = (f: string | undefined, t: string) => html`<a href="/web/${w.id}/historial${f ? "?ver=" + f : ""}"${crudo(f === filtro ? ' aria-current="page"' : "")}>${t}</a>`;
  return ficha(
    e,
    "historial",
    html`
      <div class="encabezado" style="margin-bottom:16px">
        <p class="subtitulo">Cada vez que el cliente guarda en el panel, el Guardián revisa el cambio en GitHub Actions. ${cambios.length} cambios revisados: ${cambios.filter((p) => p.estado.startsWith("publicado")).length} publicados y ${cambios.filter((p) => p.estado === "frenado").length} frenados.</p>
        <nav class="filtros"><form method="post" action="/actualizar" style="display:inline"><button class="boton" type="submit" style="margin-right:8px">Actualizar</button></form>${enlace(undefined, "Todo")}${enlace("cliente", "Solo del cliente")}${enlace("frenados", "Frenados")}</nav>
      </div>
      ${e.errorGitHub ? html`<p class="error">${e.errorGitHub}</p>` : ""}
      ${pasos.length ? html`<ul class="historial">${pasos.map((p) => filaPaso(w, p))}</ul>` : html`<p class="vacio">Todavía no hay nada en el historial.</p>`}`,
    `Historial · ${w.nombre}`,
  );
}

export async function correoWeb(w: Web, id: number): Promise<string | undefined> {
  const e = await estadoWeb(w);
  const p = e.pasos.find((x) => x.id === id);
  if (!p?.resultado) return undefined;
  const r = p.resultado;
  // el mismo texto que escribe el Guardián (mensaje.ts), sin los detalles técnicos
  const md = [
    r.veredicto === "frenado" ? `# ⛔ Tu cambio en ${w.nombre} no se ha publicado` : `# ✅ Tu cambio en ${w.nombre} está bien`,
    "",
    r.veredicto === "frenado" ? "La web sigue como estaba. Esto es lo que hay que arreglar:" : "",
    "",
    ...r.avisos.filter((a) => a.grave).map((a) => `- **${a.donde}:** ${a.que}. **Qué hacer:** ${a.hacer}.`),
    ...(r.avisos.some((a) => !a.grave) ? ["", "Además:", ""] : []),
    ...r.avisos.filter((a) => !a.grave).map((a) => `- **${a.donde}:** ${a.que}. **Qué hacer:** ${a.hacer}.`),
    "",
    "## Lo que has cambiado",
    "",
    ...r.cambios.map((c) => `- ${c.campo}: ${c.antes} → ${c.despues}`),
  ].join("\n");
  return ficha(
    e,
    "historial",
    html`
      <p class="subtitulo" style="margin-bottom:20px">Así le llega al cliente el aviso de este cambio frenado (${fecha(p.fecha)}). Con copia oculta a Marcos. Solo se envía si la web tiene puestos los datos del correo en GitHub.</p>
      <div class="correo">
        <dl class="correo-cabeza"><dt>De</dt><dd>Tu web</dd><dt>Para</dt><dd>el cliente (secreto CORREO_CLIENTE)</dd><dt>Asunto</dt><dd><strong>Tu último cambio en la web no se ha publicado</strong></dd></dl>
        <div class="correo-cuerpo">${markdown(md)}</div>
      </div>
      <p style="margin-top:16px"><a href="/web/${w.id}/historial">← Volver al historial</a></p>`,
    `Correo · ${w.nombre}`,
  );
}

export async function instalarWeb(w: Web): Promise<string> {
  const e = await estadoWeb(w, false);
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
  return ficha(
    e,
    "instalar",
    html`
      <div class="rejilla-2">
        <div class="caja">${markdown(leeme.replace(/^# .*\n/, ""))}</div>
        <div class="caja">
          <h3 style="margin-top:0">Archivos preparados</h3>
          <p class="nota">En <code>${carpeta}</code>. Se copian tal cual en la web.</p>
          <ul>${archivos.map((a) => html`<li><code>${a}</code></li>`)}</ul>
        </div>
      </div>`,
    `Instalar · ${w.nombre}`,
  );
}

/** El mismo campo en varias páginas con la misma regla sale una vez. */
function agruparReglas(rs: Regla[]): { g: Regla; veces: number }[] {
  const grupos = new Map<string, { g: Regla; veces: number }>();
  for (const g of rs) {
    const k = `${campoLegible(g.campo)}|${reglaLegible(g)}|${g.porque}`;
    const v = grupos.get(k);
    if (v) v.veces++;
    else grupos.set(k, { g, veces: 1 });
  }
  return [...grupos.values()];
}
