// Informe en palabras normales: qué fallos distintos han salido, con qué cambios y en qué campos.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { Problema } from "./detector.js";

export interface Resultado {
  id: string;
  campo: string;
  tipoCampo: string;
  cambio: string;
  explicacion: string;
  realista: boolean;
  problemas: Problema[];
  msGenerar: number;
  paginas?: string[];
}

interface Datos {
  web: string;
  copia: string;
  campos: number;
  minutos: number;
  yaRotas: Problema[];
  resultados: Resultado[];
}

export function escribirInforme(carpeta: string, d: Datos) {
  writeFileSync(join(carpeta, "resultados.json"), JSON.stringify(d, null, 2));
  const rompen = d.resultados.filter((r) => r.problemas.length);
  const porFirma = new Map<string, { tipo: string; casos: Resultado[]; detalle: string; arreglo?: string }>();
  for (const r of rompen)
    for (const p of r.problemas) {
      const f = porFirma.get(p.firma) ?? { tipo: p.tipo, casos: [], detalle: p.detalle, arreglo: p.arreglo };
      f.casos.push(r);
      porFirma.set(p.firma, f);
    }
  const firmas = [...porFirma.entries()].sort((a, b) => a[1].tipo.localeCompare(b[1].tipo) || b[1].casos.length - a[1].casos.length);
  const porTipo = new Map<string, number>();
  for (const [, f] of firmas) porTipo.set(f.tipo, (porTipo.get(f.tipo) ?? 0) + 1);

  const l: string[] = [];
  l.push(`# Cliente Torpe · ${d.web} · ${d.copia}`, "");
  l.push(`- Fecha: ${new Date().toISOString().slice(0, 16).replace("T", " ")} (UTC)`);
  l.push(`- Campos del panel probados: ${d.campos}`);
  l.push(`- Cambios raros probados: ${d.resultados.length} (${d.resultados.filter((r) => r.realista).length} realistas con Pages CMS)`);
  l.push(`- Cambios que rompen algo: **${rompen.length}** (${rompen.filter((r) => r.realista).length} realistas)`);
  l.push(`- Cambios que paran la publicación entera: **${rompen.filter((r) => r.problemas.some((p) => p.tipo === "no-publica")).length}**`);
  l.push(`- Fallos distintos (firmas): **${firmas.length}** → ${[...porTipo].map(([t, n]) => `${t}: ${n}`).join(", ")}`);
  // Agrupación «para personas»: misma clase de campo + mismo cambio + mismo tipo de rotura = un fallo.
  // Las firmas técnicas separan por línea de código; esto separa por lo que hizo el cliente.
  const causas = new Map<string, Set<string>>();
  for (const r of rompen)
    for (const p of r.problemas) {
      const k = `${r.tipoCampo} · ${r.cambio} → ${p.tipo}`;
      causas.set(k, (causas.get(k) ?? new Set()).add(r.campo));
    }
  l.push(`- Fallos distintos por causa (tipo de campo + cambio + tipo de rotura): **${causas.size}**`);
  l.push(`- Tiempo: ${d.minutos.toFixed(1)} min`, "");
  // Lo mismo, contando solo los cambios que el panel deja guardar (los que un cliente puede hacer de verdad)
  const realistas = new Map<string, { campos: Set<string>; ejemplo: Resultado; firma: string }>();
  for (const r of rompen.filter((x) => x.realista))
    for (const p of r.problemas) {
      const k = `${r.tipoCampo} · ${r.cambio} → ${p.tipo}`;
      const e = realistas.get(k) ?? { campos: new Set<string>(), ejemplo: r, firma: p.firma };
      e.campos.add(r.campo);
      realistas.set(k, e);
    }
  l.splice(l.length - 1, 0, `- De ellos, con cambios que el panel deja guardar (realistas): **${realistas.size}**`);
  l.push("## Fallos por causa, solo realistas", "", "| Tipo de campo · cambio → qué se rompe | Campos | Ejemplo | Firma |", "|---|---|---|---|");
  for (const [k, e] of [...realistas].sort((a, b) => b[1].campos.size - a[1].campos.size))
    l.push(`| ${k} | ${e.campos.size} | \`${e.ejemplo.id}\` | ${e.firma.replace(/\|/g, "/").slice(0, 120)} |`);
  l.push("");
  l.push("## Fallos por causa (todos)", "", "| Tipo de campo · cambio → qué se rompe | Campos afectados |", "|---|---|");
  for (const [k, cs] of [...causas].sort((a, b) => b[1].size - a[1].size)) l.push(`| ${k} | ${cs.size} |`);
  l.push("");
  if (d.yaRotas.length) {
    l.push("## Avisos que ya estaban sin tocar nada (no se cuentan)", "");
    for (const p of d.yaRotas) l.push(`- ${p.firma} (${p.detalle})`);
    l.push("");
  }
  l.push("## Fallos distintos", "");
  for (const [firma, f] of firmas) {
    const campos = [...new Set(f.casos.map((c) => c.campo))];
    const cambios = [...new Set(f.casos.map((c) => c.cambio))];
    l.push(`### ${firma}`, "");
    l.push(`- Lo provocan ${f.casos.length} cambios, en ${campos.length} campos. Tipos de cambio: ${cambios.join(", ")}.`);
    l.push(`- Ejemplo: \`${f.casos[0].id}\` (${f.casos[0].explicacion}). Detalle: ${f.detalle}`);
    if (f.arreglo) l.push(`- En el CSS: ${f.arreglo}.`);
    if (campos.length > 1) l.push(`- Campos: ${campos.slice(0, 12).map((c) => `\`${c}\``).join(", ")}${campos.length > 12 ? "…" : ""}`);
    l.push("");
  }
  l.push("## Límites que habría que poner en el panel (propuesta automática)", "");
  const porCampo = new Map<string, Resultado[]>();
  for (const r of rompen) porCampo.set(r.campo, [...(porCampo.get(r.campo) ?? []), r]);
  for (const [campo, rs] of porCampo) {
    const reglas = new Set<string>();
    for (const r of rs) reglas.add(regla(r));
    l.push(`- \`${campo}\`: ${[...reglas].join("; ")}`);
  }
  writeFileSync(join(carpeta, "informe.md"), l.join("\n") + "\n");
  writeFileSync(join(carpeta, "resumen.json"), JSON.stringify(resumen(d, rompen), null, 2));
}

