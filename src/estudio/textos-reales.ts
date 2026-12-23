// ¿Pararía el Guardián textos que ya están publicados y bien? Cada texto de las webs se le da como si el cliente
// acabara de escribirlo. Todo lo que diga es, casi seguro, un aviso de más: sirve para decidir qué puede frenar.
// Tarda segundos porque no genera ninguna web: solo mira las comprobaciones de texto.
//
//   npx tsx src/estudio/textos-reales.ts <carpeta de webs-de-prueba> [más carpetas] [--callado: solo la cuenta]
import { join } from "node:path";
import { leerDatos } from "../cliente-torpe/datos.js";
import { archivosDelPanel } from "../guardian/cambios.js";
import { avisosDeDespistes } from "../guardian/despistes.js";
import { avisosDeInvisibles } from "../guardian/invisibles.js";
import type { CampoPanel } from "../cliente-torpe/panel.js";

let textos = 0;
const dichos: { grave: boolean; web: string; donde: string; que: string }[] = [];
for (const web of process.argv.slice(2).filter((w) => !w.startsWith("--"))) {
  const carpeta = join("webs-de-prueba", web);
  const mirar = (datos: any, campos: CampoPanel[] | undefined, donde: string) => {
    for (const def of campos ?? []) {
      const etiqueta = `${donde} › ${def.name}`;
      for (const v of [datos?.[def.name]].flat()) {
        if (def.type === "object") mirar(v, def.fields, etiqueta);
        else if (typeof v === "string" && v.trim()) {
          textos++;
          const cambio = [{ etiqueta, antes: undefined, despues: v, def }];
          for (const a of [...avisosDeDespistes(cambio, ""), ...avisosDeInvisibles(cambio)]) dichos.push({ grave: a.grave, web, donde: etiqueta, que: a.que });
        }
      }
    }
  };
  for (const a of archivosDelPanel(carpeta, ".pages.yml")) for (const d of [leerDatos(join(carpeta, a.archivo), a.formato)].flat()) mirar(d, a.campos, a.archivo);
}
if (!process.argv.includes("--callado")) for (const d of dichos) console.log(`${d.grave ? "FRENA" : "avisa"} · ${d.web} · ${d.donde}: ${d.que}`);
console.log(`${textos} textos · frena ${dichos.filter((d) => d.grave).length} · avisa ${dichos.filter((d) => !d.grave).length}`);
