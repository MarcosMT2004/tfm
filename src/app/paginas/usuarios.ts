// «Prueba con usuarios» (ronda 11, función 1): la pantalla de quien observa. Lleva el guion, el cronómetro, el
// cuestionario y las cuentas. Mientras una tarea está en marcha, los botones de la app que cambian algo no hacen
// nada (servidor.ts pregunta a `pruebaEnMarcha`): así la persona puede pulsar lo que quiera sin riesgo.
// Se guarda en datos/prueba-usuarios.json (no se sube): códigos P1, P2…, nunca nombres.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { notaSUS } from "../../sus.js";
import { ABIERTAS, alEmpezar, COMO, enMarkdown, FRASES, lecturaSUS, nueva, PERFILES, resumir, siguiente, TAREAS, tareasDe, type Como, type Perfil, type Persona } from "../../usuarios/prueba.js";
import { ICONOS_MENU } from "../iconos.js";
import { bloque, crudo, cuantos, html, num, pagina, type Html } from "../vista.js";

const ARCHIVO = () => process.env.PRUEBA_USUARIOS ?? join("datos", "prueba-usuarios.json");
const leer = (): Persona[] => (existsSync(ARCHIVO()) ? JSON.parse(readFileSync(ARCHIVO(), "utf-8")) : []);
const guardar = (ps: Persona[]) => writeFileSync(ARCHIVO(), JSON.stringify(ps, null, 2) + "\n");
const RUTA = "/cifras/usuarios";
const MEDIA_HORA = 30 * 60 * 1000;

/** ¿Hay alguien a medias? Cuenta también el rato entre tarea y tarea. A la media hora sin apuntar nada se da por
 * olvidada, para no dejar la app bloqueada. */
export function pruebaEnMarcha(ahora = Date.now()): string | undefined {
  return leer().find((p) => !p.terminada && ahora - Date.parse(p.ultima ?? p.enMarcha?.desde ?? "") < MEDIA_HORA)?.codigo;
}
/** Lo que sí puede hacer la persona durante la prueba: probar un cambio en la copia y refrescar. */
export const valeEnPrueba = (ruta: string) => ruta.startsWith(RUTA) || /^\/(probar|actualizar)(\/|$)/.test(ruta);

/** No dice si ha acertado: antes ponía «el botón era este» también a quien pulsaba el que no era. */
export const paginaBloqueada = (volver = "/") =>
  pagina({
    titulo: "No se ha enviado",
    cuerpo: html`<div class="banda"><div class="encabezado"><div><h1>Botón pulsado</h1><p class="subtitulo">Es una prueba. No se ha enviado ni cambiado nada. Si crees que has terminado, dilo.</p></div></div></div>
      <p><a class="boton boton-principal" href="${volver}">Volver donde estabas</a></p>`,
  });

const DICHO: Record<Como, string> = { sola: "sin ayuda", ayuda: "con ayuda", no: "no le salió", saltada: "saltada" };
/** Llena, sola; media, con ayuda; vacía, no le salió. */
const bola = (como?: Como) => html`<span class="gente"><i${crudo(como && como !== "saltada" ? ` class="${{ sola: "si", ayuda: "medio", no: "no" }[como]}"` : ' class="nada"')}></i><span class="solo-lector">${como ? DICHO[como] : "sin hacer"}</span></span>`;

function marco(titulo: string, subtitulo: string, cuerpo: Html, migas: Html | string = ""): string {
  return pagina({ titulo, seccion: "cifras", cuerpo: html`<div class="banda"><div class="migas"><a href="/cifras">Resultados</a> / ${migas ? html`<a href="${RUTA}">Prueba con usuarios</a> / ${migas}` : titulo}</div><div class="encabezado"><div><h1>${titulo}</h1><p class="subtitulo">${subtitulo}</p></div></div></div>${cuerpo}` });
}

// ───────────────────────── Portada: empezar y resultados ─────────────────────────

