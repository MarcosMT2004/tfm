// Mide el aviso de ortografía (ronda 7, idea 2) con el contenido real de una web:
//
//   npx tsx src/estudio/medir-ortografia.ts --web <carpeta con .pages.yml> [--web …]
//
// 1. Falsas alarmas: cada campo de texto se trata como si el cliente lo acabara de escribir, con el resto de la
//    web ya publicado. Sale lo que avisaría; hay que mirarlo a mano, porque alguna puede ser una falta de verdad.
// 2. Faltas que ve: a cada campo se le mete una falta de las de siempre (sin tilde, b por v, letra de menos,
//    dos letras bailadas) y se mira si la encuentra y si propone la palabra que había.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diferencias } from "../guardian/cambios.js";
import { avisosDeOrtografia, conoce } from "../guardian/ortografia.js";

const webs = process.argv.flatMap((a, i) => (a === "--web" ? [process.argv[i + 1]] : []));
const FALTAS: Record<string, (p: string) => string> = {
  "sin tilde": (p) => p.normalize("NFD").replace(/\u0301/g, "").normalize("NFC"),
  "b por v": (p) => p.replace(/[bv]/, (l) => (l === "b" ? "v" : "b")),
  "letra de menos": (p) => p.slice(0, 3) + p.slice(4),
  "letras bailadas": (p) => p.slice(0, 2) + p[3] + p[2] + p.slice(4),
};
for (const web of webs) {
  // comparada con una carpeta que tiene el panel vacío, todos los campos salen como nuevos
  const vacia = mkdtempSync(join(tmpdir(), "ortografia-"));
  writeFileSync(join(vacia, ".pages.yml"), "content: []\n");
  const campos = diferencias(vacia, web, ".pages.yml").cambios.filter((c) => typeof c.despues === "string" && ["string", "text", "rich-text"].includes(c.def?.type ?? ""));
  const textos = campos.map((c) => c.despues as string);
  let palabras = 0;
  const falsas: string[] = [];
  const vistas: Record<string, [number, number, number]> = {};
  const inicio = Date.now();
  campos.forEach((c, i) => {
    const resto = textos.filter((_, j) => j !== i).join("\n");
    palabras += (c.despues.match(/\p{L}+/gu) ?? []).length;
    for (const a of avisosDeOrtografia([{ ...c, antes: "" }], resto)) falsas.push(`${a.donde}: ${a.que}`);
    for (const [tipo, estropear] of Object.entries(FALTAS)) {
      const buena = (c.despues.match(/(?<![\p{L}\d/@.#_])\p{Ll}{6,}(?![\p{L}\d/@_])/gu) ?? []).find((p: string) => conoce(p) && estropear(p) !== p && !conoce(estropear(p)));
      if (!buena) continue;
      const mala = estropear(buena);
      const v = (vistas[tipo] ??= [0, 0, 0]);
      v[0]++;
      const aviso = avisosDeOrtografia([{ ...c, antes: "", despues: c.despues.replace(buena, mala) }], resto).find((a) => a.que.includes(`«${mala}»`));
      if (aviso) v[1]++;
      if (aviso?.que.includes(`«${mala}» (¿querías poner «${buena}»?)`)) v[2]++;
    }
  });
  console.log(`\n${web}: ${campos.length} campos, ${palabras} palabras, ${Date.now() - inicio} ms`);
  console.log(`Avisos sobre el contenido tal cual: ${falsas.length}`);
  for (const f of falsas) console.log(`  - ${f}`);
  for (const [t, [total, ve, acierta]] of Object.entries(vistas)) console.log(`  ${t}: ve ${ve} de ${total}; propone la palabra exacta en ${acierta}`);
}
