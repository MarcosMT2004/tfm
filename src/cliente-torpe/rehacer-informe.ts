// Vuelve a escribir informe.md a partir de resultados.json (sin repetir las pruebas).
//   npx tsx src/cliente-torpe/rehacer-informe.ts resultados/federacion-kit [webs-de-prueba/federacion-kit]
// Si se da la copia de la web, también se recalcula qué cambios son realistas con las reglas actuales.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { escribirInforme } from "./informe.js";
import { leerPanel } from "./panel.js";
import { generarMutaciones } from "./mutaciones.js";

const [carpeta, copia] = process.argv.slice(2);
const datos = JSON.parse(readFileSync(join(carpeta, "resultados.json"), "utf-8"));
if (copia) {
  const realista = new Map(generarMutaciones(leerPanel(copia, ".pages.yml").campos).map((m) => [m.id, m.realista]));
  let cambiados = 0;
  for (const r of datos.resultados) {
    const v = realista.get(r.id);
    if (v !== undefined && v !== r.realista) { r.realista = v; cambiados++; }
  }
  writeFileSync(join(carpeta, "resultados.json"), JSON.stringify(datos, null, 2));
  console.log(`Realismo recalculado: ${cambiados} cambios.`);
}
escribirInforme(carpeta, datos);
console.log(`Rehecho ${join(carpeta, "informe.md")}`);
