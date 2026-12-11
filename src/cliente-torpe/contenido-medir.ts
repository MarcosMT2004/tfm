// Ampliación 6: ¿sirven las reglas sacadas del contenido? Dos medidas, sin generar ninguna web:
//   1. Falsas alarmas con contenido real: cada valor de la web se compara con lo aprendido de los demás
//      valores del mismo campo («dejar uno fuera»). Todo ese contenido está publicado y bien: cada aviso
//      es una falsa alarma.
//   2. Aciertos con los cambios del Cliente Torpe (resultados.json): de los que rompieron la web, ¿cuántos
//      habría señalado la regla? Y de los que no rompieron nada, ¿cuántos habría señalado sin motivo?
//
//   npx tsx src/cliente-torpe/contenido-medir.ts --copia webs-de-prueba/ajat-mairie [--resultados resultados/ajat-mairie/resultados.json]
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { aprender, incumple, valoresDelContenido } from "./contenido.js";
import { generarMutaciones } from "./mutaciones.js";
import { leerPanel, rutaTexto } from "./panel.js";
import { leerDatos } from "./datos.js";

const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
const copia = arg("copia")!;
const panel = arg("panel") ?? ".pages.yml";
const MARGENES = [0, 0.25, 0.5, 1];
const valores = valoresDelContenido(copia, panel);

// 1. Dejar uno fuera
const falsas: Record<string, { mirados: number; avisos: number; ejemplos: string[] }> = {};
let campos = 0;
for (const m of MARGENES) falsas[m] = { mirados: 0, avisos: 0, ejemplos: [] };
for (const [, c] of valores) {
  if (!aprender({ tipo: c.tipo, valores: c.valores.map((x) => x.valor) }).length) continue;
  campos++;
  c.valores.forEach((v, i) => {
    const reglas = aprender({ tipo: c.tipo, valores: c.valores.filter((_, j) => j !== i).map((x) => x.valor) });
    if (!reglas.length) return;
    for (const m of MARGENES) {
      falsas[m].mirados++;
      const por = reglas.map((r) => incumple(r, v.valor, m)).find(Boolean);
      if (por) {
        falsas[m].avisos++;
        if (falsas[m].ejemplos.length < 4) falsas[m].ejemplos.push(`${c.etiqueta}: ${por}`);
      }
    }
  });
}

// 2. Cambios del Cliente Torpe
// «realistas»: solo los cambios que el panel deja guardar (los demás ya los impide el panel)
type Cruce = { rompeAvisa: number; rompeCalla: number; bienAvisa: number; bienCalla: number };
const cruce: Record<string, Cruce> = {};
const cruceRealistas: Record<string, Cruce> = {};
const seEscapan: Record<string, number> = {}; // cambios realistas que rompen y la regla no ve (margen 0,5), por tipo
const ruta = arg("resultados");
if (ruta) {
  const res = JSON.parse(readFileSync(ruta, "utf-8")).resultados as { id: string; cambio: string; campo: string; tipoCampo: string; realista: boolean; problemas: unknown[] }[];
  const { campos: cs } = leerPanel(copia, panel);
  const muts = new Map(generarMutaciones(cs).map((m) => [m.id, m]));
  const tmp = mkdtempSync(join(tmpdir(), "contenido-medir-"));
  for (const m of MARGENES) {
    cruce[m] = { rompeAvisa: 0, rompeCalla: 0, bienAvisa: 0, bienCalla: 0 };
    cruceRealistas[m] = { ...cruce[m] };
  }
  for (const r of res) {
    const campo = cs.find((c) => rutaTexto(c) === r.campo);
    const mut = muts.get(r.id);
    if (!campo || !mut || !["string", "text", "number"].includes(campo.def.type)) continue;
    const delCampo = valores.get(`${campo.defRuta.entrada}:${campo.defRuta.nombres.join(".")}`);
    const reglas = delCampo ? aprender({ tipo: delCampo.tipo, valores: delCampo.valores.map((x) => x.valor) }) : [];
    if (!reglas.length) continue; // sin ejemplos suficientes no hay regla: no cuenta
    // el valor que dejó el cambio: se aplica a una copia del archivo y se lee
    const dir = join(tmp, r.id.replace(/\W+/g, "_"));
    mkdirSync(dirname(join(dir, campo.archivo)), { recursive: true });
    cpSync(join(copia, campo.archivo), join(dir, campo.archivo));
    try {
      mut.aplicar(dir, join(tmp, "fotos"));
    } catch {
      continue;
    }
    let v: any = leerDatos(join(dir, campo.archivo), campo.formato);
    for (const p of campo.ruta) v = v?.[p];
    for (const m of MARGENES) {
      const avisa = reglas.some((x) => incumple(x, v, m));
      const k = r.problemas.length ? (avisa ? "rompeAvisa" : "rompeCalla") : avisa ? "bienAvisa" : "bienCalla";
      cruce[m][k]++;
      if (r.realista) cruceRealistas[m][k]++;
      if (r.realista && m === 0.5 && k === "rompeCalla") seEscapan[r.cambio] = (seEscapan[r.cambio] ?? 0) + 1;
    }
  }
}
const salida = { web: copia, camposConReglas: campos, falsasAlarmas: falsas, cambiosDelClienteTorpe: cruce, soloRealistas: cruceRealistas, seEscapan };
console.log(JSON.stringify(salida, null, 1));
if (arg("json")) writeFileSync(arg("json")!, JSON.stringify(salida, null, 2));
