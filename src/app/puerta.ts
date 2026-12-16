// Las dos piezas que dibujan los cambios del cliente (ver DESIGN.md):
// - la puerta: lo que quiso poner a un lado, lo que se ve en la web al otro y, en medio, el Guardián;
// - la tira: un trazo por cambio, para ver de un vistazo cómo le va a cada web.
import type { Paso } from "./github.js";
import { html, Html } from "./vista.js";

const MAX_CAMPOS = 6;
const MAX_TIRA = 20; // siempre 20 huecos, como el historial de un monitor de webs

/** Lo frenado se queda a la izquierda de la puerta; lo publicado la cruza. */
export function puerta(p: Paso): Html {
  // ronda 6, mejora 5: un cambio delicado que espera a Marcos se dibuja como frenado, pero en ámbar
  const espera = p.estado === "esperando";
  const frenado = p.estado === "frenado" || espera;
  const cambios = p.resultado?.cambios ?? [];
  if (!cambios.length || (!frenado && !p.estado.startsWith("publicado"))) return html``;
  const lado = (titulo: string, clase: string, valor: (c: (typeof cambios)[number]) => string) => html`
    <div class="puerta-lado ${clase}">
      <h3>${titulo}</h3>
      <dl>${cambios.slice(0, MAX_CAMPOS).map((c) => html`<div><dt>${c.campo}</dt><dd>${valor(c)}</dd></div>`)}</dl>
    </div>`;
  return html`
    <div class="puerta ${frenado ? "puerta-frenado" : "puerta-pasa"}${espera ? " puerta-espera" : ""}">
      ${lado(espera ? "El cliente quiere poner" : frenado ? "El cliente quería poner" : "El cliente tenía", "puerta-fuera", (c) => (frenado ? c.despues : c.antes))}
      <div class="puerta-marco" aria-hidden="true"><span class="puerta-bola"></span></div>
      ${lado(espera ? "En la web sigue, hasta tu visto bueno" : frenado ? "En la web sigue" : "En la web ahora", "puerta-dentro", (c) => (frenado ? c.antes : c.despues))}
      ${cambios.length > MAX_CAMPOS ? html`<p class="nota puerta-mas">y ${cambios.length - MAX_CAMPOS} cambios más</p>` : ""}
    </div>`;
}

/** Los últimos cambios de una web, del más viejo al más nuevo. Llegan del más nuevo al más viejo. */
export function tira(cambios: Paso[]): Html {
  const huecos = (k: number) => html`${Array.from({ length: k }, () => html`<i class="tira-hueco"></i>`)}`;
  if (!cambios.length) return html`<span class="tira" role="img" aria-label="Sin cambios todavía" title="Sin cambios todavía">${huecos(MAX_TIRA)}</span>`;
  const n = cambios.length;
  const f = cambios.filter((p) => p.estado === "frenado").length;
  const texto = `${n} ${n === 1 ? "cambio revisado" : "cambios revisados"}, ${f} ${f === 1 ? "frenado" : "frenados"}`;
  const tono = (p: Paso) => (p.estado === "frenado" ? "mal" : p.estado === "publicado" ? "bien" : "aviso"); // «esperando», en ámbar
  return html`<span class="tira" role="img" aria-label="${texto}" title="${texto}">${huecos(Math.max(0, MAX_TIRA - n))}${cambios.slice(0, MAX_TIRA).reverse().map((p) => html`<i class="tira-${tono(p)}"></i>`)}</span>`;
}
