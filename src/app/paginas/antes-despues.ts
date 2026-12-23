// Pantalla «Antes y después» (ronda 17): la hoja en PDF que se le da al cliente cuando se ha arreglado su web.
// El «antes» es el primer examen que se le hizo, que se guarda solo (src/examen/antes-despues.ts). Si la web vieja
// tenía otra dirección, se elige su examen.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compararAntes, guardarElPrimero, htmlDelAntes } from "../../examen/antes-despues.js";
import type { ExamenGuardado } from "../../examen/comparar.js";
import { pdfDelInforme } from "../informe-pdf.js";
import { crudo, fecha, html } from "../vista.js";
import { campoFirma, firma, guardarFirma } from "./firma.js";
import { carpetaExamen, EXAMENES, leerExamen } from "./examinar.js";
import { pantalla } from "./comun.js";

const leer = (host: string, f: string) => (existsSync(join(carpetaExamen(host), f)) ? readFileSync(join(carpetaExamen(host), f), "utf-8") : undefined);

/** Lo que se compara: con su propio primer examen o, si se elige, con el de otra dirección (la web vieja). */
function pareja(host: string, otra?: string): { antes: ExamenGuardado; ahora: ExamenGuardado; fotoAntes: string } | undefined {
  const ahora = leerExamen(host);
  if (!ahora) return undefined;
  if (otra && otra !== host) {
    const vieja = leerExamen(otra);
    return vieja && { antes: vieja, ahora, fotoAntes: join(carpetaExamen(otra), "movil.jpg") };
  }
  const antes = leer(host, "antes.json");
  return antes ? { antes: JSON.parse(antes), ahora, fotoAntes: join(carpetaExamen(host), "antes.jpg") } : undefined;
}

export const hayAntes = (host: string) => !!pareja(host);
const otrasWebs = (host: string) => (existsSync(EXAMENES) ? readdirSync(EXAMENES) : []).filter((h) => h !== host && leerExamen(h));

/** La hoja en HTML: es lo que enseña la vista previa y lo que se pasa a PDF. */
export function hojaAntes(host: string, v: Record<string, string>): string | undefined {
  const p = pareja(host, v.otra);
  return p && htmlDelAntes(compararAntes(p.antes.visita, p.ahora.visita), { nombre: v.marca ?? firma().marca, color: v.color ?? firma().color }, { hecho: v.hecho ?? leer(host, "hecho.txt"), queda: v.queda === "si", fotos: { antes: p.fotoAntes, ahora: join(carpetaExamen(host), "movil.jpg") } });
}

export async function pdfAntes(host: string, v: Record<string, string>): Promise<{ datos: Buffer; nombre: string } | undefined> {
  const hoja = hojaAntes(host, v);
  if (!hoja) return undefined;
  guardarFirma(v);
  writeFileSync(join(carpetaExamen(host), "hecho.txt"), (v.hecho ?? "").slice(0, 2000)); // para no escribirlo dos veces
  const f = join(carpetaExamen(host), "antes-despues.pdf");
  await pdfDelInforme(hoja, f, { top: "0", bottom: "0", left: "0", right: "0" });
  return { datos: readFileSync(f), nombre: `antes-y-despues-${host}.pdf` };
}

/** Empieza otro trabajo con la misma web: el examen de hoy pasa a ser el «antes». */
export function empezarDeNuevo(host: string): void {
  if (!leerExamen(host)) return;
  for (const f of ["antes.json", "antes.jpg", "hecho.txt"]) rmSync(join(carpetaExamen(host), f), { force: true });
  guardarElPrimero(carpetaExamen(host));
}

export function paginaAntes(host: string, v: Record<string, string>): string | undefined {
  if (!leerExamen(host)) return undefined;
  const otras = otrasWebs(host);
  const p = pareja(host, v.otra);
  const elegir = otras.length
    ? html`<div class="campo"><label for="otra">Comparar con</label><select id="otra" name="otra" data-recarga><option value="">${hayAntes(host) ? "Esta misma web, la primera vez que se miró" : "Elige la web vieja"}</option>${otras.map((h) => html`<option value="${h}"${crudo(h === v.otra ? " selected" : "")}>${h}</option>`)}</select><div class="ayuda">Si su web vieja tenía otra dirección, examínala y elígela aquí.</div></div>`
    : "";
  const base = `/herramientas/examen/${host}/antes`;
  if (!p)
    return pantalla("Antes y después", host, html`<section class="bloque"><h2>Todavía no hay un «antes»</h2><p>Cuando hayas arreglado la web, examínala otra vez: el examen que tienes ahora queda guardado como «antes».</p>${elegir ? html`<form method="get" action="${base}" data-vista="${base}/vista">${elegir}</form>` : ""}<p><a class="boton boton-principal" href="/herramientas/examen/${host}">Volver al examen</a></p></section>`);
  const c = compararAntes(p.antes.visita, p.ahora.visita);
  const f = firma();
  const hecho = v.hecho ?? leer(host, "hecho.txt") ?? "";
  const queda = Object.keys(v).length ? v.queda === "si" : true;
  const consulta = new URLSearchParams({ otra: v.otra ?? "", hecho, marca: v.marca ?? f.marca, color: v.color ?? f.color, ...(queda ? { queda: "si" } : {}) });
  return pantalla(
    "Antes y después",
    `${host}: del ${fecha(p.antes.fecha, false)} al ${fecha(p.ahora.fecha, false)}. Una hoja para enseñarle al cliente lo que ha ganado.`,
    html`${c.ahora.nota <= c.antes.nota ? html`<p class="error" role="status">Hoy no saca más nota que antes (${c.antes.nota} y ${c.ahora.nota}). Mira qué queda por arreglar antes de enseñársela.</p>` : ""}
    <div class="dos-columnas carta-pantalla">
      <form class="formulario" method="get" action="${base}" data-vista="${base}/vista">
        ${elegir}
        <div class="campo"><label for="hecho">Qué has hecho <span class="opcional">(una cosa por línea)</span></label><textarea id="hecho" name="hecho" rows="5" maxlength="2000" placeholder="Fotos nuevas de la carta">${hecho}</textarea><div class="ayuda">Lo que se nota al mirar la web ya sale solo. Aquí va lo demás.</div></div>
        <label class="casilla"><input type="checkbox" name="queda" value="si"${crudo(queda ? " checked" : "")}><span>Decir también lo que queda<small>${c.queda.length ? `Ahora mismo, ${c.queda.length === 1 ? "1 cosa" : `${c.queda.length} cosas`}. Da confianza y puede ser el próximo trabajo.` : "Ahora mismo no queda nada."}</small></span></label>
        ${campoFirma("Quién lo firma", { ...f, ...v })}
        <div><button class="boton boton-principal" type="submit" formaction="${base}/antes-y-despues.pdf" data-descarga>Descargar el PDF</button></div>
      </form>
      <div class="hoja-previa"><iframe title="Vista previa" src="${base}/vista?${consulta.toString()}" sandbox></iframe></div>
    </div>
    <details class="plegado"><summary>Empezar otro trabajo con esta web</summary><form method="post" action="${base}/empezar"><p class="nota">El examen de hoy pasa a ser el «antes». El de ${fecha(p.antes.fecha, false)} se borra de este ordenador.</p><button class="boton" type="submit">Usar el de hoy como «antes»</button></form></details>`,
  );
}
