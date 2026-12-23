// El informe del mes para el cliente: en pantalla y en PDF.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { enClaro, estadoWeb, EstadoWeb } from "../estado.js";
import { historial, leerArchivo } from "../github.js";
import { htmlDelInforme, pdfDelInforme } from "../informe-pdf.js";
import { cifrasDelMes, diaAqui, informeMensual, nombreDelMes } from "../mensual.js";
import { configDe, Web } from "../registro.js";
import { saludDeLaWeb } from "../salud.js";
import { crudo, fallo, html, mayuscula } from "../vista.js";
import { ficha } from "./ficha.js";

/** El mes que se pide («2026-12») o, si no vale, el de hoy. */
const mesValido = (mes?: string) => (mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? mes : diaAqui(new Date()).slice(0, 7));

/** Mirar los enlaces, el candado y el dominio tarda unos segundos: se guarda diez minutos, para cambiar de mes al momento. */
const saludes = new Map<string, { hasta: number; texto: Promise<string> }>();

function saludReciente(web?: string): Promise<string> {
  const guardada = saludes.get(web ?? "");
  if (guardada && guardada.hasta > Date.now()) return guardada.texto;
  const texto = saludDeLaWeb(web);
  saludes.set(web ?? "", { hasta: Date.now() + 600_000, texto });
  return texto;
}

/**
 * La hoja del mes, con la marca de .guardian.json. Es la misma en pantalla y en el PDF.
 * La ficha solo trae los últimos 25 cambios: aquí se leen 100, como en el informe que se manda solo, para que un mes
 * con mucho movimiento (o uno anterior) salga entero.
 */
async function hojaDelMes(w: Web, e: EstadoWeb, mes: string): Promise<string> {
  const cfg = configDe(w);
  const carpeta = w.copia ?? (w.config ? dirname(w.config) : ".");
  // sin poder leer el historial no se hace: le diría al cliente «No has hecho cambios este mes»
  if (e.errorGitHub && !e.repo) throw new Error(e.errorGitHub);
  const pasos = w.repo && e.repo?.guardianInstalado ? await historial(w.repo, 100) : e.pasos;
  const md = informeMensual(w.nombre, mes, pasos) + (await saludReciente(w.url ?? e.repo?.web));
  // la marca de verdad es la que tiene la web en GitHub (se cambia en «Guardián»); la copia local puede ser vieja
  const enLaWeb = w.repo ? await leerArchivo(w.repo, ".guardian.json", "main").then((t) => JSON.parse(t ?? "{}").marca, () => undefined) : undefined;
  return htmlDelInforme(md, enLaWeb ?? cfg.marca ?? {}, carpeta, cifrasDelMes(mes, pasos));
}

/** Ronda 6, mejora 4: el informe del mes en PDF. */
export async function informeMensualPdf(w: Web, pedido?: string): Promise<{ datos: Buffer; nombre: string }> {
  const mes = mesValido(pedido);
  const temporal = mkdtempSync(join(tmpdir(), "informe-"));
  try {
    const salida = join(temporal, "informe.pdf");
    const hoja = await hojaDelMes(w, await estadoWeb(w), mes).catch((err) => {
      throw new Error(`No se ha podido leer el historial de la web: ${enClaro(err, w.repo)}`);
    });
    await pdfDelInforme(hoja, salida);
    return { datos: readFileSync(salida), nombre: `informe-${w.id}-${mes}.pdf` };
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

export async function mensualWeb(w: Web, pedido?: string): Promise<string> {
  const e = await estadoWeb(w);
  const mes = mesValido(pedido);
  // el informe se manda con el mes ya acabado: hace falta poder ir a los anteriores
  const hoy = mesValido();
  const meses = [0, 1, 2].map((n) => new Date(Date.UTC(Number(hoy.slice(0, 4)), Number(hoy.slice(5)) - 1 - n, 1)).toISOString().slice(0, 7));
  const hoja = await hojaDelMes(w, e, mes).catch((err) => err as Error);
  if (typeof hoja !== "string")
    return ficha(e, "historial", fallo("No se puede hacer el informe", `${mayuscula(enClaro(hoja, w.repo))}. Sin leer los cambios del mes, le diría al cliente cosas que no son.`, ["/token", "Revisar la conexión"], hoja.message), `Informe del mes · ${w.nombre}`);
  return ficha(
    e,
    "historial",
    html`
      <p class="subtitulo" style="margin-bottom:20px">Para mandárselo al cliente cuando acabe el mes. Sale de los cambios que ha hecho en su panel.</p>
      <div class="dos-columnas carta-pantalla">
        <div class="lado-mes">
          <ul class="meses">${meses.map((m) => html`<li><a href="/web/${w.id}/mensual?mes=${m}"${crudo(m === mes ? ' aria-current="page"' : "")}>${mayuscula(nombreDelMes(m))}${m === hoy ? html` <small>sin acabar</small>` : ""}</a></li>`)}</ul>
          <p><a class="boton boton-principal" href="/web/${w.id}/mensual.pdf?mes=${mes}">Descargar el PDF</a></p>
          <p class="nota">Con el flujo «Informe del mes» instalado en la web, el día 1 te llega solo por correo.</p>
          <p><a href="/web/${w.id}/historial">← Volver al historial</a></p>
        </div>
        <div class="hoja-previa hoja-mes"><iframe title="Informe de ${nombreDelMes(mes)}" srcdoc="${hoja}" sandbox></iframe></div>
      </div>`,
    `Informe del mes · ${w.nombre}`,
  );
}
