// Examen de una web cualquiera (ronda 8, función 6). Solo la visita: no necesita su código ni cambia nada.
//
//   npm run examen -- --url https://ejemplo.es [--carpeta resultados/examenes/ejemplo.es] [--marca "Nombre"] [--color "#00463c"]
//
// Deja examen.json (para la app), movil.jpg y examen.pdf.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pdfDelInforme } from "../app/informe-pdf.js";
import { guardarElPrimero } from "./antes-despues.js";
import { conHistorial } from "./comparar.js";
import { htmlDelExamen } from "./informe.js";
import { puntuar } from "./puntuar.js";
import { visitar } from "./visitar.js";

const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);

async function main() {
  const url = arg("url");
  if (!url) throw new Error("Falta la dirección: --url https://ejemplo.es");
  const host = new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, "");
  const carpeta = arg("carpeta") ?? join("resultados", "examenes", host);
  mkdirSync(carpeta, { recursive: true });
  guardarElPrimero(carpeta); // para el «antes y después»
  const foto = join(carpeta, "movil.jpg");
  const v = await visitar(url, { fotos: { movil: foto }, decir: console.log });
  const e = puntuar(v);
  const archivo = join(carpeta, "examen.json");
  const historial = conHistorial(existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf-8")) : undefined, e);
  writeFileSync(archivo, JSON.stringify({ ...e, visita: v, historial }, null, 2));
  console.log("Preparando el PDF");
  await pdfDelInforme(htmlDelExamen(e, { nombre: arg("marca"), color: arg("color") }, foto), join(carpeta, "examen.pdf"), { top: "0", bottom: "0", left: "0", right: "0" });
  console.log(`Nota: ${e.nota} de 100. ${e.hallazgos.length === 1 ? "1 cosa" : `${e.hallazgos.length} cosas`} que mejorar en ${e.paginas === 1 ? "1 página" : `${e.paginas} páginas`}.`);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
