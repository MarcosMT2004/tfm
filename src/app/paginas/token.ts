// Pantalla «Token de GitHub»: pegar el token en la propia app, sin tocar la terminal ni el chat.
// Se guarda solo en este ordenador (datos/token-github.txt, fuera de git).
import { ARCHIVO_TOKEN, token } from "../github.js";
import { html, pagina } from "../vista.js";

const ENLACE =
  "https://github.com/settings/personal-access-tokens/new?name=App%20del%20Guardi%C3%A1n&description=Solo%20lectura%20para%20la%20app%20del%20TFM&actions=read&contents=read&metadata=read&expires_in=365";

export function paginaToken(mensaje?: { bien?: string; error?: string }): string {
  const t = token();
  const deDonde = t ? (process.env.GITHUB_TOKEN || process.env.GH_TOKEN ? "de la variable GITHUB_TOKEN" : "guardado en este ordenador") : "";
  return pagina({
    titulo: "Token de GitHub",
    cuerpo: html`
      <div class="banda"><div class="encabezado"><div>
        <h1>Token de GitHub</h1>
        <p class="subtitulo">Con él, la app puede leer el historial del Guardián y el estado de tus repositorios. Solo lee: no puede cambiar nada.</p>
      </div></div></div>
      ${mensaje?.bien ? html`<p class="aviso-caja">${mensaje.bien} <a href="/">Ir a Mis webs</a></p>` : ""}
      ${mensaje?.error ? html`<p class="error">${mensaje.error}</p>` : ""}
      <div class="rejilla-2" style="gap:40px;align-items:start">
        <div>
          <h2 style="margin-top:0">1. Crea el token en GitHub</h2>
          <ol class="lista-pasos">
            <li>Abre <a href="${ENLACE}" target="_blank" rel="noopener">esta página de GitHub</a> (ya viene rellena).</li>
            <li>En «Repository access» elige <strong>All repositories</strong>.</li>
            <li>Comprueba que en «Permissions» salen <strong>Actions</strong> y <strong>Contents</strong> como <strong>Read-only</strong>.</li>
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
      </div>`,
  });
}
