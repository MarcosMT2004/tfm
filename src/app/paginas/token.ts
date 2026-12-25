// Pantalla «Token de GitHub»: pegar el token en la propia app, sin tocar la terminal ni el chat.
// Se guarda solo en este ordenador (datos/token-github.txt, fuera de git).
import { ARCHIVO_TOKEN, modoSinInternet, token } from "../github.js";
import { ponerDatos, queTrae } from "../llevar-datos.js";
import { html, pagina, punto, type Html } from "../vista.js";

const ENLACE =
  "https://github.com/settings/personal-access-tokens/new?name=App%20del%20Guardi%C3%A1n&description=App%20del%20Guardi%C3%A1n%3A%20lee%20y%20propone%20cambios%20con%20pull%20requests&actions=write&contents=write&pull_requests=write&workflows=write&metadata=read&expires_in=365";

/** Traer los datos de otro ordenador: primero se enseña qué viene; con «si», se pone. */
export function traerDatos(v: Record<string, string>): string {
  try {
    const zip = Buffer.from(v.archivo ?? "", "base64");
    if (v.seguro === "si") return paginaToken({ bien: `Datos traídos. Lo que había aquí se ha guardado en ${ponerDatos(zip)}.` });
    return paginaToken(undefined, html`<div class="envoltura-tabla"><table class="tabla-datos"><thead><tr><th scope="col">Qué</th><th scope="col">Ahora aquí</th><th scope="col">En el archivo</th></tr></thead><tbody>${queTrae(zip).map((x) => html`<tr><th scope="row">${x.nombre}</th><td>${x.aqui}</td><td><strong>${x.viene}</strong></td></tr>`)}</tbody></table></div>
      <form method="post" action="/datos/traer"><input type="hidden" name="archivo" value="${v.archivo}"><input type="hidden" name="seguro" value="si"><p class="nota">Se cambia lo de aquí por lo del archivo. Antes se guarda una copia de lo que hay.</p><p class="acciones-herramienta"><button class="boton boton-principal" type="submit">Poner los del archivo</button><a class="boton" href="/token#otro-ordenador">Dejarlo como está</a></p></form>`);
  } catch (e: any) {
    return paginaToken({ error: e.message });
  }
}

export function paginaToken(mensaje?: { bien?: string; error?: string }, trae?: Html): string {
  const t = token();
  const deDonde = t ? (process.env.GITHUB_TOKEN || process.env.GH_TOKEN ? "de la variable GITHUB_TOKEN" : "guardado en este ordenador") : "";
  return pagina({
    titulo: "Conexión con GitHub",
    cuerpo: html`
      <div class="banda"><div class="encabezado"><div>
        <h1>Conexión con GitHub</h1>
        <p class="subtitulo">Sirve para ver los cambios de tus clientes y proponer arreglos. La app nunca cambia una web por su cuenta: prepara el cambio y lo aceptas tú.</p>
      </div></div></div>
      ${mensaje?.bien ? html`<p class="aviso-caja">${mensaje.bien} <a href="/">Ir a Mis webs</a></p>` : ""}
      ${mensaje?.error ? html`<p class="error">${mensaje.error}</p>` : ""}
      <div class="rejilla-2">
        <div>
          <h2 style="margin-top:0">1. Crea una clave en GitHub</h2>
          <ol class="lista-pasos">
            <li>Abre <a href="${ENLACE}" target="_blank" rel="noopener">esta página de GitHub</a> (ya viene rellena).</li>
            <li>En «Repository access» elige <strong>Only select repositories</strong> y marca las webs de tus clientes. Con <strong>All repositories</strong> no tendrás que volver cuando hagas otra, pero la clave llega a todo.</li>
            <li>Comprueba que en «Permissions» salen <strong>Actions</strong>, <strong>Contents</strong>, <strong>Pull requests</strong> y <strong>Workflows</strong> como <strong>Read and write</strong>. Con solo lectura, la app enseña todo pero no puede proponer instalaciones, actualizaciones ni reglas.</li>
            <li>Pulsa <strong>Generate token</strong> y copia el texto que empieza por <code>github_pat_</code>.</li>
          </ol>
        </div>
        <div>
          <h2 style="margin-top:0">2. Pégala aquí</h2>
          <form class="formulario" method="post" action="/token">
            <div class="campo">
              <label for="token">La clave</label>
              <input type="password" id="token" name="token" required autocomplete="off" spellcheck="false" placeholder="github_pat_…">
              <div class="ayuda">Se guarda solo en este ordenador, en <code>${ARCHIVO_TOKEN}</code>${process.platform === "win32" ? ", cifrada con tu usuario de Windows" : ""}, y no se sube a GitHub.</div>
            </div>
            <div class="acciones"><button class="boton boton-principal" type="submit">Guardar y comprobar</button></div>
          </form>
          <p class="nota" style="margin-top:16px">${t ? html`Ahora mismo la app usa la clave ${deDonde.replace("guardado","guardada")}.` : "Todavía no hay ninguna."}</p>
        </div>
      </div>
      <h2 id="otro-ordenador">Llevar tus datos a otro ordenador</h2>
      <p class="nota">Clientes, precios, firma, maquetas y lo demás que apuntas en las herramientas solo está en este ordenador. Descárgalo aquí y suéltalo en esta misma pantalla del otro. La clave de GitHub no va dentro: cada ordenador lleva la suya.</p>
      ${trae ?? html`<form class="llevar-datos" method="post" action="/datos/traer" data-hoja data-maximo="60"><input type="hidden" name="archivo"><a class="boton boton-principal" href="/datos/mis-datos.zip" download>Descargar mis datos</a><label class="soltar"><input type="file" accept=".zip"><span><strong>Suelta aquí el .zip</strong> del otro ordenador</span></label></form>`}
      <h2 id="sin-internet">Modo sin internet</h2>
      <p class="nota">Para enseñar la app sin depender de la wifi ni de GitHub (por ejemplo, en una reunión): se ve lo último que se guardó en este ordenador. Ábrela antes con internet y recorre las pantallas que vayas a enseñar.</p>
      <form method="post" action="/sin-internet">
        ${modoSinInternet()
          ? html`<p>${punto("aviso")}<strong>Activado.</strong> La app no llama a GitHub.</p><input type="hidden" name="activar" value="no"><button class="boton" type="submit">Volver a conectar</button>`
          : html`<input type="hidden" name="activar" value="si"><button class="boton" type="submit">Activar el modo sin internet</button>`}
      </form>`,
  });
}
