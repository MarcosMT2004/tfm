// Pantalla «Añadir web»: se pega el repositorio (o una carpeta del ordenador) y la app hace una copia en
// webs-de-prueba/, instala lo que necesita la web y pasa «npm run preparar» (Cliente Torpe + reglas +
// archivos del Guardián), enseñando el progreso en directo. Nunca toca la web original.
import { movilesDemo } from "./demo.js";
import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import type { Resultado } from "../../guardian/resultado.js";
import { basename, resolve, sep } from "node:path";
import { token } from "../github.js";
import { crearFila } from "../en-fila.js";
import { enClaro } from "../estado.js";
import { repositoriosPorAnadir } from "../repositorios.js";
import { guardarWeb, idDesde, leerWebs, leerOrigen, TipoWeb } from "../registro.js";
import { avisos, enCurso, lanzar, Paso, Tarea, tarea, todas } from "../tareas.js";
import { chip, crudo, duracion, fecha, html, Html, markdown, mayuscula, pagina, punto, type Tono } from "../vista.js";
import { bloqueAviso, puerta } from "../puerta.js";
import { htmlDelCorreo } from "../../guardian/correo.js";
import { agruparAvisos } from "../aviso.js";
import { leerAviso } from "./probar.js";

/** La lista de webs que se pueden añadir. Llega después que la pantalla: hay que preguntar a GitHub por cada repositorio. */
export async function listaDeRepositorios(): Promise<string> {
  try {
    const { conPanel, sinPanel } = await repositoriosPorAnadir(leerWebs().flatMap((w) => (w.repo ? [w.repo] : [])));
    const resto = sinPanel ? html` ${sinPanel === 1 ? "Otro repositorio no tiene" : `Otros ${sinPanel} repositorios no tienen`} panel: ahí no hay nada que vigilar.` : "";
    if (!conPanel.length) return html`<p class="nota">No hay más webs con panel en tu GitHub.${resto}</p>`.toString();
    return html`<form method="post" action="/anadir/varias" class="repositorios">
      <ul>${conPanel.map((r) => html`<li><label><input type="checkbox" name="r|${r.repo}" value="si"${crudo(conPanel.length === 1 ? " checked" : "")}><span class="solo-lector">Añadir ${r.repo}</span></label><input type="text" name="n|${r.repo}" value="${r.nombre}" aria-label="Nombre para ${r.repo}" maxlength="60" autocomplete="off"><small>${r.repo}</small></li>`)}</ul>
      <div class="campo">${meFio(false, true)}</div>
      <p class="acciones"><button class="boton boton-principal" type="submit">Añadir las marcadas</button><span class="nota">Se revisan de una en una; puedes seguir usando la app.${resto}</span></p>
    </form>`.toString();
  } catch (e) {
    return html`<p class="nota">No se han podido leer tus repositorios: ${enClaro(e).replace(/\.$/, "")}. Escribe el de la web aquí debajo.</p>`.toString();
  }
}

/** La casilla que deja ejecutar los programas de la web sin límites (limites.ts). */
const meFio = (marcada: boolean, varias = false) => html`<label class="opcion"><input type="checkbox" name="confianza" value="si"${crudo(marcada ? " checked" : "")}><div><strong>${varias ? "Me fío de quien las hizo" : "Me fío de quien la hizo"}</strong><span>Muchas webs ejecutan programas para generarse, y podrían leer los archivos de tu ordenador. Si no lo marcas, solo se añaden las que no los necesitan.</span></div></label>`;

const fila = crearFila((v: Record<string, string> & { origen: string }) => anadir(v).tarea, (t, seguir) => void avisos.once(`fin:${t.id}`, seguir));

export function anadirVarias(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  const repos = Object.keys(v).filter((k) => k.startsWith("r|")).map((k) => k.slice(2));
  if (!repos.length) return { error: "Marca al menos una web de la lista." };
  const t = fila.poner(repos.map((origen) => ({ origen, nombre: v[`n|${origen}`] ?? "", tipo: "cliente", modo: "completo", confianza: v.confianza ?? "" })));
  return t ? { tarea: t } : { error: "Esas webs ya se están revisando." };
}

