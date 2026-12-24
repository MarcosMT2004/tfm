// Pantalla «Pendiente» (idea 2 de la ronda 4): lo que necesita a Marcos en todas sus webs.
import { contarPendientes, pendientes, type Pendiente } from "../bandeja.js";
import { estadoWeb, type EstadoWeb } from "../estado.js";
import { avisoMinutos, minutosDelMes } from "../minutos.js";
import { problemasDeLaVigilancia } from "../github.js";
import { pendientesDeClientes } from "./clientes.js";
import { leerWebs } from "../registro.js";
import { ICONOS_MENU } from "../iconos.js";
import { apuntarPendientes, cuando, bloque, cuantos, fallo, html, Html, mayuscula, pagina, punto, vacio, type Tono } from "../vista.js";

const GRUPOS: [Pendiente["urgencia"], string, Tono][] = [
  [1, "Ahora", "mal"],
  [2, "La web no está del todo protegida", "aviso"],
  [3, "Se puede mejorar", "acento"],
];

/** Lo que dice el botón de cada fila, según a dónde lleva (antes todos decían «Ir»). */
export function textoBoton(enlace: string): string {
  if (/\/pull\/\d+$/.test(enlace)) return "Abrir la propuesta";
  if (/^https:\/\/github\.com\//.test(enlace)) return "Abrir en GitHub";
  if (/^https:\/\/app\.pagescms\.org\//.test(enlace)) return "Abrir el panel";
  if (/^https?:/.test(enlace)) return "Abrir la web";
  if (/\/propuesta\/\d+$/.test(enlace)) return "Ver y aceptar";
  if (enlace.includes("?cambio=")) return "Ver el cambio";
  if (enlace.endsWith("/historial")) return "Ver el historial";
  if (enlace.endsWith("/reglas")) return "Elegir reglas";
  if (/\/instalar(#rama)?$/.test(enlace)) return "Seguir los pasos";
  if (enlace.endsWith("#correo")) return "Ver los datos";
  if (enlace.endsWith("#tus-cambios")) return "Ver qué se rompe";
  if (enlace.startsWith("/herramientas/clientes")) return "Abrir el cliente";
  if (enlace === "/token") return "Cambiar la clave";
  if (enlace.startsWith("/cifras")) return "Ver el gasto";
  return "Abrir la ficha";
}

/** Una cosa por hacer: de qué web, qué pasa, qué hacer y un botón que lo arregla o abre el sitio exacto. */
export function filaPendiente(p: { tono: Tono; de: string; que: string; hacer: string; enlace: string; fecha?: string; accion?: Pendiente["accion"]; /** En la ficha de la web no se repite su nombre. */ enSuFicha?: boolean }): Html {
  const para = html`<span class="solo-lector">, ${p.de}: ${p.que}</span>`;
  const de = p.enSuFicha ? "" : p.de;
  return html`<li class="tarea">
    ${punto(p.tono)}
    <div class="tarea-texto">
      ${de || p.fecha ? html`<p class="tarea-de">${de}${de && p.fecha ? " · " : ""}${p.fecha ? cuando(p.fecha) : ""}</p>` : ""}
      <h3>${mayuscula(p.que)}</h3>
      <p class="tarea-hacer">${mayuscula(p.hacer)}.</p>
    </div>
    ${p.accion ? html`<form method="post" action="${p.accion.ruta}"><button class="boton${p.tono === "mal" ? " boton-principal" : ""}" type="submit">${p.accion.texto}${para}</button></form>` : html`<a class="boton${p.tono === "mal" ? " boton-principal" : ""}" href="${p.enlace}">${textoBoton(p.enlace)}${para}</a>`}
  </li>`;
}

/** Una cosa pendiente de una web, en rojo, amarillo o lima según su urgencia. */
export const filaDePendiente = (p: Pendiente, enSuFicha = false): Html => filaPendiente({ ...p, enSuFicha, tono: p.tono ?? GRUPOS[p.urgencia - 1][2], de: p.web.nombre });

/** «Hay una versión nueva del Guardián» en varias webs es una sola cosa: una fila con un botón por web. */
export function filasDeMejoras(ps: Pendiente[]): Html[] {
  const actualizar = ps.filter((p) => p.accion?.texto === "Actualizar el Guardián");
  if (actualizar.length < 2) return ps.map((p) => filaDePendiente(p));
  const junta = html`<li class="tarea tarea-varias">
    ${punto("acento")}
    <div class="tarea-texto">
      <p class="tarea-de">${actualizar.length} webs</p>
      <h3>Hay una versión nueva del Guardián</h3>
      <p class="tarea-hacer">Siguen protegidas con la que tienen. Se prepara en todas a la vez y la aceptas al final.</p>
      <div class="acciones"><form method="post" action="/guardian/actualizar" data-espera="Preparando la versión nueva en ${actualizar.length} webs"><button class="boton boton-principal" type="submit">Actualizar las ${actualizar.length}</button></form>${actualizar.map((p) => html`<form method="post" action="${p.accion!.ruta}"><button class="boton" type="submit"><span class="solo-lector">Actualizar el Guardián de </span>${p.web.nombre}</button></form>`)}</div>
    </div>
  </li>`;
  return [junta, ...ps.filter((p) => !actualizar.includes(p)).map((p) => filaDePendiente(p))];
}

/** Lo primero de la pantalla: cuánto hay que hacer, del color de lo más urgente. */
export function resumenPendiente(ahora: number, protegerN: number, mejorar: number, sinLeer: string[] = [], algoRoto = true, clientes = 0): Html {
  const [tono, titulo, texto] = ahora && !algoRoto
    ? (["marca", `${cuantos(ahora, "cambio espera", "cambios esperan")} tu visto bueno`, "No hay nada roto. Míralo y, si está bien, se publica con un clic."] as const)
    : ahora
    ? (["mal", `${cuantos(ahora, "cosa", "cosas")} para ahora`, "Empieza por aquí: hay clientes esperando o algo que no funciona."] as const)
    : protegerN
      ? (["aviso", "Nada urgente", `Pero hay ${cuantos(protegerN, "cosa", "cosas")} por hacer para que tus webs estén del todo protegidas.`] as const)
      : sinLeer.length
        ? (["aviso", "Nada urgente", "Es lo que se sabe de las webs que se han podido mirar."] as const)
        : clientes
        ? (["marca", `${cuantos(clientes, "cosa", "cosas")} con tus clientes`, "Tus webs están bien. Esto es lo que toca hoy con ellos."] as const)
        : (["bien", "Nada urgente", "Lo que queda son mejoras, para cuando tengas un rato."] as const);
  return bloque(tono, ICONOS_MENU.pendiente, titulo, `${texto}${sinLeer.length ? ` No se ha podido mirar ${sinLeer.join(", ")}.` : ""}`, ([[ahora, "para ahora"], [protegerN, "por proteger"], [mejorar, "por mejorar"], [clientes, "con clientes"]] as [number, string][]).filter(([n]) => n > 0));
}

const grupo = (titulo: string, filas: Html[]) => (filas.length ? html`<h2 class="grupo-titulo">${titulo} <span class="grupo-cuantas">${filas.length}</span></h2><ul class="tareas">${filas}</ul>` : "");

/** No hay nada apuntado, pero tampoco se ha podido mirar: decir «todo protegido» sería inventarlo. */
const noSeSabe = (sinLeer: EstadoWeb[]) =>
  fallo(`No se ha podido mirar ${sinLeer.map((e) => e.web.nombre).join(", ")}`, `${sinLeer[0].errorGitHub}. El Guardián trabaja en GitHub y sigue revisando; lo que no se sabe es si algo te espera.`, ["/token", "Revisar la conexión"], sinLeer[0].errorGitHubTecnico);

export async function bandeja(): Promise<string> {
  const estados = await Promise.all(leerWebs().filter((w) => w.tipo !== "ajena").map((w) => estadoWeb(w)));
  const ps = pendientes(estados);
  // ronda 5, mejora 4: los minutos de GitHub Actions, que se acaban para todas las webs a la vez
  const minutos = await minutosDelMes(estados.flatMap((e) => (e.web.repo ? [e.web.repo] : []))).catch(() => undefined);
  const aviso = minutos && avisoMinutos(minutos.total);
  // ronda 6, mejora 1: vigilar al vigilante (la vigilancia diaria y el token, para todas las webs)
  const vigilante = leerWebs().length ? await problemasDeLaVigilancia().catch(() => []) : [];
  const sinLeer = estados.filter((e) => e.errorGitHub && !e.sinPermiso);
  const clientes = pendientesDeClientes(); // ronda 14: a quién toca escribir o cobrar hoy
  apuntarPendientes(...contarPendientes(ps, [...vigilante, ...clientes]));
  return pagina({
    titulo: "Pendiente",
    seccion: "pendiente",
    cuerpo: html`
      <div class="banda"><div class="encabezado">
        <div><h1>Pendiente</h1><p class="subtitulo">Lo que necesita que hagas algo, en todas tus webs. Lo más urgente, arriba.</p></div>
        <form method="post" action="/actualizar"><button class="boton" type="submit">Actualizar</button></form>
      </div></div>
      ${ps.length || aviso || vigilante.length || clientes.length ? "" : sinLeer.length ? noSeSabe(sinLeer) : vacio("Nada pendiente", estados.length ? "Todas tus webs están protegidas y al día, y ningún cambio del cliente espera arreglo." : "Cuando añadas una web, aquí saldrá lo que necesite de ti.", undefined, "nada-pendiente")}
      ${ps.length || aviso || vigilante.length || clientes.length ? resumenPendiente([...ps, ...vigilante].filter((p) => p.urgencia === 1).length, [...ps, ...vigilante].filter((p) => p.urgencia === 2).length + (aviso ? 1 : 0), filasDeMejoras(ps.filter((p) => p.urgencia === 3)).length, sinLeer.map((e) => e.web.nombre), [...ps, ...vigilante].some((p) => p.urgencia === 1 && (p as { tono?: string }).tono !== "acento"), clientes.length) : ""}
      ${grupo("Para todas las webs", [
        ...vigilante.map((p) => filaPendiente({ tono: p.urgencia === 1 ? "mal" : "aviso", de: "El Guardián", ...p })),
        ...(aviso ? [filaPendiente({ tono: "aviso", de: "GitHub", que: `${aviso}. Si se acaban, el Guardián deja de revisar hasta el mes que viene`, hacer: "No lances comprobaciones sin necesidad y mira qué gasta más", enlace: "/cifras#minutos" })] : []),
      ])}
      ${GRUPOS.slice(0, 1).map(([u, titulo]) => grupo(titulo, ps.filter((p) => p.urgencia === u).map((p) => filaDePendiente(p))))}
      ${grupo("Con tus clientes, hoy", clientes.map(filaPendiente))}
      ${GRUPOS.slice(1).map(([u, titulo]) => grupo(titulo, filasDeMejoras(ps.filter((p) => p.urgencia === u))))}`,
  });
}
