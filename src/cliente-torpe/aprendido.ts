// Pieza 3 del TFM: aprender de los fallos reales. Cuando el Guardián frena un cambio de un cliente, el
// valor exacto que guardó se apunta aquí (datos/aprendido.json). Después, el Cliente Torpe lo prueba en
// TODOS los campos del mismo tipo de TODAS las webs: lo que rompió una web se busca en las demás.
//
//   npx tsx src/cliente-torpe/aprendido.ts resultado.json [más resultado.json…]   → los añade
//   npm run torpe -- … --aprendido                                               → los prueba
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Resultado } from "../guardian/resultado.js";
import { cambiarDatos, Mutacion, panelLoDeja } from "./mutaciones.js";
import { Campo, rutaTexto } from "./panel.js";

export interface Aprendido {
  tipo: string; // tipo de campo del panel: string, number, image…
  valor: unknown;
  motivo: string; // por qué se frenó, en palabras normales
  web: string;
  fecha: string;
}

const ARCHIVO = "datos/aprendido.json";

export function leerAprendido(archivo = ARCHIVO): Aprendido[] {
  return existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf-8")).casos : [];
}

const clave = (a: { tipo: string; valor: unknown }) => `${a.tipo}|${JSON.stringify(a.valor)}`;

/** Añade los casos de un resultado del Guardián. Devuelve cuántos son nuevos. */
export function aprender(r: Resultado, archivo = ARCHIVO): number {
  const casos = leerAprendido(archivo);
  const vistos = new Set(casos.map(clave));
  let nuevos = 0;
  for (const c of r.casos ?? []) {
    const a: Aprendido = { tipo: c.tipo, valor: c.valor, motivo: c.motivo, web: r.web, fecha: r.fecha };
    if (vistos.has(clave(a))) continue;
    vistos.add(clave(a));
    casos.push(a);
    nuevos++;
  }
  if (nuevos) writeFileSync(archivo, JSON.stringify({ casos }, null, 2) + "\n");
  return nuevos;
}

/** Un cambio raro por cada caso aprendido y cada campo del mismo tipo. */
export function mutacionesAprendidas(campos: Campo[], casos: Aprendido[]): Mutacion[] {
  const salida: Mutacion[] = [];
  casos.forEach((a, n) => {
    for (const c of campos) {
      if (c.def.type !== a.tipo || c.def.list) continue;
      const campo = rutaTexto(c);
      const cambio = `aprendido-${n + 1}`;
      salida.push({
        id: `${campo} · ${cambio}`,
        campo,
        tipoCampo: c.def.type,
        cambio,
        explicacion: `pone lo que frenó el Guardián en ${a.web}: ${JSON.stringify(a.valor).slice(0, 60)}`,
        realista: panelLoDeja(c, a.valor),
        aplicar: (carpeta) => cambiarDatos(carpeta, c.archivo, c.formato, c.ruta, () => a.valor),
      });
    }
  });
  return salida;
}

if (process.argv[1]?.endsWith("aprendido.ts")) {
  let total = 0;
  for (const f of process.argv.slice(2)) total += aprender(JSON.parse(readFileSync(f, "utf-8")));
  console.log(`${total} casos nuevos. Ahora hay ${leerAprendido().length} en ${ARCHIVO}.`);
}