export function formularioAnadir(error?: string, valores: Record<string, string> = {}): string {
  const recientes = todas().filter((t) => t.webId !== "probar-demo").slice(0, 6); // la de «Enséñalo» se repite mucho y no es de ninguna web
  return pagina({
    titulo: "Añadir web",
    seccion: "webs",
    cuerpo: html`
      <div class="banda"><div class="encabezado"><div>
        <h1>Añadir web</h1>
        <p class="subtitulo">Se prueba en una copia, en este ordenador. La web publicada no se toca.</p>
      </div></div></div>
      ${fila.esperan.length ? html`<p class="aviso-caja">Después: ${fila.esperan.map((x) => x.nombre || x.origen).join(", ")}.</p>` : ""}
      ${token() ? html`<h2>Tus webs en GitHub</h2><div data-cargar="/anadir/repositorios"><p class="nota">Buscando las que tienen panel…</p></div>` : html`<p class="alerta-suave alerta-linea">${punto("acento")}<span><strong>Con GitHub conectado las eliges de una lista.</strong> Se tarda dos minutos.</span> <a class="boton" href="/token">Conectar</a></p>`}
      <details class="plegado escribir-cual"${crudo(token() && !error && !valores.origen ? "" : " open")}><summary>${token() ? "O escribe cuál" : "Escribe cuál"}</summary>
      <form class="formulario" method="post" action="/anadir" data-espera="Empezando…">
        ${error ? html`<p class="error">${error}</p>` : ""}
        <div class="campo">
          <label for="origen">Repositorio de GitHub o carpeta del ordenador</label>
          <input type="text" id="origen" name="origen" required placeholder="usuario/mi-web" value="${valores.origen ?? ""}" autocomplete="off" spellcheck="false">
          <div class="ayuda">La web tiene que usar el panel Pages CMS.${token() ? "" : " Sin conectar GitHub solo se pueden copiar repositorios públicos."}</div>
        </div>
        <div class="campo">
          <label for="nombre">Nombre</label>
          <input type="text" id="nombre" name="nombre" placeholder="Web de Ana" value="${valores.nombre ?? ""}">
          <div class="ayuda">Como la quieres ver en la lista. Si lo dejas vacío, se usa el del repositorio.</div>
        </div>
        <div class="campo">
          <label>Qué hacer</label>
          <div class="opciones">
            <label class="opcion"><input type="radio" name="modo" value="completo" ${valores.modo !== "rapido" ? "checked" : ""}><div><strong>Revisión completa</strong><span>Busca fallos, propone reglas y prepara el Guardián. De 1 a 20 minutos, según lo grande que sea.</span></div></label>
            <label class="opcion"><input type="radio" name="modo" value="rapido" ${valores.modo === "rapido" ? "checked" : ""}><div><strong>Solo preparar el Guardián</strong><span>Sin pruebas. Menos de un minuto.</span></div></label>
          </div>
        </div>
        <div class="campo">
          <label for="tipo">Tipo</label>
          <select id="tipo" name="tipo">
            <option value="cliente" ${valores.tipo === "cliente" || !valores.tipo ? "selected" : ""}>Web de un cliente</option>
            <option value="prueba" ${valores.tipo === "prueba" ? "selected" : ""}>Prueba</option>
            <option value="ajena" ${valores.tipo === "ajena" ? "selected" : ""}>Web de otra persona, solo para medir</option>
          </select>
        </div>
        <div class="campo">${meFio(valores.confianza === "si")}</div>
        <details class="plegado" ${valores.volver || valores.orden ? "open" : ""}><summary>Si la web es especial</summary>
          <div class="campo">
            <label for="orden">Orden que genera la web</label>
            <input type="text" id="orden" name="orden" placeholder="hugo" value="${valores.orden ?? ""}" autocomplete="off" spellcheck="false">
            <div class="ayuda">Déjalo vacío: la app la averigua sola. Solo hace falta si te dice que no sabe cómo se genera.</div>
          </div>
        </details>
        <div><button class="boton boton-principal" type="submit">Copiar y revisar</button></div>
      </form></details>
      ${
        recientes.length
          ? html`<h2>Últimas revisiones y pruebas</h2>
        <ul class="historial">${recientes.map((t) => html`<li class="cambio"><div class="cambio-cabeza">${estadoChip(t)}<a class="cambio-titulo" href="/tarea/${t.id}">${t.titulo}</a><span class="cambio-fecha">${fecha(t.inicio)}</span></div></li>`)}</ul>`
          : ""
      }`,
  });
}

/** ¿El Guardián frenó el cambio de esta prueba? (tiene casos que aprender) */
export function frenado(t: Tarea): boolean {
  const r = resultadoDe(t);
  return !!r?.casos?.length;
}

export function resultadoDe(t: Tarea): Resultado | undefined {
  if (!t.aviso) return undefined;
  const f = t.aviso.replace(/aviso\.md$/, "resultado.json");
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
}

