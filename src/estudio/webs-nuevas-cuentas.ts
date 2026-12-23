// Webs nuevas: las cuentas. Lee las filas que deja webs-nuevas.ts y dice, para cada parte, cuántos cambios malos
// ve y cuántas veces avisa sin motivo.
//
//   npx tsx src/estudio/webs-nuevas-cuentas.ts --de resultados/webs-nuevas/antes [--webs a,b,c] [--familias nueva]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { FilaNueva } from "./webs-nuevas.js";

type Parte = "nada" | "reglas" | "guardian" | "ambos";
export interface Cuenta extends Record<Parte, { vistos: number; sinMotivo: number }> {
  malos: number;
  normales: number;
  normalesQueRompen: number; // cambios normales con los que la web de verdad deja de generarse: ahí avisar es lo correcto
}

export function contar(todas: FilaNueva[]): Cuenta {
  const filas = todas.filter((f) => !f.panelDeHoy); // el panel de hoy ya no deja guardarlo: no puede pasar
  const malos = filas.filter((f) => f.malo);
  const normales = filas.filter((f) => !f.malo && !f.nada);
  const ve: Record<Parte, (f: FilaNueva) => boolean> = {
    nada: (f) => f.nada,
    reglas: (f) => f.nada || f.reglas,
    guardian: (f) => f.nada || f.guardian,
    ambos: (f) => f.nada || f.reglas || f.guardian,
  };
  const parte = (p: Parte) => ({ vistos: malos.filter(ve[p]).length, sinMotivo: normales.filter(ve[p]).length });
  return { malos: malos.length, normales: normales.length, normalesQueRompen: filas.filter((f) => !f.malo && f.nada).length, nada: parte("nada"), reglas: parte("reglas"), guardian: parte("guardian"), ambos: parte("ambos") };
}

export function leerFilas(dir: string, webs?: string[]): FilaNueva[] {
  return readdirSync(dir).filter((f) => f.endsWith(".json") && (!webs || webs.includes(f.replace(/\.json$/, "")))).sort().flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf-8")));
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("webs-nuevas-cuentas.ts")) {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const filas = leerFilas(arg("de")!, arg("webs")?.split(",")).filter((f) => !arg("familias") || arg("familias")!.split(",").includes(f.familia));
  const pct = (n: number, de: number) => `${n}/${de}${de ? ` (${Math.round((100 * n) / de)} %)` : ""}`;
  for (const [titulo, suyas] of [...["conocida", "nueva", "final", "otra", "cerrada"].map((x) => [`Familia «${x}»`, filas.filter((f) => f.familia === x)] as const), ["Todas", filas] as const]) {
    if (!suyas.length) continue;
    const c = contar(suyas);
    console.log(`\n${titulo} · ${new Set(suyas.map((f) => f.web)).size} webs, ${c.malos} malos y ${c.normales} normales${c.normalesQueRompen ? ` (y ${c.normalesQueRompen} normales con los que la web no se genera)` : ""}\n`);
    console.log("| Con qué | Malos vistos | Avisos sin motivo |\n|---|---|---|");
    for (const [n, p] of [["Nada", "nada"], ["Solo las reglas del panel", "reglas"], ["Solo el Guardián", "guardian"], ["Los dos", "ambos"]] as const) console.log(`| ${n} | ${pct(c[p].vistos, c.malos)} | ${pct(c[p].sinMotivo, c.normales)} |`);
  }
  const s = filas.filter((f) => f.segundos).map((f) => f.segundos).sort((a, b) => a - b);
  console.log(`\nSegundos por cambio: ${s[Math.floor(s.length / 2)]} de mediana`);
}
