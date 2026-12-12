// Pantalla «Token de GitHub»: pegar el token en la propia app, sin tocar la terminal ni el chat.
// Se guarda solo en este ordenador (datos/token-github.txt, fuera de git).
import { ARCHIVO_TOKEN, modoSinInternet, token } from "../github.js";
import { html, pagina, punto } from "../vista.js";

const ENLACE =
  "https://github.com/settings/personal-access-tokens/new?name=App%20del%20Guardi%C3%A1n&description=App%20del%20TFM%3A%20lee%20y%20propone%20cambios%20con%20pull%20requests&actions=write&contents=write&pull_requests=write&workflows=write&metadata=read&expires_in=365";

export function paginaToken(mensaje?: { bien?: string; error?: string }): string {
  const t = token();
  const deDonde = t ? (process.env.GITHUB_TOKEN || process.env.GH_TOKEN ? "de la variable GITHUB_TOKEN" : "guardado en este ordenador") : "";
  return pagina({
    titulo: "Token de GitHub",
    cuerpo: html`
      <div class="banda"><div class="encabezado"><div>
        <h1>Conexión con GitHub</h1>
        <p class="subtitulo">Sirve para ver los cambios de tus clientes y proponer arreglos. La app nunca cambia una web directamente: abre una pull request que aceptas tú.</p>
      </div></div></div>
      ${mensaje?.bien ? html`<p class="aviso-caja">${mensaje.bien} <a href="/">Ir a Mis webs</a></p>` : ""}
      ${mensaje?.error ? html`<p class="error">${mensaje.error}</p>` : ""}
      <div class="rejilla-2">
        <div>
          <h2 style="margin-top:0">1. Crea el token en GitHub</h2>
          <ol class="lista-pasos">
            <li>Abre <a href="${ENLACE}" target="_blank" rel="noopener">esta página de GitHub</a> (ya viene rellena).</li>
            <li>En «Repository access» elige <strong>All repositories</strong>.</li>
            <li>Comprueba que en «Permissions» salen <strong>Actions</strong>, <strong>Contents</strong>, <strong>Pull requests</strong> y <strong>Workflows</strong> como <strong>Read and write</strong>. Con solo lectura, la app enseña todo pero no puede proponer instalaciones, actualizaciones ni reglas.</li>
            <li>Pulsa <strong>Generate token</strong> y copia el texto que empieza por <code>github_pat_</code>.</li>
          </ol>
        </div>
        <div>
          <h2 style="margin-top:0">2. Pégalo aquí</h2>
          <form class="formulario" method="post" action="/token">
            <div class="campo">
              <label for="token">Token</label>
              <input type="password" id="token" name="token" required autocomplete="off" spellcheck="false" placeholder="github_pat_…">
              <div class="ayuda">Se guarda solo en este ordenador, en <code>${ARCHIVO_TOKEN}</code>, y no se sube a GitHub.</div>
            </div>
            <div class="acciones"><button class="boton boton-principal" type="submit">Guardar y comprobar</button></div>
          </form>
          <p class="nota" style="margin-top:16px">${t ? html`Ahora mismo la app usa un token ${deDonde}.` : "Ahora mismo la app no tiene token."}</p>
        </div>
      </div>
      <h2 id="sin-internet">Modo sin internet</h2>
      <p class="nota">Para enseñar la app sin depender de la wifi ni de GitHub (por ejemplo, en la defensa del TFM): se ve lo último que se guardó en este ordenador. Ábrela antes con internet y recorre las pantallas que vayas a enseñar.</p>
      <form method="post" action="/sin-internet">
        ${modoSinInternet()
          ? html`<p>${punto("aviso")}<strong>Activado.</strong> La app no llama a GitHub.</p><input type="hidden" name="activar" value="no"><button class="boton" type="submit">Volver a conectar</button>`
          : html`<input type="hidden" name="activar" value="si"><button class="boton" type="submit">Activar el modo sin internet</button>`}
      </form>`,
  });
}
