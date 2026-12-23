// Las dos piezas que dibujan los cambios del cliente (ver DESIGN.md):
// - la puerta: lo que quiso poner a un lado, lo que se ve en la web al otro y, en medio, el Guardián;
// - la tira: un trazo por cambio, para ver de un vistazo cómo le va a cada web.
import type { Paso } from "./github.js";
import { sinCarpetas } from "../guardian/correo.js";
import { html, Html, mayuscula, punto, ruta } from "./vista.js";

const MAX_CAMPOS = 6;
const MAX_TIRA = 20; // siempre 20 huecos, como el historial de un monitor de webs

/**
 * El valor con lo que cambia señalado, por palabras: se quita lo que es igual al principio y al final, y lo que
 * queda en medio es el cambio. Si no se parecen en nada, no se señala nada (sería señalarlo todo).
 */
export function marcarCambio(valor: string, otro: string): Html {
  const a = valor.split(/(\s+)/), b = otro.split(/(\s+)/); // con los espacios, para no perderlos
  const tope = Math.min(a.length, b.length);
  let i = 0;
  while (i < tope && a[i] === b[i]) i++;
  let j = 0;
  while (j < tope - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const medio = a.slice(i, a.length - j).join("");
  if (!i && !j || !medio.trim()) return html`${valor}`;
  const [, abre, dentro, cierra] = /^(«?)([^]*?)(»?)$/.exec(medio)!; // las comillas no son parte del cambio
  return html`${a.slice(0, i).join("")}${abre}<mark>${dentro}</mark>${cierra}${a.slice(a.length - j).join("")}`;
}

/**
 * Lo frenado se queda a la izquierda de la puerta; lo publicado la cruza.
 * `simulado`: en «Probar un cambio» no se ha publicado nada, así que no puede decir «En la web ahora».
 */
export function puerta(p: Paso, simulado = false): Html {
  // ronda 6, mejora 5: un cambio delicado que espera a Marcos se dibuja como frenado, pero en lima
  const espera = p.estado === "esperando";
  const frenado = p.estado === "frenado" || espera;
  const cambios = (p.resultado?.cambios ?? []).map(sinCarpetas);
  if (!cambios.length || (!frenado && !p.estado.startsWith("publicado"))) return html``;
  const lado = (titulo: string, clase: string, valor: (c: (typeof cambios)[number]) => string | Html) => html`
    <div class="puerta-lado ${clase}">
      <h3>${titulo}</h3>
      <dl>${cambios.slice(0, MAX_CAMPOS).map((c) => html`<div><dt>${ruta(c.campo)}</dt><dd>${valor(c)}</dd></div>`)}</dl>
    </div>`;
  return html`
    <div class="puerta ${frenado ? "puerta-frenado" : "puerta-pasa"}${espera ? " puerta-espera" : ""}">
      ${lado(espera ? "El cliente quiere poner" : frenado ? "El cliente quería poner" : simulado ? "Hay ahora" : "El cliente tenía", "puerta-fuera", (c) => (frenado ? marcarCambio(c.despues, c.antes) : c.antes))}
      <div class="puerta-marco" aria-hidden="true"><span class="puerta-bola"></span></div>
      ${lado(espera ? "En la web sigue, hasta tu visto bueno" : frenado ? (simulado ? "La web seguiría con" : "En la web sigue") : simulado ? "Quedaría" : "En la web ahora", "puerta-dentro", (c) => (frenado ? c.antes : marcarCambio(c.despues, c.antes)))}
      ${cambios.length > MAX_CAMPOS ? html`<p class="nota puerta-mas">y ${cambios.length - MAX_CAMPOS} cambios más</p>` : ""}
    </div>`;
}

/** Lo que dijo el Guardián de un campo: dónde, qué pasa y qué hacer, teñido del color del estado. */
export function bloqueAviso(a: { grave: boolean; donde: string; que: string; hacer: string }, boton: Html | string = ""): Html {
  return html`<div class="aviso${a.grave ? "" : " aviso-leve"}">${punto(a.grave ? "mal" : "aviso")}<div><p class="aviso-donde">${ruta(a.donde)}</p><p class="aviso-que">${mayuscula(a.que)}.</p><p><strong>Qué hacer:</strong> ${mayuscula(a.hacer)}.</p></div>${boton}</div>`;
}

/** Los últimos cambios de una web, del más viejo al más nuevo. Llegan del más nuevo al más viejo. */
export function tira(cambios: Paso[]): Html {
  const huecos = (k: number) => html`${Array.from({ length: k }, () => html`<i class="tira-hueco"></i>`)}`;
  if (!cambios.length) return html`<span class="tira" role="img" aria-label="Sin cambios todavía" title="Sin cambios todavía">${huecos(MAX_TIRA)}</span>`;
  const n = cambios.length;
  const f = cambios.filter((p) => p.estado === "frenado").length;
  const texto = `${n} ${n === 1 ? "cambio revisado" : "cambios revisados"}, ${f} ${f === 1 ? "frenado" : "frenados"}`;
  const tono = (p: Paso) => (p.estado === "frenado" ? "mal" : p.estado === "publicado" ? "bien" : p.estado === "esperando" ? "acento" : "aviso"); // «esperando», en lima
  return html`<span class="tira" role="img" aria-label="${texto}" title="${texto}">${huecos(Math.max(0, MAX_TIRA - n))}${cambios.slice(0, MAX_TIRA).reverse().map((p) => html`<i class="tira-${tono(p)}"></i>`)}</span>`;
}
