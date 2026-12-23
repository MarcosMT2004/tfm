// Revisión semanal de las webs publicadas de Marcos (ronda 13). Solo mira, como un visitante.
//
//   npm run revision [-- --web tierra-llana]
//
// La app la lanza sola cada siete días a partir de la primera; el resultado se ve en Herramientas, Revisión semanal.
import { existsSync, readFileSync } from "node:fs";
import { diaAqui } from "../app/mensual.js";
import { leerWebs } from "../app/registro.js";
import { evaluar } from "./evaluar.js";
import { anterior, guardarRevision, revisables } from "./guardar.js";
import { mirar } from "./mirar.js";

async function main() {
  const id = process.argv.includes("--web") ? process.argv[process.argv.indexOf("--web") + 1] : undefined;
  const webs = revisables(leerWebs()).filter((w) => !id || w.id === id);
  if (!webs.length) throw new Error("No hay ninguna web tuya con dirección para revisar.");
  // las frases que no pueden faltar son las mismas de la vigilancia diaria
  const vigiladas: { url: string; frases?: string[] }[] = existsSync("vigilar.json") ? JSON.parse(readFileSync("vigilar.json", "utf-8")).webs : [];
  for (const w of webs) {
    console.log(`── ${w.nombre}`);
    const m = await mirar({ nombre: w.nombre, url: w.url, frases: vigiladas.find((v) => v.url === w.url)?.frases }, console.log);
    const r = evaluar(m, anterior(w.id, diaAqui(m.fecha)));
    guardarRevision(w.id, r);
    console.log(r.hallazgos.length ? r.hallazgos.map((h) => `   ${h.grave ? "✗" : "·"} ${h.que}`).join("\n") : "   Todo bien");
  }
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
