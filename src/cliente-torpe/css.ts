// Idea 2 (segunda ronda): CSS «a prueba de clientes». Se mira el estilo solo de lo que el cliente puede
// cambiar (los elementos del mapa de mapa.ts) y se avisa de lo que se sabe que rompe con contenido raro,
// con el arreglo de una línea. Tarda segundos y no hace falta probar cambios: se lee el estilo.
//   - palabra-larga: el texto no parte palabras; un correo o un enlace largo se saldrá de la pantalla
//   - una-linea: el texto no salta de línea (nowrap) y no se corta con «…»
//   - foto-deformada: la caja de la foto tiene forma fija y la foto no se recorta (object-fit)
//
//   npx tsx src/cliente-torpe/css.ts --mapa resultados/manual/<web>/mapa.json [--torpe resultados/<web>/resultados.json | --resumen …/resumen.json]
import { readFileSync, writeFileSync } from "node:fs";

/** El estilo calculado del elemento donde sale el campo (lo recoge mapa.ts en el navegador). */
export interface Estilo {
  tag: string;
  overflowWrap?: string;
  wordBreak?: string;
  whiteSpace?: string;
  textOverflow?: string;
  enFlex?: boolean; // está dentro de una fila flexible o una rejilla
  objectFit?: string;
  aspectRatio?: string;
  altoFijo?: boolean; // la altura de la foto la pone el CSS, no la foto
  anchoFijo?: boolean; // el ancho lo pone el CSS (por ejemplo, width: 100%)
  ratioFoto?: number; // ancho / alto de la foto de verdad
}

export interface Riesgo {
  tipo: "palabra-larga" | "una-linea" | "foto-deformada";
  que: string;
  arreglo: string;
}

export function riesgos(e: Estilo): Riesgo[] {
  const r: Riesgo[] = [];
  if (e.tag === "img") {
    // forma fija: el CSS manda el ancho y el alto, o una proporción que no es la de la propia foto
    // (si la proporción coincide con la foto, la ha escrito el generador a partir de ella: cambia con la foto)
    const m = e.aspectRatio?.match(/^([\d.]+)\s*\/\s*([\d.]+)$/);
    const proporcionAjena = !!m && (!e.ratioFoto || Math.abs(Number(m[1]) / Number(m[2]) - e.ratioFoto) / e.ratioFoto > 0.02);
    const formaFija = proporcionAjena || (!!e.altoFijo && !!e.anchoFijo);
    if (formaFija && (e.objectFit ?? "fill") === "fill")
      r.push({ tipo: "foto-deformada", que: "la caja de la foto tiene una forma fija: una foto con otra forma se verá estirada", arreglo: "object-fit: cover;" });
    return r;
  }
  const parte = e.wordBreak === "break-all" || e.wordBreak === "break-word" || e.overflowWrap === "anywhere" || (e.overflowWrap === "break-word" && !e.enFlex);
  if (!parte && e.whiteSpace !== "nowrap" && e.whiteSpace !== "pre")
    r.push({ tipo: "palabra-larga", que: "no parte las palabras largas: un correo o un enlace largo se saldrá de la pantalla en el móvil", arreglo: "overflow-wrap: anywhere;" });
  if ((e.whiteSpace === "nowrap" || e.whiteSpace === "pre") && e.textOverflow !== "ellipsis")
    r.push({ tipo: "una-linea", que: "no salta de línea: un texto largo se saldrá por la derecha", arreglo: "white-space: normal; (o text-overflow: ellipsis; overflow: hidden; para cortarlo con «…»)" });
  return r;
}

// ---------- Programa: comparar con lo que encontró el Cliente Torpe ----------
function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const mapa = JSON.parse(readFileSync(arg("mapa")!, "utf-8"));
  // campos en los que el Cliente Torpe vio un texto salirse de la pantalla
  const seSale = new Set<string>();
  if (arg("torpe")) for (const x of JSON.parse(readFileSync(arg("torpe")!, "utf-8")).resultados) if (x.problemas.some((p: any) => p.tipo === "se-sale")) seSale.add(x.campo);
  if (arg("resumen")) for (const c of JSON.parse(readFileSync(arg("resumen")!, "utf-8")).causas) if (c.rotura === "se-sale") c.campos.forEach((x: string) => seSale.add(x));
  const filas = mapa.mapa.filter((m: any) => m.estilo && m.estilo.tag !== "img" && ["string", "text"].includes(m.tipo)).map((m: any) => ({ campo: m.campo, riesgo: riesgos(m.estilo).some((r) => r.tipo !== "foto-deformada"), seSale: seSale.has(m.campo) }));
  const fotos = mapa.mapa.filter((m: any) => m.estilo?.tag === "img").map((m: any) => ({ campo: m.campo, riesgos: riesgos(m.estilo).map((r) => r.tipo) }));
  const t = (a: boolean, b: boolean) => filas.filter((f: any) => f.riesgo === a && f.seSale === b).length;
  const salida = {
    web: mapa.web,
    textosMirados: filas.length,
    avisaYSeSale: t(true, true), avisaYNoSeSale: t(true, false), callaYSeSale: t(false, true), callaYNoSeSale: t(false, false),
    seEscapan: filas.filter((f: any) => !f.riesgo && f.seSale).map((f: any) => f.campo),
    fotos: fotos.length, fotosEnRiesgo: fotos.filter((f: any) => f.riesgos.length).map((f: any) => f.campo),
  };
  console.log(JSON.stringify(salida, null, 1));
  if (arg("json")) writeFileSync(arg("json")!, JSON.stringify(salida, null, 2));
}

if (process.argv[1]?.endsWith("css.ts")) main();