// «Probar un cambio»: el resultado se cuenta como en el historial (la puerta y los avisos), y lo demás
// (el correo que recibiría el cliente y el registro) se pliega. Lo primero que se ve es el veredicto.
const VEREDICTO: Record<Resultado["veredicto"], [titulo: string, estado: string, tono: Tono]> = {
  frenado: ["El Guardián lo frenaría", "No pasa", "mal"],
  "publicado-con-avisos": ["Se publicaría, con avisos", "Pasa con avisos", "aviso"],
  publicado: ["Se publicaría", "Pasa", "bien"],
  "sin-cambios": ["No cambia nada de la web", "Sin cambios", "neutro"],
  esperando: ["Esperaría tu visto bueno (toca algo delicado)", "Espera tu visto bueno", "acento"],
};

export function resultadoPrueba(r: Resultado): Html {
  const [titulo, estado, tono] = VEREDICTO[r.veredicto] ?? VEREDICTO.publicado;
  // puerta() dibuja un cambio del historial: se le pasa el resultado con la forma de un «paso»
  const comoPaso = { id: 0, url: "", fecha: r.fecha, rama: "contenido", titulo: "", autor: "", estado: r.veredicto, resultado: r };
  const avisos = agruparAvisos(r.avisos).sort((a, b) => Number(b.grave) - Number(a.grave));
  // el mismo correo que manda el Guardián; si no hay nada que decir, no se manda ninguno
  const correo = r.avisos.length && ["frenado", "publicado-con-avisos"].includes(r.veredicto) ? htmlDelCorreo({ web: r.web, avisos: r.avisos, cambios: r.cambios, panel: "https://app.pagescms.org" }) : undefined;
  return html`
    <section class="resultado-prueba detalle">
      <span class="etiqueta">${punto(tono)}${chip(estado, tono)}</span>
      <h2>${titulo}</h2>
      ${puerta(comoPaso, true)}
      ${avisos.map((a) => bloqueAviso(a))}
      ${correo ? html`<details class="plegado"><summary>El correo que recibiría el cliente</summary><div class="correo"><iframe class="correo-hoja" title="El correo" srcdoc="${correo}" sandbox></iframe></div></details>` : html`<p class="nota">El cliente no recibiría ningún correo: no hay nada que decirle.</p>`}
    </section>`;
}

function estadoChip(t: Tarea) {
  return t.estado === "bien" ? chip("Terminada", "bien") : t.estado === "mal" ? chip("Con error", "mal") : chip("En curso", "acento");
}

