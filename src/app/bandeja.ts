// Idea 2 de la ronda 4: la bandeja «lo que te toca». Junta, de todas las webs, lo que necesita a Marcos,
// con lo más urgente arriba. Sale de lo que ya se sabe de cada web (estado.ts); no pregunta nada nuevo.
//   1 = la web está mal ahora (cambio frenado, error del Guardián, publicación fallida)
//   2 = la web no está bien protegida (Guardián a medias, más frágil tras un cambio tuyo)
//   3 = se puede mejorar (Guardián sin actualizar, reglas sin poner, un cliente que repite el mismo aviso)
import { cambiarRama } from "./puesta-en-marcha.js";
import { cambiosDelCliente, loUltimo, revisandoOtro, type EstadoWeb } from "./estado.js";
import { avisosNuevos } from "./mensual.js";
import type { Web } from "./registro.js";
import { enlacePropuesta, sinAyudas } from "./vista.js";
import { estaAceptado } from "./aceptados.js";

export interface Pendiente {
  web: Web;
  urgencia: 1 | 2 | 3;
  que: string; // en una frase, lo que pasa
  hacer: string; // qué hacer
  enlace: string; // dónde se arregla: el sitio exacto, nunca la ficha a secas
  accion?: { texto: string; ruta: string }; // si se arregla desde la propia fila: el botón y a dónde se manda
  arreglo?: "guardian"; // se arregla actualizando el Guardián de la web
  puesta?: true; // la web aún no tiene el Guardián: en su ficha sale como el paso que toca, no como un aviso
  fecha?: string; // cuándo pasó (para ordenar dentro de la misma urgencia)
  tono?: "acento"; // te toca a ti, pero no hay nada roto: en lima, no en rojo
}

/** Para el número del menú: cuántas cosas hay que hacer y si alguna está mal ahora. Las mejoras (3) no cuentan, porque no corren prisa. `aparte`: los avisos de la vigilancia y lo de hoy con los clientes («acento»), que sí. */
export function contarPendientes(ps: { urgencia: number; tono?: "acento" }[], aparte: { urgencia: number; tono?: "acento" }[] = []): [cuantas: number, urgente: boolean] {
  const todo = [...ps.filter((p) => p.urgencia < 3), ...aparte.filter((p) => p.urgencia < 3 || p.tono === "acento")];
  return [todo.length, todo.some((p) => p.urgencia === 1 && p.tono !== "acento")];
}

/** Cómo se actualiza el Guardián de una web: el botón que hace la propuesta o, si ya está hecha, el enlace para aceptarla. */
function actualizarGuardian(e: EstadoWeb, hacer: string): Pick<Pendiente, "hacer" | "enlace" | "accion"> {
  if (e.propuestaGuardian) return { hacer: "La actualización ya está preparada: solo falta aceptarla", enlace: enlacePropuesta(e.web.id, e.propuestaGuardian) };
  return { hacer, enlace: `/web/${e.web.id}#por-hacer`, accion: { texto: "Actualizar el Guardián", ruta: `/web/${e.web.id}/guardian` } };
}

