// Webs que el Guardián no ha visto nunca (22-12, noche). Dos preguntas:
//   1. ¿Cuántos cambios malos ve y cuántas veces avisa sin motivo, en webs de otros?
//   2. ¿Qué aporta cada parte? Los mismos cambios, de cuatro maneras:
//        nada     · solo se frena lo que hace que la web no se genere
//        reglas   · el panel con las reglas propuestas (Cliente Torpe + reglas rápidas) no deja guardarlo
//        guardian · el Guardián frena o avisa, con el panel tal como estaba
//        ambos    · cualquiera de las dos
// Los casos están en webs-nuevas-casos.ts y los campos los elige webs-nuevas-campos.ts, sin mirar ningún resultado.
//
//   npx tsx src/estudio/webs-nuevas.ts --web <carpeta de webs-de-prueba> [--idioma en] [--ver] [--solo texto,texto] [--salida resultados/webs-nuevas]
//
// --familias conocida,nueva,final,otra: qué familias (sin esto, «conocida» y «nueva»).
// --ver: enseña los campos elegidos y no prueba nada.
// --solo-reglas: vuelve a mirar qué impiden las reglas (tras pasar el Cliente Torpe) y deja lo demás como estaba.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { leerConfig } from "../cliente-torpe/config.js";
import { construir } from "../cliente-torpe/detector.js";
import { prepararFotosRaras } from "../cliente-torpe/imagenes.js";
import { paginasHtml } from "../cliente-torpe/metamorficas.js";
import { panelLoDeja } from "../cliente-torpe/mutaciones.js";
import { leerPanel, type CampoPanel } from "../cliente-torpe/panel.js";
import { aplicarReglas, type Regla } from "../cliente-torpe/reglas.js";
import { juntarReglas, reglasRapidas } from "../cliente-torpe/reglas-rapidas.js";
import { htmlDeLaWeb } from "../guardian/terceros.js";
import { textoPintado } from "../guardian/texto-pintado.js";
import { sinDatosPersonales } from "./comparativa-cuentas.js";
import { archivoDeLaFoto, elegirCampos, type Campos, type Elegido } from "./webs-nuevas-campos.js";
import { casosDe, ponerValor, type Caso, type Contexto } from "./webs-nuevas-casos.js";

export interface FilaNueva {
  web: string;
  caso: string;
  familia: Caso["familia"];
  malo: boolean;
  panelDeHoy: boolean; // el panel que ya tiene la web lo impide: ese cambio no puede llegar
  nada: boolean; // la web no se genera
  reglas: boolean;
  guardian: boolean;
  frenado: boolean;
  avisos: { grave: boolean; donde: string; que: string }[];
  segundos: number;
}

const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
const TSX = resolve("node_modules/tsx/dist/cli.mjs");

/** ¿Deja el panel guardar esto? Con el .pages.yml que hay en «carpeta». Solo se sabe de los cambios de un campo. */
function loDeja(carpeta: string, panel: string, k: Caso, campos: Campos, nuevo: any, fotos: string): boolean {
  if (k.campo === "coleccion") return true;
  const e = campos[k.campo] as Elegido;
  const def = leerPanel(carpeta, panel).campos.find((c) => c.archivo === e.campo.archivo && c.ruta.join() === e.campo.ruta.join())?.def as CampoPanel;
  if (k.sube) {
    const extensiones = (def.options as any)?.extensions as string[] | undefined;
    if (extensiones && !extensiones.includes(k.sube.split(".").pop()!)) return false;
    const max = String(def.options?.maxsize ?? "").match(/^([\d.]+)\s*(KB|MB|GB)?/i);
    const bytes = max ? Number(max[1]) * ({ KB: 1e3, MB: 1e6, GB: 1e9 } as any)[(max[2] ?? "MB").toUpperCase()] : Infinity;
    return !existsSync(join(fotos, k.sube)) || readFileSync(join(fotos, k.sube)).length <= bytes;
  }
  if (!k.valor) return true;
  const lista = typeof def.list === "object" ? def.list : {};
  if (Array.isArray(nuevo) && ((lista.max ?? Infinity) < nuevo.length || (lista.min ?? 0) > nuevo.length)) return false;
  return panelLoDeja({ ...e.campo, def }, nuevo);
}

