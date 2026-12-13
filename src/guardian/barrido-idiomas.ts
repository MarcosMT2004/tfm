// Caso de idiomas con una web real (ronda 3, idea 7; 2026-12-13). Barrido: cada texto del alemán con un dato (hora, fecha, número) se cambia (1) solo en alemán y (2) en los
// dos idiomas igual. Cuenta avisos: (1) tendría que avisar si el inglés tenía ese dato; (2) nunca.
import { cpSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { diferencias } from "./cambios.js";
import { avisosDeIdiomas, datosClave, gemelosDelPanel } from "./idiomas.js";
import { leerDatos } from "../cliente-torpe/datos.js";
//
//   npx tsx src/guardian/barrido-idiomas.ts <copia de la web> <archivo alemán> <archivo inglés> [bloque del inglés]
//   (con la web del congreso: webs-de-prueba/trk26 src/_data/site.json src/en/en.json site)
// Solo lee la copia y escribe en una carpeta temporal: no ejecuta nada de la web.
import { tmpdir } from "node:os";
const [A, DE, EN, BLOQUE] = process.argv.slice(2);
const B = join(tmpdir(), "barrido-idiomas");
const de = JSON.parse(readFileSync(join(A, DE), "utf-8"));
const en = JSON.parse(readFileSync(join(A, EN), "utf-8"));
const enDe = (o: any) => (BLOQUE ? o[BLOQUE] : o);
const hojas: (string | number)[][] = [];
const walk = (x: any, r: (string | number)[]) => { if (typeof x === "string") { if (datosClave(x).length) hojas.push(r); } else if (x && typeof x === "object") for (const k of Object.keys(x)) walk(x[k], [...r, Array.isArray(x) ? Number(k) : k]); };
walk(de, []);
const get = (o: any, r: (string | number)[]) => r.reduce((x, k) => x?.[k], o);
const set = (o: any, r: (string | number)[], v: any) => { const p = get(o, r.slice(0, -1)); if (p) p[r[r.length - 1]] = v; };
let soloDe = 0, avisaSoloDe = 0, enTeniaDato = 0, falsas = 0;
const leer = (f: string) => leerDatos(join(B, f), "json");
for (const r of hojas) {
  const v = get(de, r) as string;
  const dato = datosClave(v)[0];
  const nuevo = v.replace(dato, /:/.test(dato) ? "23:59" : "9999");
  const vEn = get(enDe(en), r);
  const tiene = typeof vEn === "string" && datosClave(vEn).includes(dato);
  for (const ambos of [false, true]) {
    rmSync(B, { recursive: true, force: true }); cpSync(A, B, { recursive: true });
    const d2 = structuredClone(de); set(d2, r, nuevo); writeFileSync(join(B, DE), JSON.stringify(d2));
    if (ambos) { const e2 = structuredClone(en); if (typeof vEn === "string") set(enDe(e2), r, vEn.replace(dato, /:/.test(dato) ? "23:59" : "9999")); writeFileSync(join(B, EN), JSON.stringify(e2)); }
    const dif = diferencias(A, B, ".pages.yml");
    const n = avisosDeIdiomas(dif.cambios.filter((c) => c.archivo === DE), dif.archivos.map((x) => x.archivo), leer, gemelosDelPanel(dif.archivos)).length;
    if (!ambos && tiene && !n) console.log("FALLA", r.join("."), JSON.stringify(v).slice(0,80), "→", JSON.stringify(nuevo).slice(0,80));
    if (!ambos) { soloDe++; if (tiene) enTeniaDato++; if (n) avisaSoloDe++; if (n && !tiene) falsas++; }
    else if (n) falsas++;
  }
}
console.log({ textosConDato: hojas.length, cambiadosSoloEnAleman: soloDe, enInglesSeguiaElDato: enTeniaDato, avisos: avisaSoloDe, falsasAlarmas: falsas });
