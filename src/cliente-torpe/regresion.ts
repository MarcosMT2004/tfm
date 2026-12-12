// Idea 3 de la ronda 4: repasar los cambios de Marcos. Cuando cambia el código de una web (no lo que
// escribe el cliente), se pasa otra vez el Cliente Torpe y se compara con la pasada anterior:
// qué campos se rompen ahora y antes no (la web aguanta menos), cuáles se han arreglado y cuáles ya no
// puede romper el cliente porque el panel nuevo no le deja.
//
//   npx tsx src/cliente-torpe/regresion.ts --antes resultados/<web> --despues resultados/<web-nueva> [--json salida.json]
//
// Se compara por campo y tipo de rotura, con todos los cambios raros (no solo los que deja guardar el
// panel): así se mide el código, aunque el panel haya cambiado entre las dos versiones.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Resumen } from "./informe.js";

export interface Diferencia {
  campo: string;
  rotura: string;
  cambio: string; // un cambio raro que lo provoca (ejemplo)
}

export interface Comparacion {
  antes: { fecha: string; rompen: number; rompenRealistas: number };
  despues: { fecha: string; rompen: number; rompenRealistas: number };
  nuevos: Diferencia[]; // se rompen ahora y antes no: la web aguanta menos
  arreglados: Diferencia[]; // antes se rompían y ahora no
  quitados: Diferencia[]; // el campo ya no está en la versión nueva
  ahoraLoImpideElPanel: Diferencia[]; // se sigue rompiendo, pero el panel nuevo ya no deja guardarlo
  siguen: number;
  /** Lo que la versión nueva ya rompe sin que el cliente toque nada (y la de antes no): lo más grave. */
  rotasSinTocar: { firma: string; detalle: string; arreglo?: string }[];
  /** false si las pasadas no probaron el mismo número de cambios raros: lo justo es repetir la de antes. */
  mismasPruebas: boolean;
}

/** Cada par (campo, rotura) que se rompe en una pasada, con un cambio de ejemplo; y los que el panel deja guardar. */
function roturas(r: Resumen): { todas: Map<string, Diferencia>; realistas: Set<string> } {
  const todas = new Map<string, Diferencia>();
  const realistas = new Set<string>();
  for (const c of r.causas)
    for (const campo of c.campos) {
      const k = `${campo}|${c.rotura}`;
      if (!todas.has(k)) todas.set(k, { campo, rotura: c.rotura, cambio: c.cambio });
      if (c.camposRealistas?.includes(campo)) realistas.add(k);
    }
  return { todas, realistas };
}

/** `camposDespues`: los campos que tiene la versión nueva (para no dar por arreglado un campo que ya no existe). */
type Rota = { firma: string; detalle: string; arreglo?: string };

/** `yaRotas`: lo que cada versión rompía sin tocar nada (de resultados.json). */
export function compararPasadas(antes: Resumen, despues: Resumen, camposDespues?: Set<string>, yaRotas?: { antes: Rota[]; despues: Rota[] }): Comparacion {
  const a = roturas(antes);
  const d = roturas(despues);
  const c: Comparacion = {
    antes: { fecha: antes.fecha, rompen: antes.rompen, rompenRealistas: antes.rompenRealistas },
    despues: { fecha: despues.fecha, rompen: despues.rompen, rompenRealistas: despues.rompenRealistas },
    nuevos: [], arreglados: [], quitados: [], ahoraLoImpideElPanel: [], siguen: 0,
    mismasPruebas: antes.probados === despues.probados,
    rotasSinTocar: (yaRotas?.despues ?? []).filter((r) => !yaRotas!.antes.some((x) => x.firma === r.firma)).map(({ firma, detalle, arreglo }) => ({ firma, detalle, arreglo })),
  };
  for (const [k, x] of d.todas) if (!a.todas.has(k)) c.nuevos.push(x);
  for (const [k, x] of a.todas) {
    if (!d.todas.has(k)) (camposDespues && !camposDespues.has(x.campo) ? c.quitados : c.arreglados).push(x);
    else {
      c.siguen++;
      if (a.realistas.has(k) && !d.realistas.has(k)) c.ahoraLoImpideElPanel.push(x);
    }
  }
  return c;
}

/** Lo que rompía la web sin tocar nada en una pasada (de resultados.json). */
export function rotasSinTocar(carpeta: string): Rota[] {
  const f = join(carpeta, "resultados.json");
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf-8")).yaRotas ?? []) : [];
}

/** Los campos que probó el Cliente Torpe en una pasada (de resultados.json, que solo está en este ordenador). */
export function camposProbados(carpeta: string): Set<string> | undefined {
  const f = join(carpeta, "resultados.json");
  if (!existsSync(f)) return undefined;
  return new Set((JSON.parse(readFileSync(f, "utf-8")).resultados as { campo: string }[]).map((r) => r.campo));
}

/** En palabras, para la app y para el informe. */
export function fraseComparacion(c: Comparacion): string {
  // si ya se rompe sola, lo demás importa menos (y se ve menos: lo que ya está roto no se cuenta otra vez)
  if (c.rotasSinTocar?.length) return `Desde el cambio, la web ya se rompe sin que el cliente toque nada (${c.rotasSinTocar.length} ${c.rotasSinTocar.length === 1 ? "fallo" : "fallos"}).`;
  if (!c.nuevos.length && !c.arreglados.length) return "La web aguanta lo mismo que antes del cambio.";
  const partes: string[] = [];
  if (c.nuevos.length) partes.push(`${c.nuevos.length} ${c.nuevos.length === 1 ? "campo se rompe" : "campos se rompen"} ahora y antes no`);
  if (c.arreglados.length) partes.push(`${c.arreglados.length} ${c.arreglados.length === 1 ? "ya no se rompe" : "ya no se rompen"}`);
  return `Desde el cambio, ${partes.join(" y ")}.`;
}

function arg(n: string) {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

if (process.argv[1]?.endsWith("regresion.ts")) {
  const antes = arg("antes")!;
  const despues = arg("despues")!;
  const leer = (d: string): Resumen => JSON.parse(readFileSync(join(d, "resumen.json"), "utf-8"));
  const c = compararPasadas(leer(antes), leer(despues), camposProbados(despues), { antes: rotasSinTocar(antes), despues: rotasSinTocar(despues) });
  console.log(fraseComparacion(c));
  for (const r of c.rotasSinTocar) console.log(`  rota sin tocar nada: ${r.firma}${r.arreglo ? ` (${r.arreglo})` : ""}`);
  if (!c.mismasPruebas) console.log(`  Ojo: antes se probaron ${leer(antes).probados} cambios raros y ahora ${leer(despues).probados}; para comparar bien, repite las dos con la misma versión.`);
  for (const x of c.nuevos) console.log(`  nuevo: ${x.campo} (${x.rotura}, con ${x.cambio})`);
  for (const x of c.arreglados) console.log(`  arreglado: ${x.campo} (${x.rotura})`);
  if (c.ahoraLoImpideElPanel.length) console.log(`  ${c.ahoraLoImpideElPanel.length} siguen rompiendo la web, pero el panel nuevo ya no deja guardarlos`);
  const salida = arg("json");
  if (salida) {
    mkdirSync(dirname(salida), { recursive: true });
    writeFileSync(salida, JSON.stringify(c, null, 2) + "\n");
  }
}