export function paginaUsuarios(): string {
  const ps = leer();
  const r = resumir(ps);
  const sinAcabar = ps.filter((p) => !p.terminada);
  const conTareas = r.tareas.filter((t) => t.intentos);
  const empezar = html`<form class="formulario empezar-prueba" method="post" action="${RUTA}">
      <div><h2>${ps.length ? "Otra persona" : "Empezar"}</h2><p>Unos 35 minutos. Un cliente, unos 15.</p></div>
      <div class="acciones-herramienta"><button class="boton boton-principal" name="perfil" value="webs">Hace webs</button><button class="boton boton-principal" name="perfil" value="cliente">Es cliente</button>${ps.some((p) => p.perfil === "ensayo") ? "" : html`<button class="boton" name="perfil" value="ensayo">Ensayo conmigo</button>`}</div>
    </form>`;
  return marco(
    "Prueba con usuarios",
    "Tareas, cronómetro, cuestionario y cuentas. Mientras alguien prueba, sus clics no envían nada.",
    html`${
      r.sus
        ? html`<section class="resumen-estado resumen-marca resultado nota-sus">
          <p class="resultado-cifra"><b>${num(r.sus.media)}</b> sobre 100: ${lecturaSUS(r.sus.media).toLowerCase()}</p>
          <div class="escala-sus" role="img" aria-label="Nota ${num(r.sus.media)}; la media de otros programas es 68">
            <i class="entre" style="left:${r.sus.entre?.desde ?? r.sus.media}%;right:${100 - (r.sus.entre?.hasta ?? r.sus.media)}%"></i>
            ${r.sus.notas.map((n) => html`<i class="punto" style="left:${n.nota}%" title="${n.codigo}: ${num(n.nota)}"></i>`)}
            <span style="left:68%">68, la media</span>
          </div>
          <p class="resultado-nota">${cuantos(r.sus.notas.length, "persona", "personas")}, de ${num(r.sus.menor)} a ${num(r.sus.mayor)}.${r.sus.entre ? ` Con tan poca gente, la nota real puede ir de ${num(Math.round(r.sus.entre.desde))} a ${num(Math.round(r.sus.entre.hasta))}.` : ""}</p>
        </section>`
        : ""
    }
    ${sinAcabar.length ? html`<p class="acciones-herramienta">${sinAcabar.map((p) => html`<a class="boton" href="${RUTA}/${p.codigo}">Seguir con ${p.codigo}</a> `)}</p>` : ""}
    ${empezar}
    ${
      conTareas.length
        ? html`<section class="bloque"><h2>Quién lo hizo sin ayuda</h2><ul class="tareas-usuarios">${conTareas.map((t) => html`<li><p>${t.texto}</p><div><span class="gente" aria-hidden="true">${Array.from({ length: t.intentos }, (_, i) => html`<i${crudo(i < t.solas ? ' class="si"' : "")}></i>`)}</span><b>${t.solas} de ${t.intentos}</b><small>${t.mediana === undefined ? "" : `${t.mediana} s`}</small></div></li>`)}</ul></section>`
        : ""
    }
    ${r.problemas.length ? html`<section class="bloque"><h2>Lo que les costó</h2><ul class="lista-simple">${r.problemas.map((x) => html`<li>${x.nota} <span class="nota">(${x.codigo}, ${x.tarea})</span></li>`)}</ul></section>` : ""}
    ${ps.length ? html`<section class="bloque"><h2>Personas</h2><ul class="personas">${ps.map((p) => html`<li><a href="${RUTA}/${p.codigo}"><b>${p.codigo}</b></a><span>${PERFILES[p.perfil]}</span><span class="casillas-persona">${tareasDe(p.perfil).map((t) => html`<span>${t.id} ${bola(p.tareas[t.id]?.como)}</span>`)}</span><strong>${p.sus ? num(notaSUS(p.sus)) : ""}</strong></li>`)}</ul><p class="nota">Bola llena, lo hizo sola; media, con ayuda; vacía, no le salió.</p>
      <p class="acciones-herramienta"><a class="boton" href="${RUTA}/resultados.md" download>Descargar las tablas para el Obsidian</a></p></section>` : ""}`,
  );
}

