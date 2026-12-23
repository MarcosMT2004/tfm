// Ronda 8, función 1: cambios del cliente que se saltan el Guardián. Pages CMS guarda en la rama que tenga
// abierta; si es «main», el cambio se publica al momento sin que nadie lo revise (pasó en la web de Víctor el
// 16-12-2026). El flujo nuevo (plantillas/guardian.yml, trabajo «directos») los revisa y los quita si rompen;
// aquí la app los encuentra en el historial y avisa.
import { panelDe } from "./puesta-en-marcha.js";
import type { Paso } from "./github.js";
import type { Pendiente } from "./bandeja.js";
import { fecha } from "./vista.js";

const DIA = 86_400_000;

/** ¿Es un guardado del panel hecho directamente en «main»? (Pages CMS firma así sus cambios.) */
export const esDirecto = (rama: string, titulo: string) => rama === "main" && /^(?!Revert ).*\(via Pages CMS\)$/.test(titulo);

export function avisoDirectos(pasos: Pick<Paso, "fecha" | "directo">[], flujo: string, web: { repo: string }, ahora: Date): Omit<Pendiente, "web"> | undefined {
  const directos = pasos.filter((p) => p.directo);
  if (!directos.length) return undefined;
  const losMira = /^  directos:/m.test(flujo); // el Guardián de la web ya sabe revisarlos
  const sinRevisar = directos.filter((p) => !p.directo!.revisado);
  if (!losMira && sinRevisar.length) {
    const n = sinRevisar.length;
    return {
      urgencia: 1,
      que: `${n === 1 ? "1 cambio del cliente se publicó" : `${n} cambios del cliente se publicaron`} sin revisar (${fecha(sinRevisar[0].fecha, false)}): el panel guardó directamente en la web publicada, sin pasar por el Guardián`,
      hacer: "Actualiza el Guardián: la versión nueva revisa también esos cambios y, si rompen la web, los quita sola",
      enlace: "",
      arreglo: "guardian",
      fecha: sinRevisar[0].fecha,
    };
  }
  if (losMira && ahora.getTime() - Date.parse(directos[0].fecha) < 30 * DIA)
    return { urgencia: 3, que: "El panel del cliente guarda directamente en la web publicada", hacer: "El Guardián revisa igual sus cambios, pero después de publicarlos. Abre el panel con este enlace y dáselo al cliente: así los revisa antes", enlace: panelDe(web.repo!), fecha: directos[0].fecha };
  return undefined;
}