/** Una foto buena (la de la web, del revés) y la misma en miniatura. */
async function hacerFotos(origen: string | undefined, carpeta: string) {
  const b = await chromium.launch();
  try {
    const page = await b.newPage();
    const tipo = origen?.match(/\.(\w+)$/)?.[1].toLowerCase().replace("jpg", "jpeg").replace("svg", "svg+xml") ?? "";
    const url = origen ? `data:image/${tipo};base64,${readFileSync(origen).toString("base64")}` : "";
    for (const [nombre, ancho] of [["buena.jpg", 0], ["minuscula.jpg", 60]] as const) {
      const b64 = await page.evaluate(`(async () => { const i = new Image(); i.src = ${JSON.stringify(url)}; try { await i.decode(); } catch { return ""; } const c = document.createElement("canvas"); const k = ${ancho} ? ${ancho} / i.naturalWidth : 1; c.width = Math.round(i.naturalWidth * k); c.height = Math.max(1, Math.round(i.naturalHeight * k)); const x = c.getContext("2d"); x.scale(-1, 1); x.drawImage(i, -c.width, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.85).split(",")[1]; })()`);
      if (b64) writeFileSync(join(carpeta, nombre), Buffer.from(b64 as string, "base64"));
    }
  } finally {
    await b.close();
  }
}

