// Ampliación 3: fallos que no salen con un cambio cada vez. El Cliente Torpe cambia un campo cada vez y
// solo en el primer elemento de cada lista. Aquí, con el panel propuesto (lo peor que ya deja guardar):
//   - PAREJAS: dos textos de la misma tarjeta (mismo bloque) a la vez, cada uno con lo peor que deja el
//     panel. Un título largo cabe solo, y una ficha larga también, pero ¿y los dos juntos?
//   - ÚLTIMO: el mismo cambio en el último elemento de cada lista en vez del primero (la última obra
//     puede ir en otra columna, con otro tamaño).
// Un fallo es NUEVO si la pareja rompe y ninguno de sus dos cambios sueltos rompe; o si el último rompe
// y el primero no.
//
//   npx tsx src/cliente-torpe/pares.ts --web webs/x.json --copia webs-de-prueba/x --panel resultados/x/reglas/pages.propuesto.yml [--nombre x]
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { leerConfig } from "./config.js";
import { Banco } from "./banco.js";
import { Campo, Ruta, rutaTexto } from "./panel.js";
import { cambiarDatos, panelLoDeja } from "./mutaciones.js";
import { leerDatos } from "./datos.js";
import { FRASE, LETRAS } from "./reglas.js";

const TEXTOS = ["string", "text"];

/** Lo peor que deja guardar el panel en un texto: todo el largo permitido, con las palabras más largas permitidas. */
export function peorPermitido(c: Campo): string | undefined {
  const d = c.def;
  if (!TEXTOS.includes(d.type) || d.list || (d as any).readonly) return undefined;
  const largo = d.options?.maxlength ?? 400;
  const re = typeof d.pattern === "string" ? d.pattern : (d.pattern as any)?.regex;
  const palabra = Number(re?.match(/\\S\{(\d+)\}/)?.[1] ?? 0) - 1; // «ninguna palabra de más de n letras»
  let v: string;
  if (palabra > 0) {
    const una = LETRAS.repeat(3).slice(0, palabra);
    v = Array.from({ length: Math.ceil(largo / (palabra + 1)) + 1 }, () => una).join(" ").slice(0, largo);
  } else v = FRASE.repeat(Math.ceil(largo / FRASE.length) + 1).slice(0, largo);
  if (v.endsWith(" ")) v = v.slice(0, -2) + " x"; // que no acabe en espacio, sin alargar la última palabra
  return panelLoDeja(c, v) ? v : undefined;
}

/** Parejas de textos que están en el mismo bloque (la misma tarjeta en la página). */
export function parejas(campos: Campo[]): [Campo, Campo][] {
  const grupos = new Map<string, Campo[]>();
  for (const c of campos) {
    if (!TEXTOS.includes(c.def.type) || c.def.list) continue;
    const k = `${c.archivo}|${JSON.stringify(c.ruta.slice(0, -1))}`;
    grupos.set(k, [...(grupos.get(k) ?? []), c]);
  }
  const salida: [Campo, Campo][] = [];
  for (const g of grupos.values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) salida.push([g[i], g[j]]);
  return salida;
}

/** La ruta del mismo campo en el último elemento de cada lista por la que pasa (o nada si es la misma). */
export function rutaDelUltimo(ruta: Ruta, datos: any): Ruta | undefined {
  const nueva: Ruta = [];
  let o = datos;
  for (const p of ruta) {
    const k = typeof p === "number" && Array.isArray(o) ? o.length - 1 : p;
    nueva.push(k);
    o = o?.[k];
  }
  return JSON.stringify(nueva) === JSON.stringify(ruta) ? undefined : nueva;
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const cfg = leerConfig(arg("web")!);
  const copia = resolve(arg("copia")!);
  const nombre = `${arg("nombre") ?? basename(copia)}-pares`;
  const inicio = Date.now();
  const banco = new Banco(cfg, copia, resolve("resultados/tmp", nombre), resolve(arg("panel")!));
  await banco.preparar();
  await banco.abrirTrabajos(4);
  const campos = banco.panel.campos.filter((c) => peorPermitido(c) !== undefined);
  const rompe = async (cambios: { c: Campo; ruta: Ruta }[]) => {
    const r = await banco.probar((carpeta) => {
      for (const { c, ruta } of cambios) cambiarDatos(carpeta, c.archivo, c.formato, ruta, () => peorPermitido(c));
    });
    return r.problemas;
  };

  // 1. Cada texto solo (lo que ya mide el Cliente Torpe, aquí con lo peor que deja el panel propuesto)
  const solos = new Map<string, number>();
  await Promise.all(campos.map(async (c) => solos.set(rutaTexto(c), (await rompe([{ c, ruta: c.ruta }])).length)));
  // 2. Parejas de la misma tarjeta
  const lista = parejas(campos);
  const pares = await Promise.all(lista.map(async ([a, b]) => ({ a: rutaTexto(a), b: rutaTexto(b), problemas: await rompe([{ c: a, ruta: a.ruta }, { c: b, ruta: b.ruta }]) })));
  // 3. El último elemento de cada lista
  const ultimos = (await Promise.all(campos.map(async (c) => {
    const ruta = rutaDelUltimo(c.ruta, leerDatos(join(banco.base, c.archivo), c.formato));
    return ruta ? { campo: rutaTexto(c), ultimo: rutaTexto({ archivo: c.archivo, ruta }), problemas: await rompe([{ c, ruta }]) } : undefined;
  }))).filter((x) => !!x);
  await banco.cerrar();

  const nuevosPares = pares.filter((p) => p.problemas.length && !solos.get(p.a) && !solos.get(p.b));
  const nuevosUltimos = ultimos.filter((u) => u!.problemas.length && !solos.get(u!.campo));
  const minutos = (Date.now() - inicio) / 60000;
  const md = [
    `# Parejas y últimos elementos · ${cfg.nombre}`,
    "",
    `Con el panel propuesto, cada texto con lo peor que deja guardar. ${minutos.toFixed(1)} min.`,
    "",
    `- Textos solos: **${campos.length}**, rompen ${[...solos.values()].filter(Boolean).length}`,
    `- Parejas de la misma tarjeta: **${pares.length}**, rompen ${pares.filter((p) => p.problemas.length).length}; **nuevas** (ningún texto solo rompía): **${nuevosPares.length}**`,
    `- Mismo cambio en el último elemento de la lista: **${ultimos.length}**, rompen ${ultimos.filter((u) => u!.problemas.length).length}; **nuevos** (en el primero no rompía): **${nuevosUltimos.length}**`,
    "",
    ...nuevosPares.map((p) => `- Pareja \`${p.a}\` + \`${p.b}\`: ${p.problemas.map((x) => x.firma).join("; ")}`),
    ...nuevosUltimos.map((u) => `- Último \`${u!.ultimo}\`: ${u!.problemas.map((x) => x.firma).join("; ")}`),
  ];
  const salida = resolve("resultados", nombre);
  mkdirSync(salida, { recursive: true });
  writeFileSync(join(salida, "informe.md"), md.join("\n") + "\n");
  writeFileSync(join(salida, "pares.json"), JSON.stringify({ web: cfg.nombre, minutos, solos: Object.fromEntries(solos), pares, ultimos }, null, 2));
  console.log(md.join("\n"));
}

if (process.argv[1]?.endsWith("pares.ts")) main().catch((e) => { console.error(e); process.exit(1); });
