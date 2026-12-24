// ¿Cuánto tarda en publicarse lo que guarda el cliente y cuántos minutos de GitHub gasta? Se repasan las horas a las que se
// guardó de verdad en webs con Pages CMS (resultados/tiempos/huecos.json: segundos entre un guardado y el siguiente) con el
// flujo de antes (esperar 3 minutos y revisar) y el de ahora (revisar y esperar solo si hay algo que decir). Es una cuenta,
// no una medida: lo que tarda cada parte se le da hecho.
//
//   npx tsx src/estudio/cola.ts [--revisar 60] [--publicar 20]
import { readFileSync } from "node:fs";
import { arg } from "../argumentos.js";

const ESPERA = 180;
const ARRANCAR = 10; // lo que tarda GitHub en dar una máquina

export interface Cola { tardan: number[]; minutos: number }

/** `horas`: cuándo guarda (segundos). `avisa(i)`: ¿se frena o lleva avisos al revisar hasta ese guardado? */
export function pasar(horas: number[], flujo: "antes" | "ahora", avisa: (i: number) => boolean, revisar = 60, publicar = 20): Cola {
  const tardan: number[] = [];
  let minutos = 0;
  let libre = 0; // GitHub hace las revisiones de una en una
  const gastar = (s: number) => (minutos += Math.ceil(s / 60)); // y cobra cada trabajo por minutos enteros
  for (let i = 0; i < horas.length; i++) {
    let t = Math.max(horas[i], libre);
    while (horas[i + 1] <= t) i++; // en la cola solo queda la más nueva
    const siguiente = horas[i + 1] ?? Infinity;
    let hayMas = false;
    if (flujo === "antes") {
      gastar(ESPERA);
      t += ARRANCAR + ESPERA;
      hayMas = siguiente <= t;
      if (!hayMas) gastar(revisar);
      if (!hayMas) t += revisar;
    } else {
      gastar(revisar);
      t += revisar;
      if (avisa(i)) {
        const hasta = Math.max(t + ARRANCAR, horas[i] + ESPERA);
        hayMas = siguiente <= hasta;
        const fin = hayMas ? Math.max(t + ARRANCAR, siguiente + 5) : hasta;
        gastar(fin - t);
        t = fin;
      }
    }
    if (!hayMas) {
      gastar(publicar);
      t += publicar;
      tardan.push(t - horas[i]);
    }
    libre = t;
  }
  return { tardan, minutos };
}

if (process.argv[1]?.endsWith("cola.ts")) {
  const huecos: number[][] = JSON.parse(readFileSync("resultados/tiempos/huecos.json", "utf-8"));
  const webs = huecos.map((h) => h.reduce((horas, s) => [...horas, horas.at(-1)! + s], [0]));
  const [revisar, publicar] = [Number(arg("revisar") ?? 60), Number(arg("publicar") ?? 20)];
  console.log(`${webs.length} webs, ${webs.flat().length} guardados; revisar ${revisar} s, publicar ${publicar} s`);
  for (const [flujo, cada] of [["antes", 0], ["ahora", 0], ["ahora", 10], ["ahora", 3]] as const) {
    const r = webs.map((h) => pasar(h, flujo, (i) => cada > 0 && i % cada === 0, revisar, publicar));
    const t = r.flatMap((x) => x.tardan).sort((a, b) => a - b);
    console.log(`${flujo}${flujo === "ahora" ? (cada ? `, 1 de cada ${cada} con avisos` : ", sin avisos") : ""}: ${t.length} publicaciones · la mitad en ${t[t.length >> 1]} s, 9 de cada 10 en ${t[Math.floor(t.length * 0.9)]} s · ${r.reduce((n, x) => n + x.minutos, 0)} minutos de GitHub`);
  }
}