async function main() {
  const id = arg("web")!;
  const copia = resolve("webs-de-prueba", id);
  const archivoCfg = resolve("webs", `${id}.json`);
  const cfg = leerConfig(archivoCfg);
  const idioma = (arg("idioma") ?? "en") as "es" | "en";
  const salida = resolve(arg("salida") ?? "resultados/webs-nuevas");
  const tmp = resolve("resultados/tmp/webs-nuevas", id);
  const [base, trabajo, conReglas] = ["base", "trabajo", "con-reglas"].map((n) => join(tmp, n));
  rmSync(tmp, { recursive: true, force: true });
  const fotos = join(tmp, "fotos");
  cpSync(await prepararFotosRaras(resolve("resultados/tmp/fotos-raras")), fotos, { recursive: true });
  const copiar = (d: string, sinLibrerias = false) => cpSync(copia, d, { recursive: true, verbatimSymlinks: true, filter: (s) => !/[\\/]\.git$/.test(s) && !(sinLibrerias && /[\\/]node_modules$/.test(s)) });
  copiar(base);
  const b = await construir(base, cfg.construir);
  if (!b.ok) throw new Error(`${id}: la web no se genera\n${b.salida.slice(-800)}`);
  const publicada = join(base, cfg.salida);
  const texto = cfg.construir.trim() ? [...paginasHtml(publicada).values()].join(" ") : await textoPintado(publicada, cfg.paginas ?? ["index.html"]);
  const campos = elegirCampos(copia, cfg.panel, texto, [...htmlDeLaWeb(publicada).values()].join(" "));
  const casos = casosDe(campos, arg("familias")?.split(",")).filter((c) => !arg("solo") || arg("solo")!.split(",").some((s) => c.id.includes(s)));
  for (const [k, e] of Object.entries(campos)) if (e) console.log(`${id} · ${k}: ${"campo" in e ? `${e.campo.archivo} › ${e.campo.ruta.join(".")} = ${sinDatosPersonales(JSON.stringify(e.valor)).slice(0, 90)}` : `${e.carpeta} (${e.entradas.length} entradas)`}`);
  console.log(`${id} · ${casos.length} casos`);
  if (process.argv.includes("--ver")) return;

  if (campos.foto) await hacerFotos(join(copia, archivoDeLaFoto(copia, campos.foto)!), fotos);
  // las reglas que propondría la app: las medidas por el Cliente Torpe mandan, y se completan con las rápidas
  const medidas = resolve("resultados", id, "reglas/reglas.json");
  const reglas: Regla[] = juntarReglas(existsSync(medidas) ? JSON.parse(readFileSync(medidas, "utf-8")).reglas : [], reglasRapidas(copia, cfg.panel));
  copiar(conReglas, true);
  writeFileSync(join(conReglas, cfg.panel), aplicarReglas(readFileSync(join(copia, cfg.panel), "utf-8"), reglas));

  const archivoFilas = join(salida, `${id}.json`);
  const previas: FilaNueva[] = process.argv.includes("--solo-reglas") ? JSON.parse(readFileSync(archivoFilas, "utf-8")) : [];
  const filas: FilaNueva[] = [];
  copiar(trabajo);
  for (const k of casos) {
    if (k.sube && !["heic"].includes(k.sube.split(".").pop()!) && !existsSync(join(fotos, k.sube))) continue; // la foto de la web no se pudo leer
    // se repone entera, menos las librerías (pesan mucho y el cliente no las toca)
    for (const f of readdirSync(trabajo)) if (f !== "node_modules") rmSync(join(trabajo, f), { recursive: true, force: true });
    for (const f of [".astro", ".vite", ".cache"]) rmSync(join(trabajo, "node_modules", f), { recursive: true, force: true });
    copiar(trabajo, true);
    const x: Contexto = { carpeta: trabajo, campos, idioma, fotos };
    let nuevo: any;
    if (k.hacer) k.hacer(x);
    else ponerValor(x, campos[k.campo] as Elegido, (v) => (nuevo = k.valor!(v, x)));
    if (nuevo !== undefined && JSON.stringify(nuevo) === JSON.stringify((campos[k.campo] as Elegido).valor)) continue; // no cambia nada en esta web
    const previa = previas.find((f) => f.caso === k.id);
    if (previa) {
      filas.push({ ...previa, reglas: !loDeja(conReglas, cfg.panel, k, campos, nuevo, fotos) });
      writeFileSync(archivoFilas, JSON.stringify(filas, null, 1) + "\n");
      continue;
    }
    const json = join(tmp, "guardian.json");
    rmSync(json, { force: true });
    // cada web en su carpeta: el Guardián usa siempre la misma carpeta temporal, dentro de la de trabajo
    const g = spawnSync(process.execPath, [TSX, resolve("src/guardian/main.ts"), "--web", archivoCfg, "--antes", copia, "--despues", trabajo, "--json", json], { cwd: tmp, encoding: "utf-8", maxBuffer: 1e9 });
    if (!existsSync(json)) throw new Error(`${id} · ${k.id}: el Guardián no ha terminado\n${g.stderr.slice(-900)}`);
    const r = JSON.parse(readFileSync(json, "utf-8"));
    const noSale = r.avisos.some((a: any) => a.grave) && !(await construir(trabajo, cfg.construir)).ok;
    const fila: FilaNueva = {
      web: id, caso: k.id, familia: k.familia, malo: k.malo,
      panelDeHoy: !loDeja(copia, cfg.panel, k, campos, nuevo, fotos),
      nada: noSale,
      reglas: !loDeja(conReglas, cfg.panel, k, campos, nuevo, fotos),
      guardian: r.veredicto === "frenado" || r.avisos.length > 0,
      frenado: r.veredicto === "frenado",
      avisos: r.avisos.map((a: any) => ({ grave: a.grave, donde: sinDatosPersonales(a.donde), que: sinDatosPersonales(a.que) })),
      segundos: r.segundos,
    };
    filas.push(fila);
    console.log(`${id} · ${k.id} (${k.malo ? "malo" : "normal"}): ${["panelDeHoy", "nada", "reglas", "guardian", "frenado"].filter((n) => (fila as any)[n]).join(", ") || "nadie dice nada"}`);
    mkdirSync(salida, { recursive: true });
    writeFileSync(archivoFilas, JSON.stringify(filas, null, 1) + "\n");
  }
  rmSync(tmp, { recursive: true, force: true });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
