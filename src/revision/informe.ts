// El informe de la revisión semanal en Markdown, con los mismos apartados que las notas «Revisión AAAA-MM-DD» de
// Marcos en su Obsidian: se descarga y se guarda allí tal cual.
import { comparar, type Hallazgo, type Revision } from "./evaluar.js";

export interface RevisionDeWeb {
  nombre: string;
  ahora: Revision;
  antes?: Revision;
  /** Claves de lo que Marcos ha marcado como «ya lo sé»: no se cuenta como fallo. */
  callados: string[];
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const linea = (h: Hallazgo, marca: string) => `- ${marca}${mayuscula(h.que)}.${h.arreglo ? ` **Arreglo:** ${h.arreglo}.` : ""}`;

/** Lo mismo que se ve en la pantalla: separa lo que ha marcado Marcos y dice qué es nuevo. */
export function repartir(r: RevisionDeWeb) {
  const c = comparar(r.antes, r.ahora);
  const suyo = (h: Hallazgo) => r.callados.includes(h.clave);
  return { nuevos: c.nuevos.filter((h) => !suyo(h)), siguen: c.siguen.filter((h) => !suyo(h)), arreglados: c.arreglados.filter((h) => !suyo(h)), callados: r.ahora.hallazgos.filter(suyo) };
}

export function informeRevision(dia: string, webs: RevisionDeWeb[]): string {
  const l = ["---", "tags: [webs, revision]", `actualizado: ${dia}`, "---", "", `# Revisión ${dia}`, "", "Hecha con la app del Guardián, sin IA. Solo mira: no cambia nada.", ""];
  for (const w of webs) {
    const { nuevos, siguen, arreglados, callados } = repartir(w);
    l.push(`## ${w.nombre} (${new URL(w.ahora.url).hostname.replace(/^www\./, "")})`, "");
    l.push("### Qué está bien", ...w.ahora.bien.map((b) => `- ${b}.`), ...arreglados.map((h) => `- **Arreglado** desde la última vez: ${h.que}.`), "");
    l.push("### Qué falla y cómo arreglarlo", ...nuevos.map((h) => linea(h, "**Nuevo.** ")), ...siguen.map((h) => linea(h, w.antes ? "Sigue abierto: " : "")));
    if (!nuevos.length && !siguen.length) l.push("Nada.");
    if (callados.length) l.push("", "### Ya decidido así", ...callados.map((h) => `- ${mayuscula(h.que)}.`));
    if (w.ahora.sinMirar.length) l.push("", "### Sin comprobar", ...w.ahora.sinMirar.map((x) => `- ${x}.`));
    l.push("");
  }
  return l.join("\n");
}
