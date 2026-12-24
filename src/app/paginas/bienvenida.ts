// Lo que ve quien abre la app por primera vez, sin ninguna web (24-12): qué hace el Guardián, enseñado con una web
// rota y otra buena, un botón para probarlo ya (sin cuenta ni internet) y los dos pasos para ponerlo en las suyas.
import { html, punto, type Html } from "../vista.js";
import { movilDeEjemplo } from "./demo.js";

export function bienvenida(conectado: boolean): Html {
  return html`<section class="bienvenida">
      <div>
        <h1>Tu cliente cambia su web. Si la rompe, no se publica.</h1>
        <p>El Guardián revisa cada cambio antes de que salga. Si ve algo roto, la web sigue como estaba y al cliente se le dice qué arreglar.</p>
        <p class="acciones"><a class="boton boton-principal boton-grande" href="/herramientas/demo?prueba=foto">Pruébalo con este bar</a><a class="boton boton-grande" href="/como-funciona">Cómo funciona</a></p>
        <p class="nota">Un minuto, sin cuenta ni conexión.</p>
      </div>
      <div class="dos-moviles con-freno" aria-label="Ejemplo: el dueño de un bar pone una foto que ya no existe">${movilDeEjemplo("Lo que guardó el dueño", true)}${movilDeEjemplo("Lo que ven sus clientes", false)}</div>
    </section>
    <h2 id="tus-webs">Ponlo en tus webs</h2>
    <ol class="primeros-pasos">
      <li${conectado ? html` data-hecho` : ""}>${punto(conectado ? "bien" : "neutro")}<div><strong>Conecta GitHub</strong><span>${conectado ? "Hecho." : "Dos minutos. Así ve los cambios de tus clientes; nada cambia sin que lo aceptes."}</span></div>${conectado ? "" : html`<a class="boton" href="/token">Conectar</a>`}</li>
      <li>${punto("neutro")}<div><strong>Añade una web</strong><span>La prueba en una copia y te dice qué podría romper el cliente.</span></div><a class="boton" href="/anadir">Añadir web</a></li>
    </ol>
    <p class="nota tras-lista">Sirve para webs guardadas en GitHub que el cliente edita con Pages CMS, un panel gratuito. ¿La tuya está en GitHub, pero sin panel? <a href="/herramientas/panel">Pónselo aquí</a>. El Guardián no sabe si una fecha o un precio son los correctos: eso hay que seguir leyéndolo.</p>`;
}
