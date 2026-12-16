// Mejora 1 de la ronda 6 (2026-12-16): vigilar al vigilante.
//
// Si el Guardián o la vigilancia diaria dejan de funcionar, nadie se entera: Marcos cree que la web está
// protegida y no lo está. Pasa por tres caminos, y este archivo los convierte en avisos de «Pendiente»:
//   1. GitHub apaga solo los flujos programados de un repositorio público tras 60 días sin actividad
//      (sin ninguna ejecución en rojo). La vigilancia vive en tfm, que se dejará de tocar al entregar el TFM.
//      Además, el flujo «Vigilar» se mantiene vivo solo (vigilar.yml); esto es por si aun así se apaga.
//   2. El token de GitHub de la app caduca: GitHub dice cuándo en cada respuesta (cabecera
//      «github-authentication-token-expiration»), así que se avisa antes, no cuando ya falla.
//   3. El cliente guarda en Pages CMS y el Guardián no se lanza (flujo apagado, minutos agotados…).
// Son funciones puras: lo que se lee de GitHub llega ya leído (github.ts), para poder probarlas.
import type { Pendiente } from "./bandeja.js";

const DIA = 86_400_000;
const dias = (ms: number) => Math.floor(ms / DIA);

/** «2027-02-01 12:00:00 UTC» (o con «+0100») → fecha. undefined si no viene o no se entiende. */
export function fechaCaducidadToken(cabecera: string | null | undefined): Date | undefined {
  const m = cabecera?.trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})\s*(UTC|[+-]\d{4})?$/);
  if (!m) return undefined;
  const zona = !m[3] || m[3] === "UTC" ? "Z" : `${m[3].slice(0, 3)}:${m[3].slice(3)}`;
  const d = new Date(`${m[1]}T${m[2]}${zona}`);
  return isNaN(d.getTime()) ? undefined : d;
}

export type ProblemaVigilante = Omit<Pendiente, "web">;

/**
 * Lo que falla en la vigilancia de todas las webs a la vez: el flujo «Vigilar» (apagado o sin pasar) y el
 * token de la app. `flujoVigilar` es el estado que da GitHub («active», «disabled_inactivity»…).
 */
export function problemasDelVigilante(o: { ahora: Date; vigilancia?: { fecha: string; url?: string }; flujoVigilar?: string; caducaToken?: Date; urlFlujo?: string }): ProblemaVigilante[] {
  const ps: ProblemaVigilante[] = [];
  const enlace = o.urlFlujo ?? o.vigilancia?.url ?? "https://github.com/MarcosMT2004/tfm/actions/workflows/vigilar.yml";
  if (o.flujoVigilar?.startsWith("disabled")) {
    const porque = o.flujoVigilar === "disabled_inactivity" ? "porque el repositorio lleva 60 días sin cambios" : "";
    ps.push({ urgencia: 1, que: `GitHub ha apagado la vigilancia diaria${porque ? ` ${porque}` : ""}: tus webs publicadas no se están mirando`, hacer: "Actívala en GitHub con el botón «Enable workflow»", enlace });
  } else if (!o.vigilancia) {
    if (o.flujoVigilar) ps.push({ urgencia: 2, que: "La vigilancia diaria todavía no ha pasado nunca", hacer: "Lánzala a mano una vez en GitHub («Run workflow») para comprobar que funciona", enlace });
  } else {
    const sin = dias(o.ahora.getTime() - Date.parse(o.vigilancia.fecha));
    if (sin >= 2) ps.push({ urgencia: 1, que: `La vigilancia diaria lleva ${sin} días sin pasar: tus webs publicadas no se están mirando`, hacer: "Mira en GitHub si el flujo «Vigilar» falla o se ha quedado sin minutos", enlace, fecha: o.vigilancia.fecha });
  }
  if (o.caducaToken) {
    const quedan = Math.ceil((o.caducaToken.getTime() - o.ahora.getTime()) / DIA);
    if (quedan <= 14)
      ps.push({
        urgencia: quedan <= 3 ? 1 : 2,
        que: quedan <= 0 ? "Tu token de GitHub ha caducado: la app ya no puede leer tus webs" : `Tu token de GitHub caduca en ${quedan} ${quedan === 1 ? "día" : "días"}: luego la app no podrá leer tus webs ni deshacer`,
        hacer: "Hazte uno nuevo en GitHub (Settings → Developer settings) y ponlo en «Conexión con GitHub»",
        enlace: "/token",
      });
  }
  return ps;
}

/**
 * ¿Hay un guardado del cliente que el Guardián no ha revisado? Se mira el último cambio de la rama
 * «contenido»: si es de Pages CMS, tiene más de 20 minutos y ninguna ejecución del Guardián es de ese
 * cambio, algo falla. Lo que sube el propio Guardián (redirecciones, poner al día) no se revisa nunca.
 */
export function cambioSinRevisar(cabeza: { sha: string; mensaje: string; fecha: string } | undefined, revisados: { sha?: string }[], flujoGuardian: string | undefined, ahora: Date): string | undefined {
  if (flujoGuardian?.startsWith("disabled")) return "el Guardián está apagado en GitHub: lo que guarde el cliente se queda sin revisar y sin publicar";
  if (!cabeza || !/via Pages CMS/i.test(cabeza.mensaje)) return undefined;
  if (revisados.some((r) => r.sha === cabeza.sha)) return undefined;
  const minutos = Math.round((ahora.getTime() - Date.parse(cabeza.fecha)) / 60_000);
  if (minutos < 20) return undefined;
  return `el último guardado del panel lleva ${minutos < 120 ? `${minutos} minutos` : `${Math.round(minutos / 60)} horas`} sin revisar: el Guardián no se ha lanzado`;
}