/** Comprueba lo pedido y lanza la tarea. Devuelve la tarea o un error para enseñarlo en el formulario. */
export function anadir(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  const origen = (v.origen ?? "").trim();
  if (!origen) return { error: "Falta el repositorio o la carpeta." };
  const { local, repo } = leerOrigen(origen);
  if (!local && !repo) return { error: "No reconozco eso como repositorio de GitHub («dueño/nombre» o su enlace) ni como carpeta de este ordenador." };
  const nombre = (v.nombre ?? "").trim() || (repo ? repo.split("/")[1] : basename(local!));
  const webs = leerWebs();
  // si la web ya estaba (mismo repositorio), se repasa con el mismo identificador
  const yaEsta = webs.find((w) => repo && w.repo?.toLowerCase() === repo.toLowerCase());
  const id = yaEsta?.id ?? idDesde(nombre, webs.map((w) => w.id));
  if (enCurso(id)) return { error: "Esa web ya se está revisando. Espera a que termine." };
  const copia = `webs-de-prueba/${id}`;
  const tipo = (["cliente", "prueba", "ajena"].includes(v.tipo) ? v.tipo : "cliente") as TipoWeb;
  const rapido = v.modo === "rapido";
  const orden = (v.orden ?? "").trim();
  const confianza = v.confianza === "si";

  // Lo de abajo borra la copia de antes: si lo elegido es esa misma carpeta (o la contiene), se perdería
  if (local === resolve(copia)) return { error: "Esa carpeta ya es la copia de la app. Elige la carpeta original de la web o su repositorio." };
  if (local && resolve(copia).startsWith(local + sep)) return { error: "La app guarda sus copias dentro de esa carpeta. Elige solo la carpeta de la web." };
  // Copia limpia cada vez: así se prueba la versión de hoy
  rmSync(copia, { recursive: true, force: true });
  const pasos: Paso[] = [];
  if (repo) {
    pasos.push({ titulo: "Copiar la web", orden: process.execPath, args: [resolve("src/app/clonar.mjs"), repo, copia], conToken: true });
  } else {
    cpSync(local!, copia, { recursive: true, filter: (f) => !/[\\/](node_modules|\.git)([\\/]|$)/.test(f) });
  }
  const tsx = resolve("node_modules/tsx/dist/cli.mjs");
  if (!confianza) pasos.push({ titulo: "Mirar qué programas ejecuta", orden: process.execPath, args: [tsx, "src/app/mirar-programas.ts", copia, orden] });
  pasos.push({ titulo: "Instalar lo que necesita la web", orden: process.execPath, args: [resolve("src/app/instalar-dependencias.mjs"), copia] });
  pasos.push({ titulo: rapido ? "Preparar el Guardián" : "Cliente Torpe, reglas y Guardián", orden: process.execPath, args: [tsx, "src/preparar.ts", "--copia", copia, "--nombre", nombre, ...(orden ? ["--orden", orden] : []), ...(rapido ? ["--rapido"] : []), ...(confianza ? ["--confianza"] : [])] });

  const tarea = lanzar({
    titulo: `${rapido ? "Preparar" : "Revisar"} ${nombre}`,
    webId: id,
    pasos,
    volver: `/anadir?${new URLSearchParams({ origen, nombre, tipo, modo: rapido ? "rapido" : "completo", orden, confianza: confianza ? "si" : "", volver: "si" })}`,
    // una web nueva sigue sola por lo que toca; si hay más en fila, se queda aquí para verlas pasar
    ...(yaEsta || fila.esperan.length ? {} : { resultado: { url: `/web/${id}/instalar`, texto: "Ponerle el Guardián" } }),
    alAcabar: () => {
      const config = existsSync(`webs/${id}.preparado.json`) && yaEsta?.config !== `webs/${id}.json` ? `webs/${id}.preparado.json` : `webs/${id}.json`;
      guardarWeb({ id, nombre, tipo, repo, copia, config, resultados: `resultados/${id}`, anadida: yaEsta?.anadida ?? new Date().toISOString(), ...(yaEsta ? {} : { nota: local ? `Copiada de ${local}` : undefined }) });
    },
  });
  return { tarea };
}

const consola = (t: Tarea) => html`<div class="consola" ${t.estado === "en-curso" ? html`data-tarea="${t.id}"${t.resultado ? html` data-al-acabar="${t.resultado.url}"` : ""}` : ""}>${t.lineas.map((l) => (l.startsWith("== ") ? html`<div class="titulo-paso">${l}</div>` : html`<div>${l}</div>`))}</div>`;

/** Lo último que ha escrito la tarea que se pueda leer (sin líneas vacías ni títulos de paso). */
export const ultimaLinea = (t: Pick<Tarea, "lineas">) => [...t.lineas].reverse().find((l) => l.trim() && !l.startsWith("== "))?.trim() ?? "";

/** Por qué se ha parado: lo último que dijo el paso que falló y, si lo explica, qué hacer («Qué hacer: …»). */
export function motivoDelFallo(t: Pick<Tarea, "lineas">): { que: string; hacer?: string } {
  const paso = t.lineas.slice(t.lineas.findLastIndex((l) => l.startsWith("== ")) + 1).map((l) => l.trim());
  const dicho = paso.filter((l) => l && !/^✗ «.*» ha fallado|^Se ha parado\.$/.test(l));
  const i = dicho.findLastIndex((l) => l.startsWith("Qué hacer: "));
  if (i > 0) {
    const hacer = dicho[i].slice("Qué hacer: ".length);
    return { que: dicho[i - 1], hacer: mayuscula(hacer) };
  }
  return { que: dicho.at(-1) ?? paso.find((l) => l.startsWith("✗")) ?? "" };
}

const porQue = (m: { que: string; hacer?: string }): Html => (m.hacer ? html`<p>${m.que}</p><p><strong>Qué hacer.</strong> ${m.hacer}</p>` : html`<p>Lo último que dijo: <code>${m.que}</code></p>`);

