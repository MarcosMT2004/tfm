// Idea 4 de la ronda 4: ¿se ha publicado de verdad? Que el Guardián dé por bueno un cambio no basta: después
// la web se tiene que subir al alojamiento (Cloudflare, GitHub Pages…). Si esa publicación falla, el
// cliente cree que su cambio está en internet y no lo está, y nadie se entera. Aquí se mira:
//   1. el flujo de publicar de la web (en GitHub Actions), después del último cambio que pasó el Guardián;
//   2. si se sabe la dirección de la web, que responde y que su portada es la del repositorio.
// Solo se lee la web publicada (como un visitante); no se prueba nada en ella.
import type { Paso } from "./github.js";

export interface EjecucionPublicar {
  creada: string;
  status: string; // queued, in_progress, completed
  conclusion: string | null; // success, failure…
  url: string;
}

export type TipoPublicacion = "nada" | "bien" | "en-curso" | "fallo" | "no-empezo";

/** Minutos que se esperan a que empiece la publicación tras pasar el Guardián. */
const ESPERA_MIN = 15;

export function estadoPublicacion(pasos: Pick<Paso, "fecha" | "estado" | "rama">[], publicar: EjecucionPublicar[], ahora = Date.now()): { tipo: TipoPublicacion; desde?: string; url?: string } {
  const ultimo = pasos.find((p) => p.rama === "contenido" && p.estado.startsWith("publicado"));
  if (!ultimo) return { tipo: "nada" };
  const t = Date.parse(ultimo.fecha);
  // la primera publicación que empezó después de que el Guardián revisara el cambio
  const despues = publicar.filter((x) => Date.parse(x.creada) >= t).sort((a, b) => a.creada.localeCompare(b.creada));
  const ultima = despues[despues.length - 1];
  if (!ultima) return { tipo: ahora - t > ESPERA_MIN * 60_000 ? "no-empezo" : "en-curso", desde: ultimo.fecha };
  if (ultima.status !== "completed") return { tipo: "en-curso", desde: ultimo.fecha, url: ultima.url };
  return { tipo: ultima.conclusion === "success" ? "bien" : "fallo", desde: ultimo.fecha, url: ultima.url };
}

/** La última publicación terminada de «main», de quien sea el cambio, ¿falló? Entonces internet sigue con lo de antes. */
export function ultimaFallida(publicar: EjecucionPublicar[]): EjecucionPublicar | undefined {
  const ultima = publicar.filter((x) => x.status === "completed" && x.conclusion !== "cancelled").sort((a, b) => b.creada.localeCompare(a.creada))[0];
  return ultima?.conclusion === "failure" ? ultima : undefined;
}

/**
 * ¿Es la misma página? Se comparan sin espacios de más (algunos alojamientos los cambian) y sin los scripts
 * que Cloudflare añade solo a cada página («/cdn-cgi/…»): por ellos salía «versión vieja» sin serlo (22-12).
 */
export function mismaPagina(a: string, b: string): boolean {
  const deCloudflare = /<script\b[^>]*>(?:(?!<\/script>)[\s\S])*<\/script>/gi;
  const limpia = (s: string) => s.replace(deCloudflare, (x) => (x.includes("/cdn-cgi/") ? "" : x)).replace(/\s+/g, " ").replace(/>\s+</g, "><").trim();
  return limpia(a) === limpia(b);
}

/** Lo que dice la web en internet: responde o no, y si su portada es la del repositorio. */
export async function mirarWebPublicada(url: string, portadaRepo?: string): Promise<{ responde: boolean; estado?: number; alDia?: boolean; error?: string }> {
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15_000), headers: { "User-Agent": "guardian-app" } });
    if (!r.ok) return { responde: false, estado: r.status };
    const texto = await r.text();
    return { responde: true, estado: r.status, alDia: portadaRepo === undefined ? undefined : mismaPagina(texto, portadaRepo) };
  } catch (e: any) {
    return { responde: false, error: e.message };
  }
}
