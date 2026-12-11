// Comparación para el TFM: ¿encuentra el Cliente Torpe más fallos que cambiar campos AL AZAR?
//
//   npx tsx src/cliente-torpe/azar.ts --web webs/federacion-kit.json --copia webs-de-prueba/federacion-kit [--pruebas 201] [--semilla 1]
//
// Hace el mismo número de pruebas que el Cliente Torpe, pero cada una cambia un campo cualquiera del
// panel por un valor cualquiera (texto aleatorio, número, vacío, sí/no…), sin mirar de qué tipo es el
// campo. Es lo que haría un probador «a ciegas» (fuzzing). Usa el mismo banco y el mismo detector, así
// que la única diferencia es CÓMO se eligen los cambios.
//
// Deja el informe en resultados/<copia>-azar-<semilla>/ y compara con resultados/<copia>/resumen.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { leerConfig } from "./config.js";
import { Banco } from "./banco.js";
import { escribirInforme, Resultado, Resumen } from "./informe.js";
import { comparacionMarkdown, comparar } from "./comparar.js";
import { BORRAR, cambiarDatos, panelLoDeja } from "./mutaciones.js";
import { Campo, rutaTexto } from "./panel.js";

function arg(nombre: string, defecto?: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > 0 ? process.argv[i + 1] : defecto;
}

/** Números al azar que se pueden repetir con la misma semilla (mulberry32). */
export function azar(semilla: number) {
  let a = semilla >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const entero = (min: number, max: number) => min + Math.floor(r() * (max - min + 1));
  return { r, entero, uno: <T>(xs: T[]) => xs[entero(0, xs.length - 1)] };
}

const LETRAS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,;:-_¿?¡!áéíóúñ€@#%&/()=<>\"'";

/** Un valor cualquiera, sin saber qué tipo de campo es. Devuelve [nombre del tipo de valor, valor]. */
export function valorAlAzar(g: ReturnType<typeof azar>): [string, unknown] {
  const texto = (n: number) => Array.from({ length: n }, () => LETRAS[g.entero(0, LETRAS.length - 1)]).join("");
  switch (g.entero(0, 8)) {
    case 0:
      return ["azar-texto-corto", texto(g.entero(1, 20))];
    case 1:
      return ["azar-texto-largo", texto(g.entero(50, 600))];
    case 2:
      return ["azar-vacio", ""];
    case 3:
      return ["azar-borrar", BORRAR];
    case 4:
      return ["azar-entero", g.entero(-1_000_000, 1_000_000)];
    case 5:
      return ["azar-decimal", Math.round(g.r() * 100000) / 100];
    case 6:
      return ["azar-si-no", g.r() < 0.5];
    case 7:
      return ["azar-nulo", null];
    default:
      return ["azar-lista-vacia", []];
  }
}

/**
 * ¿Puede el control del panel guardar un valor de ese tipo? Un cuadro de texto siempre guarda texto; un
 * número, números; una foto se elige de la biblioteca. Son las mismas reglas de realismo que usa el
 * Cliente Torpe (mutaciones.ts): número o «null» en un texto solo cuentan en JSON. Sin esto, el azar
 * contaría como «realistas» cambios que ningún cliente puede hacer desde el panel.
 */
export function controlLoGuarda(c: Campo, v: unknown): boolean {
  const t = c.def.type;
  if (v === BORRAR) return true; // quitar el valor se puede en cualquier campo (luego panelLoDeja mira «required»)
  // Un texto vacío: el Cliente Torpe supone que Pages CMS borra el campo al vaciarlo (cambio «vaciar»), no
  // que guarda «». Con la misma regla, «» no cuenta como realista. Si en un Pages CMS real resulta que guarda
  // «», hay que cambiar las dos cosas a la vez (en Ajat, una licencia «» frena la web).
  if (v === "") return false;
  if (c.def.list || t === "object") return Array.isArray(v) && !!c.def.list && v.length === 0;
  if (["string", "text", "rich-text", "code", "select", "date"].includes(t)) return typeof v === "string" || ((typeof v === "number" || v === null) && c.formato === "json" && t !== "select" && t !== "date");
  if (t === "number") return typeof v === "number";
  if (t === "boolean") return typeof v === "boolean";
  return false; // fotos, archivos, referencias: se eligen de una lista, no se escriben
}

async function main() {
  const cfg = leerConfig(arg("web")!);
  const copia = resolve(arg("copia")!);
  const semilla = Number(arg("semilla", "1"));
  const nombre = `${basename(copia)}-azar-${semilla}`;
  const sistematico = resolve("resultados", basename(copia), "resumen.json");
  const ref: Resumen | undefined = existsSync(sistematico) ? JSON.parse(readFileSync(sistematico, "utf-8")) : undefined;
  const pruebas = Number(arg("pruebas", String(ref?.probados ?? 200)));
  const inicio = Date.now();
  console.log(`Al azar · ${cfg.nombre} · ${pruebas} pruebas · semilla ${semilla}`);

  const banco = new Banco(cfg, copia, resolve("resultados/tmp", nombre), cfg.panel);
  await banco.preparar();
  const g = azar(semilla);
  const campos = banco.panel.campos;
  const planes = Array.from({ length: pruebas }, (_, i) => {
    const c = g.uno(campos);
    const [cambio, valor] = valorAlAzar(g);
    return { i, c, cambio, valor, realista: controlLoGuarda(c, valor) && panelLoDeja(c, valor) };
  });
  await banco.abrirTrabajos(Number(arg("trabajadores", "4")));
  const resultados: Resultado[] = [];
  await Promise.all(
    planes.map(async (p) => {
      const r = await banco.probar((carpeta) => cambiarDatos(carpeta, p.c.archivo, p.c.formato, p.c.ruta, () => p.valor));
      resultados.push({ id: `${rutaTexto(p.c)} · ${p.cambio} #${p.i}`, campo: rutaTexto(p.c), tipoCampo: p.c.def.type, cambio: p.cambio, explicacion: "valor al azar", realista: p.realista, problemas: r.problemas, msGenerar: r.ms });
      if (resultados.length % 25 === 0) console.log(`  ${resultados.length}/${pruebas} · ${resultados.filter((x) => x.problemas.length).length} rompen algo`);
    }),
  );
  await banco.cerrar();
  const salida = resolve("resultados", nombre);
  mkdirSync(salida, { recursive: true });
  escribirInforme(salida, { web: cfg.nombre, copia: nombre, campos: campos.length, minutos: (Date.now() - inicio) / 60000, yaRotas: banco.problemasBase, resultados });

  const c = comparar(resolve("resultados", basename(copia)));
  if (c) {
    writeFileSync(join(resolve("resultados", basename(copia)), "comparacion-azar.md"), comparacionMarkdown(c));
    console.log(comparacionMarkdown(c));
  }
}

if (process.argv[1]?.endsWith("azar.ts")) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
