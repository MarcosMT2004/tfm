// Mejora 4 de la ronda 6 (2026-12-16): el informe del mes, sin abrir la app. Lo lanza el flujo
// plantillas/informe-mes.yml el día 1 de cada mes dentro de la web del cliente, con el token propio de la
// ejecución (solo lee el historial del Guardián de esa misma web: no hace falta ninguna clave nueva).
//
//   npx tsx src/app/informe-mes.ts --repo dueño/web --web ../web/.guardian.json [--mes 2026-12] [--url https://…] --pdf informe.pdf [--md informe.md] [--correo correo.html]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { historial } from "./github.js";
import { cifrasDelMes, informeMensual, nombreDelMes } from "./mensual.js";
import { correoDelInforme, textoDelCorreo } from "../guardian/correo.js";
import { saludDeLaWeb } from "./salud.js";
import { conNombre } from "../guardian/quien.js";
import { htmlDelInforme, mesAnterior, pdfDelInforme } from "./informe-pdf.js";

const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);

async function main() {
  const repo = arg("repo");
  const web = arg("web");
  if (!repo || !web) throw new Error("Uso: --repo dueño/web --web .guardian.json --pdf informe.pdf");
  const cfg = JSON.parse(readFileSync(web, "utf-8"));
  const mes = arg("mes") && /^\d{4}-\d{2}$/.test(arg("mes")!) ? arg("mes")! : mesAnterior(new Date());
  // 100 ejecuciones: un mes con mucho movimiento (el Guardián corre en cada guardado del panel)
  const pasos = await historial(repo, 100);
  const md = informeMensual(cfg.nombre, mes, pasos) + conNombre(await saludDeLaWeb(arg("url")), cfg.marca?.nombre);
  if (arg("md")) writeFileSync(arg("md")!, md);
  if (arg("correo")) {
    const html = correoDelInforme({ web: cfg.nombre, mes: nombreDelMes(mes), cifras: cifrasDelMes(mes, pasos), marca: cfg.marca });
    writeFileSync(arg("correo")!, html);
    writeFileSync(arg("correo")!.replace(/\.html$/, "") + ".txt", textoDelCorreo(html));
  }
  const pdf = arg("pdf");
  if (pdf) await pdfDelInforme(htmlDelInforme(md, cfg.marca ?? {}, dirname(resolve(web)), cifrasDelMes(mes, pasos)), pdf);
  console.log(md);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