export function empezarPersona(v: Record<string, string>): string | undefined {
  if (!(v.perfil in PERFILES)) return undefined;
  const ps = leer();
  const p = nueva(ps, v.perfil as Perfil);
  if (!ps.some((x) => x.codigo === p.codigo)) guardar([...ps, { ...p, ultima: new Date().toISOString() }]);
  return `${RUTA}/${p.codigo}`;
}

export const tablasUsuarios = () => ({ datos: Buffer.from(enMarkdown(leer())), nombre: "prueba-con-usuarios.md" });

// ───────────────────────── Una persona ─────────────────────────

const borrar = (p: Persona) =>
  html`<details><summary>Borrar a ${p.codigo}</summary><form method="post" action="${RUTA}/${p.codigo}/borrar"><p>No se puede deshacer.</p><button class="boton" type="submit">Sí, borrar sus respuestas</button></form></details>`;

export function paginaPersona(codigo: string): string | undefined {
  const p = leer().find((x) => x.codigo === codigo);
  if (!p) return undefined;
  const paso = siguiente(p);
  const accion = `${RUTA}/${p.codigo}`;
  const tareas = tareasDe(p.perfil);
  const n = tareas.findIndex((t) => t.id === paso);
  if (n >= 0) {
    const t = tareas[n];
    const andando = p.enMarcha?.tarea === t.id ? p.enMarcha.desde : undefined;
    return marco(
      `Tarea ${n + 1} de ${tareas.length}`,
      andando ? "No ayudes. Si se calla: «¿Qué estás pensando?»" : "Léesela en voz alta y dale a empezar: se abre la app en otra pestaña.",
      html`${n === 0 && !andando ? html`<section class="bloque"><h2>Antes de la primera, dile</h2><ul class="lista-simple">${alEmpezar(p.perfil).map((f) => html`<li>${f}</li>`)}</ul></section>` : ""}<section class="tarea-usuario"><p class="tarea-texto">${(p.perfil === "cliente" && t.cliente) || t.texto}</p>
        ${
          andando
            ? html`<p class="cronometro" data-desde="${andando}" role="timer">0:00</p><p><a class="boton" href="/" target="persona">Abrir la app otra vez</a></p>`
            : html`<form method="post" action="${accion}" class="acciones-herramienta" data-abre-app><input type="hidden" name="empezar" value="${t.id}"><button class="boton boton-principal" type="submit">Empezar</button></form>`
        }</section>
        <form class="formulario" method="post" action="${accion}"><input type="hidden" name="tarea" value="${t.id}">
          ${andando ? html`<details><summary>Solo para ti: cuándo está hecha y la pista de los 3 minutos</summary><p><strong>Hecha si</strong> ${t.hecha}.</p><p><strong>Pista:</strong> «${t.pista}».</p></details>
          <div class="campo"><label for="nota">Dónde dudó o qué dijo</label><textarea id="nota" name="nota" rows="3" maxlength="500"></textarea></div>` : ""}
          <div class="acciones-herramienta">${andando ? html`<button class="boton boton-principal" name="como" value="sola">La hizo sola</button><button class="boton" name="como" value="ayuda">Con ayuda</button><button class="boton" name="como" value="no">No le salió</button>` : ""}<button class="boton" name="como" value="saltada">Saltarla</button></div>
        </form>
        ${andando ? "" : borrar(p)}`,
      p.codigo,
    );
  }
  if (paso === "sus")
    return marco(
      "Cuestionario",
      "Pásale el ordenador y no mires. Sin pensarlo mucho; si duda, el 3.",
      html`<form class="cuestionario" method="post" action="${accion}">
        ${FRASES.map((f, i) => html`<fieldset><legend>${f}</legend><div class="escala"><small>Nada de acuerdo</small>${[1, 2, 3, 4, 5].map((x) => html`<label><input type="radio" name="s${i}" value="${x}" required><span>${x}</span></label>`)}<small>Muy de acuerdo</small></div></fieldset>`)}
        <p><button class="boton boton-principal" type="submit" name="sus" value="si">Terminar el cuestionario</button></p></form>`,
      p.codigo,
    );
  if (paso === "abiertas")
    return marco(
      "Tres preguntas",
      "En voz alta. Apunta lo que diga, sin nombres.",
      html`<form class="formulario" method="post" action="${accion}">${ABIERTAS.map((q, i) => html`<div class="campo"><label for="a${i}">${q}</label><textarea id="a${i}" name="a${i}" rows="3" maxlength="800"></textarea></div>`)}<div><button class="boton boton-principal" type="submit" name="abiertas" value="si">Terminar</button></div></form>`,
      p.codigo,
    );
  return marco(
    p.codigo,
    p.perfil === "ensayo" ? "Ensayo: no cuenta en los resultados." : `Persona que ${p.perfil === "cliente" ? "tiene una web" : "hace webs"}.`,
    html`${bloque("bien", ICONOS_MENU.cifras, `${num(notaSUS(p.sus!))} sobre 100`, lecturaSUS(notaSUS(p.sus!)))}
      <section class="bloque"><h2>Tareas</h2><ul class="lista-simple">${tareas.map((t) => html`<li>${bola(p.tareas[t.id].como)} ${t.texto} <span class="nota">${p.tareas[t.id].segundos === undefined ? "" : `${p.tareas[t.id].segundos} s`}${p.tareas[t.id].nota ? ` · ${p.tareas[t.id].nota}` : ""}</span></li>`)}</ul></section>
      ${p.abiertas.some(Boolean) ? html`<section class="bloque"><h2>Lo que dijo</h2>${ABIERTAS.map((q, i) => (p.abiertas[i] ? html`<h3>${q}</h3><p>${p.abiertas[i]}</p>` : ""))}</section>` : ""}
      <p class="acciones-herramienta"><a class="boton boton-principal" href="${RUTA}">Ver los resultados</a></p>
      ${borrar(p)}`,
    p.codigo,
  );
}

