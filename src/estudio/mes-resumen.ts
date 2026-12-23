// El mes simulado, en una tabla: las cuentas de mes-cuentas.ts y, además, lo que contarían de ese mismo mes la app
// (bandeja «lo que te toca») y el informe mensual que recibe el cliente, para ver si las cifras son las que son.
//   npx tsx src/estudio/mes-resumen.ts [--salida resultados/mes]      (después de pasar mes.ts)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pendientes } from "../app/bandeja.js";
import type { EstadoWeb } from "../app/estado.js";
import type { Paso } from "../app/github.js";
import { arreglos, cifrasDelMes, informeMensual } from "../app/mensual.js";
import { contarMes, type Revision } from "./mes-cuentas.js";

const salida = resolve(process.argv.includes("--salida") ? process.argv[process.argv.indexOf("--salida") + 1] : "resultados/mes");
const FILAS: [string, (r: Revision[], ps: Paso[]) => string | number][] = [
  ["Veces que guarda el cliente", (r) => contarMes(r).guardados],
  ["Revisiones del Guardián (con arreglos, «Deshacer» y vistos buenos)", (r) => contarMes(r).revisiones],
  ["Cambios que rompen la web, frenados", (r) => `${contarMes(r).rompenFrenados} de ${contarMes(r).rompen}`],
  ["Despistes de los que avisa (o que frena)", (r) => `${contarMes(r).despistesVistos} de ${contarMes(r).despistes}`],
  ["Cambios buenos publicados al momento", (r) => `${contarMes(r).buenosPublicadosAlMomento} de ${contarMes(r).buenos}`],
  ["Cambios buenos con un aviso nuevo (aviso sin motivo)", (r) => contarMes(r).buenosConAviso],
  ["Cambios buenos frenados sin nada malo pendiente", (r) => contarMes(r).buenosFrenadosSinMotivo],
  ["Cambios que no rompían nada, parados por uno malo de antes", (r) => contarMes(r).arrastrados],
  ["Correos al cliente", (r) => contarMes(r).correos],
  ["Correos que repiten el mismo problema que el anterior", (r) => contarMes(r).correosRepetidos],
  ["Vistos buenos que da Marcos", (r) => contarMes(r).vistosBuenos],
  ["Lo que más tarda en verse un cambio bueno (horas)", (r) => Math.round(contarMes(r).horasMax * 10) / 10],
  ["Cambios buenos que se pierden al deshacer", (r) => contarMes(r).perdidos.join(", ") || 0],
  ["Cambios buenos que nunca llegan a la web", (r) => contarMes(r).sinPublicar.join(", ") || 0],
  ["Problemas distintos que se frenaron", (r) => new Set(r.filter((x) => x.accion === "guardar" && x.pendientes.includes(x.sesion)).map((x) => x.sesion)).size],
  ["…y los que dice el informe del mes", (_, ps) => cifrasDelMes("2026-11", ps).find((c) => /frenad/.test(c.que))?.n ?? 0],
  ["Líneas en «Lo que se frenó» del informe", (_, ps) => arreglos(ps).length],
  ["Avisos «ha tropezado N veces con lo mismo» en la app", (_, ps) => tropiezos(ps).length],
];

function tropiezos(pasos: Paso[]): string[] {
  const web = { id: "meson", nombre: "Mesón La Encina", tipo: "cliente", repo: "yo/meson" } as const;
  const repo = { repo: "yo/meson", url: "", privado: true, ramaPrincipal: "contenido", guardianInstalado: true, ramaContenido: true };
  const estado: EstadoWeb = { web, repo, pasos: [...pasos].reverse(), reglas: 0, instalar: false, frase: "", detalle: "", tono: "bien", alDia: true };
  return pendientes([estado]).map((p) => p.que).filter((q) => /tropezado/.test(q));
}

const clientes = ["atento", "boton", "despistado"].filter((c) => existsSync(join(salida, `${c}.json`)));
const datos = clientes.map((c) => {
  const rs: Revision[] = JSON.parse(readFileSync(join(salida, `${c}.json`), "utf-8"));
  // cada revisión, como la lee la app de GitHub
  const pasos = rs.map((r, i): Paso => {
    const resultado = JSON.parse(readFileSync(resolve("resultados/tmp/mes", c, `${String(i + 1).padStart(2, "0")}-${r.sesion}.json`), "utf-8"));
    return { id: i + 1, url: "", fecha: `${r.dia}:00Z`, rama: "contenido", titulo: r.que, autor: "Rosa", estado: r.veredicto as Paso["estado"], resultado };
  });
  writeFileSync(resolve("resultados/tmp/mes", `informe-${c}.md`), informeMensual("Mesón La Encina", "2026-11", pasos));
  return { rs, pasos };
});
const tabla = [`| | ${clientes.join(" | ")} |`, `|---|${clientes.map(() => "---|").join("")}`, ...FILAS.map(([que, f]) => `| ${que} | ${datos.map((d) => f(d.rs, d.pasos)).join(" | ")} |`)];
console.log(tabla.join("\n"));
for (const [i, d] of datos.entries()) console.log(`\n${clientes[i]}\n${tropiezos(d.pasos).map((t) => `- ${t}`).join("\n")}`);
writeFileSync(join(salida, "tabla.md"), tabla.join("\n") + "\n");
