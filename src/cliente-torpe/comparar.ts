// Compara el Cliente Torpe con las pruebas al azar de la misma web (resultados/<web>/resumen.json frente a
// resultados/<web>-azar-*/resumen.json). Lo usan azar.ts, la pantalla «Cifras» de la app y
//   npx tsx src/cliente-torpe/comparar.ts resultados/federacion-kit
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import type { Resumen } from "./informe.js";

export interface Comparacion {
  web: string;
  pruebas: number;
  pruebasAzar: number;
  semillas: number;
  torpe: Cifras;
  azar: Cifras; // media de las semillas
  /** pares (campo · rotura) realistas que encontró el azar y no el Cliente Torpe, en alguna semilla */
  soloAzar: string[];
  exacto: boolean; // false si algún resumen no separa los campos realistas
}

export interface Cifras {
  realistas: number;
  rompenRealistas: number;
  pares: number; // pares distintos campo + rotura, con cambios realistas
  causas: number; // tipo de campo + rotura, realistas
  graves: number; // pares realistas que dejan la web sin publicar o rota
}

const GRAVES = new Set(["no-publica", "frenado", "despliegue", "ejecuta-codigo", "recurso-roto", "no-carga"]);

function pares(r: Resumen): Set<string> {
  return new Set(r.causas.flatMap((c) => (c.camposRealistas ?? []).map((campo) => `${campo} · ${c.rotura}`)));
}

function cifras(r: Resumen): Cifras {
  const p = pares(r);
  return {
    realistas: r.realistas,
    rompenRealistas: r.rompenRealistas,
    pares: p.size,
    causas: new Set(r.causas.filter((c) => c.realista).map((c) => `${c.tipoCampo}|${c.rotura}`)).size,
    graves: [...p].filter((x) => GRAVES.has(x.split(" · ").pop()!)).length,
  };
}

export function comparar(carpeta: string, contra: "azar" | "azartipos" = "azar"): Comparacion | undefined {
  const base = join(carpeta, "resumen.json");
  if (!existsSync(base)) return undefined;
  const ref: Resumen = JSON.parse(readFileSync(base, "utf-8"));
  const padre = dirname(carpeta);
  const azares: Resumen[] = readdirSync(padre)
    .filter((d) => d.startsWith(`${basename(carpeta)}-${contra}-`) && existsSync(join(padre, d, "resumen.json")))
    .map((d) => JSON.parse(readFileSync(join(padre, d, "resumen.json"), "utf-8")));
  if (!azares.length) return undefined;
  const media = (f: (c: Cifras) => number) => Math.round((azares.reduce((s, a) => s + f(cifras(a)), 0) / azares.length) * 10) / 10;
  const torpe = pares(ref);
  const exacto = [ref, ...azares].every((r) => r.causas.every((c) => c.camposRealistas));
  return {
    web: ref.web,
    pruebas: ref.probados,
    pruebasAzar: azares[0].probados,
    semillas: azares.length,
    torpe: cifras(ref),
    azar: { realistas: media((c) => c.realistas), rompenRealistas: media((c) => c.rompenRealistas), pares: media((c) => c.pares), causas: media((c) => c.causas), graves: media((c) => c.graves) },
    soloAzar: [...new Set(azares.flatMap((a) => [...pares(a)].filter((x) => !torpe.has(x))))],
    exacto,
  };
}

export function comparacionMarkdown(c: Comparacion): string {
  const l = [`# Cliente Torpe frente a cambios al azar · ${c.web}`, "", `- ${c.pruebas} pruebas del Cliente Torpe y ${c.pruebasAzar} de cada azar; al azar, media de ${c.semillas} semillas.`, ""];
  l.push("| | Cliente Torpe | Al azar (media) |", "|---|---|---|");
  l.push(`| Cambios realistas (el panel los deja guardar) | ${c.torpe.realistas} | ${c.azar.realistas} |`);
  l.push(`| De ellos rompen algo | ${c.torpe.rompenRealistas} | ${c.azar.rompenRealistas} |`);
  l.push(`| Fallos distintos (campo + qué se rompe) | ${c.torpe.pares} | ${c.azar.pares} |`);
  l.push(`| … de ellos graves | ${c.torpe.graves} | ${c.azar.graves} |`);
  l.push(`| Causas distintas (tipo de campo + qué se rompe) | ${c.torpe.causas} | ${c.azar.causas} |`);
  l.push("", `- Lo que solo encontró el azar: ${c.soloAzar.length ? c.soloAzar.join("; ") : "nada"}.`);
  if (!c.exacto) l.push("- Ojo: algún resumen es anterior al 11-12-2026 y no separa los campos realistas; los pares no son exactos.");
  return l.join("\n") + "\n";
}

if (process.argv[1]?.endsWith("comparar.ts")) {
  const carpeta = process.argv[2];
  const c = comparar(carpeta);
  if (!c) {
    console.log("Faltan resultados: hace falta resumen.json del Cliente Torpe y al menos una carpeta -azar-.");
    process.exit(1);
  }
  const md = comparacionMarkdown(c);
  writeFileSync(join(carpeta, "comparacion-azar.md"), md);
  console.log(md);
}
