// Idea 2 de la ronda 4: la bandeja «lo que te toca». Junta, de todas las webs, lo que necesita a Marcos,
// con lo más urgente arriba. Sale de lo que ya se sabe de cada web (estado.ts); no pregunta nada nuevo.
//   1 = la web está mal ahora (cambio frenado, error del Guardián, publicación fallida)
//   2 = la web no está bien protegida (Guardián a medias, más frágil tras un cambio tuyo)
//   3 = se puede mejorar (Guardián sin actualizar, reglas sin poner, un cliente que repite el mismo aviso)
import { cambiosDelCliente, type EstadoWeb } from "./estado.js";
import type { Web } from "./registro.js";
import { estaAceptado } from "./aceptados.js";

export interface Pendiente {
  web: Web;
  urgencia: 1 | 2 | 3;
  que: string; // en una frase, lo que pasa
  hacer: string; // qué hacer
  enlace: string; // dónde se arregla
  fecha?: string; // cuándo pasó (para ordenar dentro de la misma urgencia)
  tono?: "acento"; // te toca a ti, pero no hay nada roto: en lima, no en rojo
}

/** Para el número del menú: cuántas cosas son y si alguna está mal ahora. `vigilante`: los avisos de la vigilancia. */
export function contarPendientes(ps: { urgencia: number; tono?: "acento" }[], vigilante: { urgencia: number }[] = []): [cuantas: number, urgente: boolean] {
  const todo: typeof ps = [...ps, ...vigilante];
  return [todo.length, todo.some((p) => p.urgencia === 1 && p.tono !== "acento")];
}

export function pendientes(estados: EstadoWeb[]): Pendiente[] {
  const ps: Pendiente[] = [];
  for (const e of estados) {
    const w = e.web;
    const base = `/web/${w.id}`;
    // lo que añaden otras comprobaciones (publicación fallida, más frágil…) llega ya calculado en pendientesExtra
    for (const x of e.pendientesExtra ?? []) ps.push({ web: w, ...x });
    if (e.sinPermiso) ps.push({ web: w, urgencia: 3, que: "Conéctala para ver aquí sus cambios", hacer: `En GitHub, marca «${w.repo?.split("/")[1]}» en el token de la app`, enlace: "https://github.com/settings/personal-access-tokens" });
    if (!e.repo?.guardianInstalado) continue;
    const proteger = w.tipo === "prueba" ? 3 : 2; // en una web de pruebas no hay cliente que proteger
    const cambios = cambiosDelCliente(e.pasos);
    const ultimo = cambios[0];
    if (ultimo?.estado === "frenado") {
      const a = ultimo.resultado?.avisos.find((x) => x.grave);
      ps.push({ web: w, urgencia: 1, que: `Cambio frenado${a ? `: ${a.donde}, ${a.que}` : ""}`, hacer: a ? a.hacer : "Mira el aviso", enlace: `${base}/historial?cambio=${ultimo.id}`, fecha: ultimo.fecha });
    }
    // ronda 6, mejora 5: un cambio delicado (precio, teléfono, página borrada…) espera el visto bueno
    if (ultimo?.estado === "esperando") ps.push({ web: w, urgencia: 1, tono: "acento", que: `Un cambio delicado espera tu visto bueno${ultimo.resultado?.delicados?.length ? `: ${ultimo.resultado.delicados[0]}` : ""}`, hacer: "Míralo y, si está bien, publícalo con un clic", enlace: `${base}/historial?cambio=${ultimo.id}`, fecha: ultimo.fecha });
    if (ultimo?.estado === "error") ps.push({ web: w, urgencia: 1, que: "El Guardián falló al revisar el último cambio", hacer: "Mira el registro en GitHub", enlace: `${base}/historial?cambio=${ultimo.id}`, fecha: ultimo.fecha });
    if (!e.repo.ramaContenido) ps.push({ web: w, urgencia: proteger, que: "Falta la rama «contenido»: el panel no pasa por el Guardián", hacer: "Crea la rama «contenido» a partir de «main»", enlace: e.repo.url });
    else if (e.repo.ramaPrincipal !== "contenido") ps.push({ web: w, urgencia: proteger, que: `El panel guarda en «${e.repo.ramaPrincipal}»: lo que cambia el cliente no pasa por el Guardián`, hacer: "Pon «contenido» como rama principal en GitHub (o en Pages CMS)", enlace: `${e.repo.url}/settings` });
    if (e.alDia === false) ps.push({ web: w, urgencia: 3, que: "Hay una versión nueva del Guardián", hacer: "Propón la actualización y acéptala en GitHub", enlace: base });
    // reglas propuestas que todavía no están en el panel de la web (si no se pudo leer el panel, por la última prueba)
    if (e.ramasViejas?.length) ps.push({ web: w, urgencia: 3, que: `${e.ramasViejas.length === 1 ? "Queda 1 rama vieja" : `Quedan ${e.ramasViejas.length} ramas viejas`} de propuestas ya aceptadas o cerradas en GitHub (${e.ramasViejas.join(", ")})`, hacer: "Bórralas con un clic", enlace: `${base}#ramas` });
    if (e.reglasSinPoner !== undefined) {
      if (e.reglasSinPoner > 0) ps.push({ web: w, urgencia: 3, que: `${e.reglasSinPoner} ${e.reglasSinPoner === 1 ? "regla propuesta no está" : "reglas propuestas no están"} en el panel de la web`, hacer: "Elige las que quieras y propónlas", enlace: `${base}/informe` });
    } else if (e.resumen && e.conReglas && e.conReglas.rompenRealistas < e.resumen.rompenRealistas)
      ps.push({ web: w, urgencia: 3, que: `Reglas sin poner: el cliente puede romperla de ${e.resumen.rompenRealistas} formas; con las reglas, ${e.conReglas.rompenRealistas}`, hacer: "Elige las reglas y aplícalas", enlace: `${base}/informe` });
    // el mismo aviso dos o más veces: el cliente tropieza siempre en lo mismo
    const veces = new Map<string, number>();
    // (sin los leves que Marcos ya dio por buenos: ronda 6, mejora 3)
    for (const p of cambios) for (const a of new Set((p.resultado?.avisos ?? []).filter((a) => !estaAceptado(w.id, a)).map((a) => `${a.donde}: ${a.que}`))) veces.set(a, (veces.get(a) ?? 0) + 1);
    for (const [a, n] of veces) if (n >= 2) ps.push({ web: w, urgencia: 3, que: `El cliente ha tropezado ${n} veces con lo mismo (${a})`, hacer: "Pon una regla en el panel o explícaselo", enlace: `${base}/historial` });
  }
  return ps.sort((a, b) => a.urgencia - b.urgencia || (b.fecha ?? "").localeCompare(a.fecha ?? ""));
}