export function apuntarPersona(codigo: string, v: Record<string, string>): string | undefined {
  const ps = leer();
  const p = ps.find((x) => x.codigo === codigo);
  if (!p) return undefined;
  const paso = siguiente(p); // solo vale lo que toca ahora: así volver atrás en el navegador no pisa nada
  if (v.empezar && v.empezar === paso) p.enMarcha = { tarea: paso, desde: new Date().toISOString() };
  else if (v.tarea === paso && TAREAS.some((t) => t.id === paso) && v.como in COMO) {
    const segundos = p.enMarcha && v.como !== "saltada" ? Math.round((Date.now() - Date.parse(p.enMarcha.desde)) / 1000) : undefined;
    p.tareas[paso] = { segundos, como: v.como as Como, nota: v.nota?.trim() || undefined };
    delete p.enMarcha;
  } else if (v.sus && paso === "sus") {
    const r = FRASES.map((_, i) => Number(v[`s${i}`]));
    if (r.every((x) => x >= 1 && x <= 5)) p.sus = r;
  } else if (v.abiertas && paso === "abiertas") {
    p.abiertas = ABIERTAS.map((_, i) => (v[`a${i}`] ?? "").trim());
    p.terminada = true;
  }
  p.ultima = new Date().toISOString();
  guardar(ps);
  return `${RUTA}/${codigo}`;
}

export function borrarPersona(codigo: string): string {
  guardar(leer().filter((p) => p.codigo !== codigo));
  return RUTA;
}
