// Hace el PDF de la guía para el cliente. Las capturas salen de mapa.ts (--carpeta); si no hay, la guía lleva
// solo lo general.
//
//   npx tsx src/entrega/main.ts --nombre "Bar Pepe" --panel https://app.pagescms.org/… --carpeta datos/cache/entregas/bar-pepe [--web https://…] [--botones] [--marca "Marcos"] [--color "#00463c"] [--contacto "Escríbeme a…"]
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pdfDelInforme } from "../app/informe-pdf.js";
import { htmlDeLaGuia } from "./guia.js";

const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);

async function main() {
  const carpeta = arg("carpeta")!;
  const fichas = join(carpeta, "guia", "secciones.json");
  const html = htmlDeLaGuia({
    nombre: arg("nombre")!,
    panel: arg("panel")!,
    web: arg("web"),
    botones: process.argv.includes("--botones"),
    marca: { nombre: arg("marca"), color: arg("color") },
    contacto: arg("contacto"),
    carpeta: join(carpeta, "guia"),
    secciones: existsSync(fichas) ? JSON.parse(readFileSync(fichas, "utf-8")) : [],
  });
  await pdfDelInforme(html, join(carpeta, "guia.pdf"), { top: "0", bottom: "0", left: "0", right: "0" });
  console.log("Guía lista");
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
