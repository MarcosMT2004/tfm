// Mejora 7 de la segunda tanda (2026-12-16): un semáforo por web en «Mis webs».
// Junta lo que ya sabe la app de cada web (estado.ts: el Guardián y el último cambio) con la vigilancia de la
// web publicada (src/vigilar/): rojo si algo está mal ahora, amarillo si hay algo que mirar y verde si todo va
// bien. Cada luz dice por qué en una frase.
import type { Tono } from "./vista.js";
import type { Web } from "./registro.js";
import type { Vigilancia } from "../vigilar/vigilar.js";

export type Luz = "verde" | "amarillo" | "rojo" | "gris";

const host = (u?: string) => {
  try {
    return u ? new URL(u).hostname.replace(/^www\./, "") : undefined;
  } catch {
    return undefined;
  }
};

/** Lo peor que vio la vigilancia de cada mañana en la web publicada (o nada). `aceptado`: los avisos leves que Marcos ya dio por buenos («Está bien así») no cuentan. */
export function avisoPublicada(e: Pick<DatosWeb, "web" | "publicacion">, vigilancias: Vigilancia[], aceptado: (que: string) => boolean = () => false) {
  const h = host(e.web.url ?? e.publicacion?.web);
  const v = h ? vigilancias.find((x) => host(x.url) === h) : undefined;
  return { vigilada: v !== undefined, aviso: v?.avisos.find((a) => a.grave) ?? v?.avisos.find((a) => !aceptado(a.que)) };
}
type DatosWeb = { web: Pick<Web, "url">; tono: Tono; frase: string; publicacion?: { web?: string } };

/** La luz de una web y por qué (`publicada`: si la culpa es de la web publicada, qué le pasa). `vigilancias`: la última vuelta de la vigilancia diaria (todas las webs). */
export function semaforo(
  e: DatosWeb,
  vigilancias: Vigilancia[],
  /** Ronda 6, mejora 3: los avisos leves que Marcos ya dio por buenos («Está bien así») no ponen amarillo. */
  aceptado: (que: string) => boolean = () => false,
): { luz: Luz; porque: string; leve?: string; publicada?: string } {
  const { vigilada, aviso } = avisoPublicada(e, vigilancias, aceptado);
  if (aviso?.grave) return { luz: "rojo", porque: `La web publicada: ${aviso.que}`, publicada: aviso.que };
  if (e.tono === "mal") return { luz: "rojo", porque: e.frase };
  if (e.tono === "aviso") return { luz: "amarillo", porque: e.frase };
  if (aviso) return { luz: "amarillo", porque: `La web publicada: ${aviso.que}`, leve: aviso.que, publicada: aviso.que };
  if (e.tono === "bien" || e.tono === "acento") return { luz: "verde", porque: vigilada ? `${e.frase} · la web publicada funciona` : e.frase };
  return { luz: "gris", porque: e.frase };
}

/** El tono de la app (colores de DESIGN.md) para cada luz. */
export const TONO_LUZ: Record<Luz, Tono> = { verde: "bien", amarillo: "aviso", rojo: "mal", gris: "neutro" };