export function pendientes(estados: EstadoWeb[]): Pendiente[] {
  const ps: Pendiente[] = [];
  for (const e of estados) {
    const w = e.web;
    const base = `/web/${w.id}`;
    // lo que añaden otras comprobaciones (publicación fallida, más frágil…) llega ya calculado en pendientesExtra
    for (const x of e.pendientesExtra ?? []) ps.push({ web: w, ...x, ...(x.arreglo === "guardian" ? actualizarGuardian(e, x.hacer) : {}) });
    const yaSale = e.pendientesExtra?.some((x) => x.arreglo === "guardian"); // el mismo arreglo no se pide dos veces
    if (e.sinPermiso) ps.push({ web: w, urgencia: 3, que: "Conéctala para ver aquí sus cambios", hacer: `En GitHub, marca «${w.repo?.split("/")[1]}» en la clave de la app`, enlace: "https://github.com/settings/personal-access-tokens" });
    const proteger = w.tipo === "prueba" ? 3 : 2; // en una web de pruebas no hay cliente que proteger
    if (e.repo && !e.repo.guardianInstalado && e.instalar) ps.push({ web: w, urgencia: proteger, puesta: true, que: "Falta poner el Guardián", hacer: "La app te lleva paso a paso", enlace: `${base}/instalar` });
    // lo que preparó la app y nadie ha aceptado: antes solo se veía en GitHub y se quedaba olvidado
    for (const p of e.propuestas ?? []) ps.push({ web: w, urgencia: 3, tono: "acento", que: `Por aceptar: ${p.titulo}`, hacer: "Está preparada. Mira qué cambia y acéptala", enlace: `${base}/propuesta/${p.numero}`, fecha: p.fecha });
    if (!e.repo?.guardianInstalado) continue;
    if (e.correo === "falla") ps.push({ web: w, urgencia: 2, que: "El último correo al cliente no salió", hacer: "Casi siempre es la clave. Revisa los datos del correo en GitHub", enlace: `${base}/instalar#correo` });
    if (e.correo === "sin-poner") ps.push({ web: w, urgencia: 3, que: "Al cliente no le llega ningún correo cuando se frena un cambio", hacer: "Son tres datos. La app te dice cuáles y dónde van", enlace: `${base}/instalar#correo` });
    const cambios = cambiosDelCliente(e.pasos);
    const ultimo = loUltimo(e.pasos);
    if (ultimo?.estado === "frenado") {
      const a = ultimo.resultado?.avisos.find((x) => x.grave);
      ps.push({ web: w, urgencia: 1, que: `Cambio frenado${a ? `: ${sinAyudas(a.donde)}, ${a.que}` : ""}`, hacer: a ? a.hacer : "Mira el aviso", enlace: `${base}/historial?cambio=${ultimo.id}`, fecha: ultimo.fecha });
    }
    // ronda 6, mejora 5: un cambio delicado (precio, teléfono, página borrada…) espera el visto bueno
    if (ultimo?.estado === "esperando" && !revisandoOtro(e.pasos)) ps.push({ web: w, urgencia: 1, tono: "acento", que: `Un cambio delicado espera tu visto bueno${ultimo.resultado?.delicados?.length ? `: ${sinAyudas(ultimo.resultado.delicados[0])}` : ""}`, hacer: "Míralo y, si está bien, publícalo con un clic", enlace: `${base}/historial?cambio=${ultimo.id}`, fecha: ultimo.fecha });
    if (ultimo?.estado === "error") ps.push({ web: w, urgencia: 1, que: "El Guardián falló al revisar el último cambio", hacer: "Mira el registro en GitHub", enlace: `${base}/historial?cambio=${ultimo.id}`, fecha: ultimo.fecha });
    if (!e.repo.ramaContenido) ps.push({ web: w, urgencia: proteger, que: "Falta un paso para que el Guardián revise lo que guarda el cliente", hacer: "La rama «contenido» se crea sola en un minuto. Si no aparece, aquí te dice qué mirar", enlace: `${base}/instalar#rama` });
    else if (e.repo.ramaPrincipal !== "contenido") ps.push({ web: w, urgencia: proteger, que: "Lo que guarda el cliente se publica sin pasar por el Guardián", hacer: cambiarRama(e.repo.ramaPrincipal), enlace: `${e.repo.url}/settings` });
    if (e.alDia === false && !yaSale) ps.push({ web: w, urgencia: 3, que: "Hay una versión nueva del Guardián", ...actualizarGuardian(e, "La web sigue protegida con la que tiene. Pulsa el botón y acéptala") });
    // reglas propuestas que todavía no están en el panel de la web (si no se pudo leer el panel, por la última prueba)
    if (e.ramasViejas?.length) ps.push({ web: w, urgencia: 3, que: `${e.ramasViejas.length === 1 ? "Queda 1 rama vieja" : `Quedan ${e.ramasViejas.length} ramas viejas`} de propuestas ya aceptadas o cerradas en GitHub (${e.ramasViejas.join(", ")})`, hacer: "No molestan, pero ensucian. Se borran con un clic", enlace: `${base}#por-hacer`, accion: { texto: "Borrarlas", ruta: `${base}/ramas` } });
    if (e.reglasSinPoner !== undefined) {
      if (e.reglasSinPoner > 0) ps.push({ web: w, urgencia: 3, que: `${e.reglasSinPoner} ${e.reglasSinPoner === 1 ? "regla propuesta no está" : "reglas propuestas no están"} en el panel de la web`, hacer: "Elige las que quieras y propónlas", enlace: `${base}/reglas` });
    } else if (e.resumen && e.conReglas && e.conReglas.rompenRealistas < e.resumen.rompenRealistas)
      ps.push({ web: w, urgencia: 3, que: `Reglas sin poner: el cliente puede romperla de ${e.resumen.rompenRealistas} formas; con las reglas, ${e.conReglas.rompenRealistas}`, hacer: "Elige las reglas y aplícalas", enlace: `${base}/reglas` });
    // el mismo aviso dos o más veces: el cliente tropieza siempre en lo mismo
    const veces = new Map<string, { n: number; ultimo: number }>(); // cuántas veces y en qué cambio fue la última
    // (sin lo que solo arrastra de un cambio sin corregir, ni los leves que Marcos ya dio por buenos: ronda 6, mejora 3)
    const nuevos = avisosNuevos(e.pasos);
    for (const p of cambios) for (const a of new Set((nuevos.get(p) ?? []).filter((a) => !estaAceptado(w.id, a)).map((a) => `${a.donde}: ${a.que}`))) veces.set(a, { n: (veces.get(a)?.n ?? 0) + 1, ultimo: veces.get(a)?.ultimo ?? p.id });
    for (const [a, { n, ultimo }] of veces) if (n >= 2) ps.push({ web: w, urgencia: 3, que: `El cliente ha tropezado ${n} veces con lo mismo (${a})`, hacer: "Pon una regla en el panel o explícaselo", enlace: `${base}/historial?cambio=${ultimo}` });
  }
  return ps.sort((a, b) => a.urgencia - b.urgencia || (b.fecha ?? "").localeCompare(a.fecha ?? ""));
}