/** Al terminar, un bloque que se lee de un vistazo: listo y qué abrir, o qué ha fallado. */
function bloqueFinal(t: Tarea): Html {
  if (t.estado === "bien" && !t.aviso)
    return html`<section class="detalle fin-tarea"><header class="detalle-cabeza detalle-bien"><h2>Listo</h2><p class="nota">Ha tardado ${duracion(Math.round(((t.fin ?? 0) - t.inicio) / 1000))}.</p></header><p><a class="boton boton-principal" href="${t.resultado?.url ?? `/web/${t.webId}`}">${t.resultado?.texto ?? "Ver la web"}</a></p></section>`;
  if (t.estado === "mal")
    return html`<section class="detalle fin-tarea"><header class="detalle-cabeza detalle-mal"><h2>No ha terminado</h2><p class="nota">${t.pasos.length > 1 ? `Se paró en «${t.pasos[t.pasoActual]?.titulo ?? ""}». ` : ""}Tus webs publicadas no se han tocado.</p></header>${porQue(motivoDelFallo(t))}${t.volver ? html`<p><a class="boton boton-principal" href="${t.volver}">Volver a intentarlo</a></p>` : ""}</section>`;
  return html``;
}

export function paginaTarea(id: string): string | undefined {
  const t = tarea(id);
  if (!t) return undefined;
  const estadoPaso = (i: number) => (t.estado === "bien" || i < t.pasoActual ? "hecho" : i === t.pasoActual && t.estado === "en-curso" ? "ahora" : t.estado === "mal" && i === t.pasoActual ? "mal" : "pendiente");
  const tono = (i: number) => ({ hecho: "bien", ahora: "acento", mal: "mal", pendiente: "neutro" })[estadoPaso(i)] as "bien";
  const esPrueba = !!t.aviso;
  return pagina({
    titulo: t.titulo,
    seccion: esPrueba ? "probar" : t.resultado && !t.volver?.startsWith("/anadir") ? "herramientas" : "webs",
    cuerpo: html`
      <div class="banda"><div class="migas">${t.webId === "probar-demo" ? html`<a href="/herramientas/demo">Enséñalo</a>` : esPrueba ? html`<a href="/probar">Probar un cambio</a>` : t.resultado && !t.volver?.startsWith("/anadir") ? html`<a href="/herramientas">Herramientas</a>` : html`<a href="/anadir">Añadir web</a>`} / ${t.titulo}</div>
      <div class="encabezado"><div>
        <h1>${t.titulo}</h1>
        <p class="subtitulo" data-estado-tarea>${t.estado === "en-curso" ? `En curso desde ${fecha(t.inicio)}. Puedes cerrar esta página: sigue en segundo plano.` : ""}</p>
      </div>
      ${t.aviso ? html`<div class="acciones">${frenado(t) && t.webId !== "probar-demo" ? html`<form method="post" action="/aprender"><input type="hidden" name="tarea" value="${t.id}"><button class="boton" type="submit" title="El Cliente Torpe probará este valor en todos los campos del mismo tipo de todas las webs">Aprender este caso</button></form>` : ""}<a class="boton" href="${t.webId === "probar-demo" ? "/herramientas/demo" : `/probar?web=${t.webId.replace(/^probar-/, "")}`}">Probar otro cambio</a>${t.webId === "probar-demo" && !leerWebs().length ? html`<a class="boton boton-principal" href="/#tus-webs">Ponlo en tus webs</a>` : ""}</div>` : ""}
      </div></div>
      ${bloqueFinal(t)}
      ${t.webId === "probar-demo" && t.estado !== "en-curso" && resultadoDe(t)
        ? html`<div class="fin-demo"><div>${resultadoPrueba(resultadoDe(t)!)}</div>${movilesDemo(resultadoDe(t)!.veredicto === "frenado")}</div>`
        : t.estado !== "en-curso" && leerAviso(t.aviso) ? (resultadoDe(t) ? resultadoPrueba(resultadoDe(t)!) : html`<div class="correo" style="margin-bottom:24px"><div class="correo-cuerpo">${markdown(leerAviso(t.aviso)!)}</div></div><p class="nota">Esto es lo que recibiría el cliente. Debajo, el registro completo.</p>`) : ""}
      ${esPrueba && t.estado === "en-curso" ? html`<p class="revisando">${punto("acento")}El Guardián está revisando el cambio en una copia de la web. Suele tardar menos de un minuto.</p>` : ""}
      <ol class="pasos" ${t.pasos.length === 1 ? html`hidden` : ""}>${t.pasos.map((p, i) => html`<li data-titulo="${p.titulo}" data-estado="${estadoPaso(i)}">${punto(tono(i))}${p.titulo}</li>`)}</ol>
      ${t.estado === "en-curso" ? html`<p class="ultima-linea nota" data-ultima aria-live="off">${ultimaLinea(t)}</p>` : ""}
      <details class="plegado"><summary>${t.estado === "en-curso" ? "Ver todo lo que va haciendo" : "Registro completo"}</summary>${consola(t)}</details>`,
  });
}