/** Resumen corto para la app del Guardián (se sube al repositorio; resultados.json no, porque pesa). */
export interface Resumen {
  version: 1;
  web: string;
  copia: string;
  fecha: string;
  campos: number;
  probados: number;
  realistas: number;
  rompen: number;
  rompenRealistas: number;
  minutos: number;
  /** campos: todos los que dan esa causa; camposRealistas: solo con cambios que el panel deja guardar. */
  causas: { tipoCampo: string; cambio: string; rotura: string; realista: boolean; campos: string[]; camposRealistas?: string[]; ejemplo: string; detalle: string }[];
}

function resumen(d: Datos, rompen: Resultado[]): Resumen {
  const causas = new Map<string, Resumen["causas"][number]>();
  for (const r of rompen)
    for (const p of r.problemas) {
      const k = `${r.tipoCampo}|${r.cambio}|${p.tipo}`;
      const c = causas.get(k) ?? { tipoCampo: r.tipoCampo, cambio: r.cambio, rotura: p.tipo, realista: false, campos: [], camposRealistas: [], ejemplo: r.id, detalle: p.detalle };
      if (!c.campos.includes(r.campo)) c.campos.push(r.campo);
      if (r.realista && !c.camposRealistas!.includes(r.campo)) c.camposRealistas!.push(r.campo);
      if (r.realista && !c.realista) Object.assign(c, { realista: true, ejemplo: r.id, detalle: p.detalle });
      causas.set(k, c);
    }
  return {
    version: 1,
    web: d.web,
    copia: d.copia,
    fecha: new Date().toISOString(),
    campos: d.campos,
    probados: d.resultados.length,
    realistas: d.resultados.filter((r) => r.realista).length,
    rompen: rompen.length,
    rompenRealistas: rompen.filter((r) => r.realista).length,
    minutos: Math.round(d.minutos * 10) / 10,
    causas: [...causas.values()].sort((a, b) => Number(b.realista) - Number(a.realista) || b.campos.length - a.campos.length),
  };
}

function regla(r: Resultado): string {
  const m: Record<string, string> = {
    vaciar: r.tipoCampo === "image" ? "foto obligatoria" : "obligatorio",
    nulo: "obligatorio",
    "solo-espacios": "no aceptar solo espacios",
    numero: "guardar siempre como texto",
    larguisimo: "poner un máximo de letras",
    "palabra-sin-espacios": "cortar palabras largas o poner máximo de letras",
    "correo-largo": "cortar palabras largas o poner máximo de letras",
    "codigo-html": "no aceptar código HTML",
    "quitar-lista": "al menos 1 elemento",
    "lista-vacia": "al menos 1 elemento",
    "entrada-vacia": "no guardar elementos a medias",
    "una-sola": "al menos 2 elementos",
    sesenta: "poner un máximo de elementos",
    "foto-borrada": "no dejar borrar fotos en uso",
    "opcion-rara": "solo opciones de la lista",
    "valor-raro": "solo números",
    texto: "solo números",
  };
  if (r.cambio.startsWith("sube-")) return `no aceptar ${r.explicacion.replace(/^sube /, "")}`;
  return m[r.cambio] ?? r.cambio;
}
