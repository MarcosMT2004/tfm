// Recalcula los informes de las pruebas al azar con la regla de realismo actual («» no es realista, como en el Cliente Torpe).
//   npx tsx src/cliente-torpe/recalcular-azar.ts resultados/ajat-mairie-azar-1 …
import { readFileSync } from "node:fs";
import { escribirInforme } from "./informe.js";
for (const dir of process.argv.slice(2)) {
  const d = JSON.parse(readFileSync(`${dir}/resultados.json`, "utf-8"));
  let n = 0;
  for (const r of d.resultados) if (r.cambio === "azar-vacio" && r.realista) { r.realista = false; n++; }
  escribirInforme(dir, d);
  console.log(dir, n, "cambiados");
}
