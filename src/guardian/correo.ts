// El correo que recibe el cliente cuando el Guardián frena un cambio (ronda 18), o cuando lo publica pero ha visto
// algo raro (ronda 19: 155 de los 188 errores medidos acaban así, y antes solo se enteraba Marcos). Antes se mandaba el aviso en
// Markdown, que es también el del resumen de GitHub: llevaba al final los detalles técnicos y el registro de la
// generación, y muchos programas de correo los enseñan abiertos. Este dice solo lo que el cliente tiene que hacer.
//
// Los estilos van dentro de cada etiqueta porque Gmail y Outlook quitan buena parte de los que van aparte, y no
// hay imágenes de fuera: el correo se lee igual aunque el programa las bloquee.
import type { Resultado } from "./resultado.js";

export interface DatosDelCorreo {
  web: string;
  avisos: (Resultado["avisos"][number] & { general?: boolean })[];
  cambios: Resultado["cambios"];
  /** Dirección del panel del cliente. Sin ella no sale el botón. */
  panel?: string;
  marca?: { nombre?: string; color?: string };
  /** Los nombres de las imágenes adjuntas (panel.png, comparacion.png…). */
  adjuntos?: string[];
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** No se sabe qué campo es: el aviso habla de todo lo que se ha cambiado a la vez. */
const esDeTodo = (a: { donde: string }) => a.donde === "los cambios de esta vez";

/** «Carta › Platos (nº 2) › Precio» → «Abre Carta, Platos (nº 2) y busca Precio». */
function camino(donde: string): string {
  const partes = donde.split(" › ");
  const campo = partes.pop()!;
  return partes.length ? `Abre ${partes.map((p) => `<b>${esc(p)}</b>`).join(", ")} y busca <b>${esc(campo)}</b>.` : "";
}

export function htmlDelCorreo(d: DatosDelCorreo): string {
  const color = /^#[0-9a-f]{6}$/i.test(d.marca?.color ?? "") ? d.marca!.color! : "#00463c";
  const letra = "font-family:Figtree,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;";
  // si ya se dice qué foto falta y en qué campo, el aviso de «una página enlaza una foto que no existe» es el mismo
  const fotoYaDicha = d.avisos.some((a) => a.grave && !esDeTodo(a) && /no existe/.test(a.que));
  const publicado = !d.avisos.some((a) => a.grave);
  const graves = d.avisos.filter((a) => a.grave && !(fotoYaDicha && esDeTodo(a) && /^una página enlaza/.test(a.que)));
  const leves = d.avisos.filter((a) => !a.grave);
  const titulo = (t: string) => `<h2 style="margin:28px 0 8px;font-size:18px;line-height:1.3;">${t}</h2>`;
  const aviso = (a: DatosDelCorreo["avisos"][number]) => {
    const donde = a.general ? "" : camino(a.donde);
    return `<div style="margin:0 0 12px;padding:16px 18px;border-radius:8px;background:#f1f3f5;">
<p style="margin:0 0 6px;font-size:17px;font-weight:bold;">${esDeTodo(a) ? "Tu web" : esc(mayuscula(a.donde.split(" › ").pop()!))}</p>
<p style="margin:0 0 10px;">${esc(mayuscula(a.que.replace(/ \([^)]*→[^)]*\)/, "")))}.</p>
<p style="margin:0;"><b>Qué hacer:</b> ${esc(mayuscula(a.hacer))}.${donde ? ` ${donde}` : ""}</p></div>`;
  };
  const cabeza = publicado
    ? ["Tu cambio ya está en la web", "Pero mira esto, por si no es lo que querías. Si está bien así, no tienes que hacer nada."]
    : ["Tu cambio no se ha publicado", "Tu web sigue como estaba y nadie ha visto nada raro."];
  const adjuntos = [
    ...(d.adjuntos?.includes("panel.png") ? ["un dibujo de tu panel con el campo marcado en rojo"] : []),
    ...(d.adjuntos?.includes("comparacion.png") ? [publicado ? "cómo se veía tu web en el móvil y cómo se ve ahora" : "cómo se ve ahora tu web en el móvil y cómo quedaría con el cambio"] : []),
  ];
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${cabeza[0]}</title></head>
<body style="margin:0;padding:0;background:#ffffff;color:#1b1d21;${letra}font-size:16px;line-height:1.5;">
<div style="max-width:600px;margin:0 auto;">
<div style="padding:26px 24px 24px;background:${color};color:#ffffff;">
<p style="margin:0 0 14px;font-size:14px;">${esc(d.web)}</p>
<h1 style="margin:0 0 8px;font-size:28px;line-height:1.15;">${cabeza[0]}</h1>
<p style="margin:0;">${cabeza[1]}</p></div>
<div style="padding:0 24px 28px;">
${publicado ? titulo("Lo que hemos visto") : titulo(graves.length === 1 ? "Corrige esto y guarda otra vez" : `Corrige estas ${graves.length} cosas y guarda otra vez`)}
${(publicado ? leves : graves).map(aviso).join("\n")}
${d.panel ? `<p style="margin:20px 0 0;"><a href="${esc(d.panel)}" style="display:inline-block;padding:13px 22px;border-radius:8px;background:${color};color:#ffffff;font-weight:bold;text-decoration:none;">Abrir mi panel</a></p>` : ""}
${!publicado && leves.length ? titulo("Ya que estás, mira también") + leves.map(aviso).join("\n") : ""}
${d.cambios.length ? `${titulo(publicado ? "Lo que has cambiado" : "Lo que habías cambiado")}<ul style="margin:0;padding-left:20px;">${d.cambios.slice(0, 10).map((c) => `<li style="margin:0 0 6px;"><b>${esc(c.campo)}</b><br>Antes: ${esc(c.antes)}<br>${publicado ? "Ahora" : "Tu cambio"}: ${esc(c.despues)}</li>`).join("")}${d.cambios.length > 10 ? `<li>Y ${d.cambios.length - 10} más.</li>` : ""}</ul>` : ""}
${adjuntos.length ? `<p style="margin:24px 0 0;">En las imágenes adjuntas tienes ${adjuntos.join(", y ")}.</p>` : ""}
<p style="margin:28px 0 0;padding-top:16px;border-top:1px solid #dde1e6;font-size:14px;color:#5b616b;">${publicado ? "¿Tienes dudas?" : "¿No sabes cómo arreglarlo?"} Responde a este correo y lo vemos.${d.marca?.nombre ? `<br>${esc(d.marca.nombre)}` : ""}</p>
</div></div></body></html>`;
}
