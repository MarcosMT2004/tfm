// Comparación para el TFM: ¿encuentra el Cliente Torpe más fallos que cambiar campos AL AZAR?
//
//   npx tsx src/cliente-torpe/azar.ts --web webs/federacion-kit.json --copia webs-de-prueba/federacion-kit [--pruebas 201] [--semilla 1]
//
// Hace el mismo número de pruebas que el Cliente Torpe, pero cada una cambia un campo cualquiera del
// panel por un valor cualquiera (texto aleatorio, número, vacío, sí/no…), sin mirar de qué tipo es el
// campo. Es lo que haría un probador «a ciegas» (fuzzing). Usa el mismo banco y el mismo detector, así
// que la única diferencia es CÓMO se eligen los cambios.
//
// Con --con-tipos, el azar es más listo (idea del 23-12, para que la comparación sea justa): sabe qué tipo de
// campo es y solo hace cambios que el panel deja guardar, tantos como hizo el Cliente Torpe. Un texto recibe
// letras al azar; un número, un número al azar; una foto, otra de la biblioteca. Lo que no tiene es la lista de
// despistes del Cliente Torpe. Se guarda en resultados/<copia>-azartipos-<semilla>/.
//
// Deja el informe en resultados/<copia>-azar-<semilla>/ y compara con resultados/<copia>/resumen.json.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { leerConfig } from "./config.js";
import { Banco } from "./banco.js";
import { escribirInforme, Resultado, Resumen } from "./informe.js";
import { comparacionMarkdown, comparar } from "./comparar.js";
import { BORRAR, cambiarDatos, panelLoDeja } from "./mutaciones.js";
import { leerDatos } from "./datos.js";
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

const textoAlAzar = (g: ReturnType<typeof azar>, n: number) => Array.from({ length: n }, () => LETRAS[g.entero(0, LETRAS.length - 1)]).join("");

/** Un valor cualquiera, sin saber qué tipo de campo es. Devuelve [nombre del tipo de valor, valor]. */
export function valorAlAzar(g: ReturnType<typeof azar>): [string, unknown] {
  const texto = (n: number) => textoAlAzar(g, n);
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
  // Un texto vacío: Pages CMS borra el campo al vaciarlo (comprobado en su código, sanitizeStructuredContent),
  // no guarda «». Así que «» no cuenta como realista.
  if (v === "") return false;
  if (c.def.list || t === "object") return false; // una lista vacía no se escribe nunca: vaciarla es BORRAR
  // un campo de texto guarda siempre texto (Pages CMS 3.2.1): ni números ni «null», tampoco en JSON
  if (["string", "text", "rich-text", "code", "select", "date"].includes(t)) return typeof v === "string";
  if (t === "number") return typeof v === "number";
  if (t === "boolean") return typeof v === "boolean";
  return false; // fotos, archivos, referencias: se eligen de una lista, no se escriben
}

const biblioteca = (carpeta: string, medio: string): string[] => (existsSync(join(carpeta, medio)) ? readdirSync(join(carpeta, medio)).filter((f) => /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(f)).sort() : []);

/** Un valor al azar del tipo del campo. «actual» es lo que hay puesto y «fotos», los archivos de la biblioteca. */
export function valorDelTipo(g: ReturnType<typeof azar>, c: Campo, actual: any, fotos: string[]): [string, unknown] {
  const d = c.def;
  if (g.r() < 0.2) return ["tipos-borrar", BORRAR]; // vaciarlo se puede intentar en cualquier campo
  if (d.list) {
    if (!Array.isArray(actual) || !actual.length) return ["tipos-borrar", BORRAR];
    const n = g.entero(1, 60);
    return ["tipos-lista", Array.from({ length: n }, () => g.uno(actual))];
  }
  switch (d.type) {
    case "number":
      return ["tipos-numero", g.r() < 0.5 ? g.entero(-1_000_000, 1_000_000) : Math.round(g.r() * 100000) / 100];
    case "boolean":
      return ["tipos-si-no", g.r() < 0.5];
    case "date":
      return ["tipos-fecha", new Date(Date.UTC(g.entero(1900, 2100), g.entero(0, 11), g.entero(1, 28))).toISOString().slice(0, 10)];
    case "select": {
      const v = (d.options?.values ?? []).map((x) => (typeof x === "string" ? x : x.value));
      return v.length ? ["tipos-opcion", g.uno(v)] : ["tipos-borrar", BORRAR];
    }
    case "image":
    case "file":
      return fotos.length ? ["tipos-otra-foto", `${c.medio.output}/${g.uno(fotos)}`] : ["tipos-borrar", BORRAR];
    case "object":
    case "reference":
      return ["tipos-borrar", BORRAR];
    default:
      return ["tipos-texto", textoAlAzar(g, g.r() < 0.5 ? g.entero(1, 20) : g.entero(50, 600))]; // los mismos largos que a ciegas
  }
}

async function main() {
  const cfg = leerConfig(arg("web")!);
  const copia = resolve(arg("copia")!);
  const semilla = Number(arg("semilla", "1"));
  const conTipos = process.argv.includes("--con-tipos");
  const nombre = `${basename(copia)}-${conTipos ? "azartipos" : "azar"}-${semilla}`;
  const sistematico = resolve("resultados", basename(copia), "resumen.json");
  const ref: Resumen | undefined = existsSync(sistematico) ? JSON.parse(readFileSync(sistematico, "utf-8")) : undefined;
  const pruebas = Number(arg("pruebas", String((conTipos ? ref?.realistas : ref?.probados) ?? 200)));
  const inicio = Date.now();
  console.log(`Al azar · ${cfg.nombre} · ${pruebas} pruebas · semilla ${semilla}`);

  const banco = new Banco(cfg, copia, resolve("resultados/tmp", nombre), cfg.panel);
  await banco.preparar();
  const g = azar(semilla);
  const campos = banco.panel.campos;
  const planes = Array.from({ length: pruebas }, (_, i) => {
    if (conTipos) {
      // se repite el sorteo hasta que sale un cambio que el panel deja guardar
      for (let intento = 0; intento < 1000; intento++) {
        const c = g.uno(campos);
        const datos = leerDatos(join(copia, c.archivo), c.formato);
        const [cambio, valor] = valorDelTipo(g, c, c.ruta.reduce((o: any, k) => o?.[k], datos), biblioteca(copia, c.medio.input));
        if (panelLoDeja(c, valor)) return { i, c, cambio, valor, realista: true };
      }
      throw new Error("El panel de esta web no deja guardar ningún cambio al azar");
    }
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

  const c = comparar(resolve("resultados", basename(copia)), conTipos ? "azartipos" : "azar");
  if (c) {
    writeFileSync(join(resolve("resultados", basename(copia)), conTipos ? "comparacion-azar-con-tipos.md" : "comparacion-azar.md"), comparacionMarkdown(c));
    console.log(comparacionMarkdown(c));
  }
}

if (process.argv[1]?.endsWith("azar.ts")) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
