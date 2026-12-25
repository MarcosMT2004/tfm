// Guardián al revés AUTOMÁTICO (mejora 3, 2026-12-16). El Guardián normal revisa los cambios del CLIENTE
// antes de publicarlos. Este revisa los de MARCOS en el código (CSS, plantillas, generador, el propio panel)
// antes de publicarlos, y le dice en sencillo si rompe el panel o una página.
//
//   npx tsx src/guardian/mi-cambio.ts --web .guardian.json --antes <código publicado> --despues <código nuevo> [--limites] [--informe aviso.md] [--json mi-cambio.json]
//   npm run mi-cambio -- --web <web>/.guardian.json --repo <carpeta de la web>   (en su ordenador: compara con origin/main)
//
// Lo lanza GitHub Actions (plantillas/mi-cambio.yml) cuando Marcos sube a la rama «codigo», o él mismo en su
// ordenador antes de subir (npm run mi-cambio). Mira, de lo más rápido a lo más lento:
//   1. El panel (.pages.yml): que se pueda leer, que cada sección apunte a archivos que existen y que no haya
//      datos nuevos que el panel no describe (Pages CMS los borraría la primera vez que guarde el cliente).
//   2. La web generada con el contenido de hoy, con el código viejo y con el nuevo: lo que se rompe solo por
//      el cambio de código (el mismo detector que el Cliente Torpe), las páginas que desaparecen y los campos
//      del panel que salían en la web y ya no salen (el cliente los editaría y no pasaría nada).
//   3. Con --limites, vuelve a medir los límites que ya tiene el panel (codigo.ts, ampliación 2): si con el
//      código nuevo un límite se queda corto, el cliente podría romper la web sin saltarse ninguna regla.
//      Solo frena o avisa si con el código viejo era distinto; lo que ya se quedaba corto se dice aparte, sin frenar.
// Sale con código 1 si no se debe publicar.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { leerConfig } from "../cliente-torpe/config.js";
import { Banco } from "../cliente-torpe/banco.js";
import { leerDatos } from "../cliente-torpe/datos.js";
import { paginasHtml, textosDe } from "../cliente-torpe/metamorficas.js";
import { datosSinCampo, guardaTodo, type DatoSinCampo } from "../cliente-torpe/ocultos.js";
import { archivoDelPanel, leerPanel, rutaTexto, type Panel } from "../cliente-torpe/panel.js";
import { aplicarReglas, type Regla } from "../cliente-torpe/reglas.js";
import type { Problema } from "../cliente-torpe/detector.js";
import { archivosDelPanel } from "./cambios.js";
import type { Aviso } from "./comprobaciones.js";
import { explicarError } from "./errores.js";
import { GRAVES } from "./mensaje.js";
import { frase, limitesDeReglas, loTraeTuCambio, reglaNueva, revisarLimites, rompeCon } from "./codigo.js";
import { fallosDelPanel } from "../limites-panel.js";
import { textoPintado } from "./texto-pintado.js";

const limpia = (p: string) => String(p).replace(/^\/+|\/+$/g, "");

// ---------- Partes que deciden (con pruebas, sin generar webs) ----------

/** De los archivos que han cambiado, los que son código (lo que toca Marcos), no datos ni fotos del panel. */
export function archivosDeCodigo(cambiados: string[], archivosDeDatos: string[], carpetasDeFotos: string[]): string[] {
  const datos = new Set(archivosDeDatos);
  // los flujos de GitHub (.github/) no forman parte de la web: no se generan ni se publican
  return cambiados.filter((f) => !f.startsWith(".github/") && !datos.has(f) && !carpetasDeFotos.some((c) => f.startsWith(limpia(c) + "/")));
}

/** El panel con el código nuevo: ¿se puede leer y apunta a archivos que existen? */
export function revisarPanel(carpeta: string, archivoPanel: string): Aviso[] {
  let panel: any;
  try {
    panel = archivoDelPanel(join(carpeta, archivoPanel));
  } catch (e) {
    const linea = (e as Error).message.split("\n")[0];
    return [{ grave: true, donde: archivoPanel, que: `el panel no se puede leer (${linea}); el cliente vería un error al abrirlo`, hacer: "revisa la sangría y los dos puntos de ese archivo" }];
  }
  const avisos: Aviso[] = [];
  for (const e of panel?.content ?? []) {
    const ruta = limpia(e.path ?? "");
    if (!ruta || existsSync(join(carpeta, ruta))) continue;
    avisos.push({
      grave: true,
      donde: `Panel › ${e.label ?? e.name}`,
      que: `apunta a «${ruta}», que ya no existe; el cliente vería un error o una sección vacía`,
      hacer: e.type === "collection" ? "crea la carpeta o cambia «path» en el panel" : "devuelve el archivo o cambia «path» en el panel",
    });
  }
  return avisos;
}

/** Datos que el panel no describe y que antes no estaban: Pages CMS los borra al guardar (salvo con merge). */
export function ocultosNuevos(antes: DatoSinCampo[], despues: DatoSinCampo[], merge: boolean): Aviso[] {
  if (merge) return [];
  const ya = new Set(antes.map((d) => `${d.seccion}|${d.clave}`));
  return despues
    .filter((d) => !ya.has(`${d.seccion}|${d.clave}`))
    .map((d) => ({
      grave: true,
      donde: `Panel › ${d.seccion}`,
      que: `el dato «${d.clave}» (${d.archivos.slice(0, 2).join(", ")}${d.archivos.length > 2 ? "…" : ""}) no está en el panel: Pages CMS lo borrará la primera vez que el cliente guarde esa sección`,
      hacer: `añade «${d.clave.split(".").pop()!.replace("[]", "")}» a los campos del panel, o pon «settings: content: merge: true»`,
    }));
}

/** Lo que ya hay escrito y no cabe en el panel nuevo: Pages CMS comprueba la pantalla entera y el cliente no podría guardar nada. */
export function limitesQueNoCaben(antes: string, despues: string, archivoPanel: string): Aviso[] {
  const sitio = (f: string) => f.split(": ")[0]; // «Carta › Platos: hay 3 y caben 2»
  const ya = new Set(existsSync(join(antes, archivoPanel)) ? fallosDelPanel(antes, archivoPanel).map(sitio) : []);
  const nuevos = fallosDelPanel(despues, archivoPanel).filter((f) => !ya.has(sitio(f)));
  return nuevos.slice(0, 5) // con cinco se entiende: si el blog tiene 50 entradas, no hace falta decirlo 50 veces
    .map((f, i) => ({ grave: true, donde: "Panel", que: `${f}${i === 4 && nuevos.length > 5 ? ` (y ${nuevos.length - 5} más)` : ""}. El cliente no podrá guardar nada en esa pantalla`, hacer: "sube el límite del panel o acorta lo que ya hay escrito" }));
}

/** Campos del panel cuyo texto salía en la web con el código viejo y ya no sale con el nuevo. */
export function camposQueYaNoSeVen(campos: { etiqueta: string; textos: string[] }[], textoAntes: string, textoDespues: string): string[] {
  const norm = (t: string) => t.replace(/\s+/g, " ").trim();
  const a = norm(textoAntes);
  const d = norm(textoDespues);
  return campos.filter((c) => c.textos.some((t) => a.includes(norm(t))) && !c.textos.some((t) => d.includes(norm(t)))).map((c) => c.etiqueta);
}

/** Páginas que había con el código viejo y ya no están. */
export function paginasQueDesaparecen(antes: string[], despues: string[]): string[] {
  const ahora = new Set(despues);
  return antes.filter((p) => !ahora.has(p));
}

/** Los límites que ya tiene el panel, como reglas, para volver a medirlos con el código nuevo (codigo.ts). */
export function reglasDelPanel(panel: Panel): Regla[] {
  const salida: Regla[] = [];
  const nueva = (c: Panel["campos"][number], clave: Regla["clave"], valor: any): Regla => ({ campo: rutaTexto(c), defRuta: c.defRuta, clave, valor, porque: "ya estaba en el panel", origen: "prueba" });
  for (const c of panel.campos) {
    const d = c.def;
    if (d.options?.maxlength !== undefined) salida.push(nueva(c, "maxlength", d.options.maxlength));
    const patron = typeof d.pattern === "string" ? d.pattern : d.pattern?.regex;
    if (patron && (/\\S\{\d+\}/.test(patron) || patron === "^[^<>]*$")) salida.push(nueva(c, "pattern", patron));
    if (typeof d.list === "object" && d.list.max !== undefined) salida.push(nueva(c, "list.max", d.list.max));
  }
  return salida;
}

/** El aviso para Marcos, en Markdown (va al resumen de GitHub Actions y a la app). */
export function mensajeDeCodigo(o: { web: string; archivosCodigo: string[]; avisos: Aviso[]; limites: { campo: string; frase: string }[] }): { texto: string; bloquea: boolean } {
  if (!o.archivosCodigo.length) return { texto: `# ✅ No hay cambios de código en ${o.web}\n\nSolo ha cambiado contenido: eso lo revisa el Guardián normal.\n`, bloquea: false };
  const graves = o.avisos.filter((a) => a.grave);
  const leves = o.avisos.filter((a) => !a.grave);
  const bloquea = graves.length > 0;
  const l: string[] = [];
  if (bloquea) l.push(`# ⛔ Tu cambio de código en ${o.web} no se ha publicado`, "", "La web sigue como estaba. Esto es lo que rompería:", "");
  else if (leves.length || o.limites.length) l.push(`# ⚠️ Tu cambio de código en ${o.web} se puede publicar, pero mira esto`, "");
  else l.push(`# ✅ Tu cambio de código en ${o.web} no rompe nada`, "", "El panel sigue funcionando y la web se ve igual de bien con el contenido de hoy.");
  for (const a of [...graves, ...leves]) l.push(`- **${a.donde}:** ${a.que}. **Qué hacer:** ${a.hacer.charAt(0).toUpperCase() + a.hacer.slice(1)}.`);
  if (o.limites.length) {
    l.push("", "## Límites del panel con tu código nuevo", "");
    for (const x of o.limites) l.push(`- **${x.campo}:** ${x.frase}`);
    l.push("", "El panel con los límites nuevos va en **pages.actualizado.yml**.");
  }
  if (graves.some((a) => a.hacer.includes("pages.actualizado.yml")) && !o.limites.length) {
    l.push("", "El panel con los límites nuevos va en **pages.actualizado.yml**.");
  }
  l.push("", "## Lo que has cambiado", "");
  for (const f of o.archivosCodigo.slice(0, 20)) l.push(`- ${f}`);
  if (o.archivosCodigo.length > 20) l.push(`- … y ${o.archivosCodigo.length - 20} archivos más`);
  return { texto: l.join("\n") + "\n", bloquea };
}

// ---------- Programa ----------

const IGNORAR = new Set(["node_modules", ".git", ".guardian", ".astro", ".cache", "__pycache__"]);

/** Huella de cada archivo de una carpeta (sin node_modules ni .git), para ver qué ha cambiado. */
function huellasDe(dir: string, base = dir, salida = new Map<string, string>()): Map<string, string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORAR.has(e.name)) continue;
    const r = join(dir, e.name);
    if (e.isDirectory()) huellasDe(r, base, salida);
    else if (e.isFile()) salida.set(relative(base, r).split("\\").join("/"), createHash("sha1").update(readFileSync(r)).digest("hex"));
  }
  return salida;
}

/** Lo que Marcos tiene que saber de un problema nuevo del detector (él sí entiende de código). */
function avisoDeProblema(p: Problema, log: string): Aviso {
  const grave = GRAVES.has(p.tipo);
  if (p.tipo === "no-publica" || p.tipo === "frenado") {
    const e = explicarError(log);
    const ultima = log.replace(/\x1b\[[0-9;]*m/g, "").trim().split("\n").filter(Boolean).slice(-1)[0] ?? "";
    return { grave, donde: "La web entera", que: `con el contenido de hoy, la web ya no se genera${e ? ` (${e.que})` : ""}: «${ultima.slice(0, 160)}»`, hacer: "mira el registro abajo y corrige el código" };
  }
  return { grave, donde: p.firma.split(" · ")[0] ?? "La web", que: `${p.tipo === "se-sale" ? "algo se sale de la pantalla" : p.tipo}: ${p.detalle}`, hacer: p.arreglo ?? (grave ? "corrígelo antes de publicar" : "míralo cuando puedas") };
}

/** Etiqueta del panel de un campo («Portada › Obras › Nombre»), con los nombres que ve el cliente. */
function etiquetaDe(panel: Panel, c: Panel["campos"][number], seccion: string): string {
  const partes = [seccion];
  const nombres = c.ruta.filter((p): p is string => typeof p === "string");
  for (let i = 1; i <= nombres.length; i++) {
    const def = panel.campos.find((x) => x.archivo === c.archivo && x.defRuta.nombres.join("/") === nombres.slice(0, i).join("/"))?.def;
    partes.push(def?.label ?? nombres[i - 1]);
  }
  return partes.join(" › ");
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const cfg = leerConfig(arg("web")!);
  cfg.maxPaginas = Math.max(cfg.maxPaginas ?? 6, 20);
  // En el ordenador de Marcos basta con --repo: lo publicado se saca de origin/main con «git worktree»
  // (una segunda carpeta del mismo repositorio, sin tocar la suya) y se compara con lo que tiene ahora.
  const repo = arg("repo") ? resolve(arg("repo")!) : undefined;
  let antes = arg("antes") ? resolve(arg("antes")!) : "";
  const despues = repo ?? resolve(arg("despues")!);
  if (repo && !antes) {
    antes = resolve("resultados/tmp/mi-cambio-publicado");
    rmSync(antes, { recursive: true, force: true });
    execFileSync("git", ["-C", repo, "worktree", "prune"]);
    execFileSync("git", ["-C", repo, "fetch", "origin", "main"], { stdio: "inherit" });
    execFileSync("git", ["-C", repo, "worktree", "add", "--detach", antes, "origin/main"], { stdio: "inherit" });
    process.on("exit", () => { try { execFileSync("git", ["-C", repo, "worktree", "remove", "--force", antes]); } catch { /* ya no está */ } });
  }
  const informe = arg("informe");
  const json = arg("json");
  const inicio = Date.now();

  // 0. Qué ha cambiado: solo cuenta el código (los datos y las fotos son cosa del cliente)
  const ha = huellasDe(antes);
  const hd = huellasDe(despues);
  const cambiados = [...new Set([...ha.keys(), ...hd.keys()])].filter((f) => ha.get(f) !== hd.get(f)).sort();
  let datos: string[] = [];
  let fotos: string[] = [];
  try {
    datos = archivosDelPanel(despues, cfg.panel).map((a) => a.archivo);
    fotos = leerPanel(despues, cfg.panel).medios.map((m) => m.input);
  } catch {
    /* el panel no se puede leer: lo dirá revisarPanel */
  }
  // lo que genera la web (HTML de salida) tampoco es código de Marcos
  const generados = cfg.salida !== "." ? [limpia(cfg.salida)] : [];
  // En la rama «codigo» todo lo cambia Marcos: también un dato nuevo en un JSON del panel cuenta (si el panel
  // no lo describe, Pages CMS lo borraría). Solo se quitan las fotos subidas y lo que genera la web.
  const codigo = archivosDeCodigo(cambiados, [], [...fotos, ...generados]).filter((f) => !(cfg.salida === "." && f.endsWith(".html") && cfg.construir.trim()));
  const deDatos = codigo.filter((f) => datos.includes(f)).length;
  console.log(`Guardián al revés · ${cfg.nombre} · ${codigo.length} archivos cambiados (${deDatos} de datos del panel)`);
  const avisos: Aviso[] = [];
  const limites: { campo: string; frase: string }[] = [];
  let pagesNuevo: string | undefined;

  if (codigo.length) {
    // 1. El panel
    avisos.push(...revisarPanel(despues, cfg.panel));
    if (!avisos.some((a) => a.grave)) {
      try {
        avisos.push(...ocultosNuevos(existsSync(join(antes, cfg.panel)) ? datosSinCampo(antes, cfg.panel) : [], datosSinCampo(despues, cfg.panel), guardaTodo(despues, cfg.panel)));
        avisos.push(...limitesQueNoCaben(antes, despues, cfg.panel));
      } catch {
        /* datos que no se pueden leer: el generador lo dirá */
      }
    }

    // 2. La web con el código viejo y con el nuevo
    if (!avisos.some((a) => a.grave)) {
      const viejo = new Banco(cfg, antes, resolve("resultados/tmp/mi-cambio-antes"));
      await viejo.preparar();
      await viejo.cerrar();
      const banco = new Banco(cfg, despues, resolve("resultados/tmp/mi-cambio-despues"));
      await banco.preparar();
      const yaEstaban = new Set(viejo.problemasBase.map((p) => p.firma));
      const nuevos = banco.problemasBase.filter((p) => !yaEstaban.has(p.firma));
      avisos.push(...nuevos.map((p) => avisoDeProblema(p, banco.logBase)));
      const seGenera = !nuevos.some((p) => ["no-publica", "frenado"].includes(p.tipo));

      if (seGenera) {
        const pa = paginasHtml(join(viejo.base, cfg.salida));
        const pd = paginasHtml(join(banco.base, cfg.salida));
        for (const p of paginasQueDesaparecen([...pa.keys()], [...pd.keys()]))
          avisos.push({ grave: false, donde: `/${p.replace(/index\.html$/, "")}`, que: "esta página ya no existe con tu código; quien tenga el enlace verá un error", hacer: "si es a propósito, añade una redirección" });
        // ¿Los campos del panel siguen saliendo en la web?
        const sinGenerar = !cfg.construir.trim();
        const paginas = cfg.paginas ?? ["index.html"];
        const textoAntes = sinGenerar ? await textoPintado(join(viejo.base, cfg.salida), paginas) : [...pa.values()].join(" ");
        const textoDespues = sinGenerar ? await textoPintado(join(banco.base, cfg.salida), paginas) : [...pd.values()].join(" ");
        const secciones = new Map(archivosDelPanel(banco.base, cfg.panel).map((a) => [a.archivo, a.etiqueta]));
        const campos = banco.panel.campos
          .filter((c) => ["string", "text", "rich-text"].includes(c.def.type))
          .map((c) => {
            let v: any = leerDatos(join(banco.base, c.archivo), c.formato);
            for (const p of c.ruta) v = v?.[p];
            return { etiqueta: etiquetaDe(banco.panel, c, secciones.get(c.archivo) ?? c.archivo), textos: textosDe(v).filter((t) => t.length >= 6) };
          })
          .filter((c) => c.textos.length);
        for (const e of camposQueYaNoSeVen(campos, textoAntes, textoDespues))
          avisos.push({ grave: true, donde: e, que: "lo que escribe el cliente aquí salía en la web y con tu código ya no sale (lo editaría y no pasaría nada)", hacer: "revisa la plantilla que lo pintaba, o quita el campo del panel si ya no se usa" });

        // 3. Los límites del panel, otra vez
        if (process.argv.includes("--limites")) {
          await banco.abrirTrabajos(4);
          const medidas = (await revisarLimites(banco, limitesDeReglas(reglasDelPanel(banco.panel)))).hechas;
          const etiquetas = new Map(banco.panel.campos.map((c) => [rutaTexto(c), etiquetaDe(banco.panel, c, secciones.get(c.archivo) ?? c.archivo)]));
          const yaCortos: typeof medidas = [];
          // lo que baja, sube o sobra se comprueba con el código viejo: si ya era así, no es cosa de este cambio
          let hechas = medidas.filter((x) => x.r.estado === "igual");
          const dudosas = medidas.filter((x) => x.r.estado !== "igual");
          if (dudosas.length) {
            const otraVez = new Banco(cfg, antes, resolve("resultados/tmp/mi-cambio-antes"));
            await otraVez.preparar();
            await otraVez.abrirTrabajos(4);
            const nuevas = await Promise.all(dudosas.map(async (x) => {
              const rompeAntes = rompeCon(otraVez, x.l);
              if (!rompeAntes || (await loTraeTuCambio(x.l, x.r, rompeAntes))) return x; // campo nuevo: sí es del cambio
              // ya se quedaba corto con el código publicado: no frena tu cambio, pero conviene saberlo
              if (x.r.estado === "baja") yaCortos.push(x);
              return undefined;
            }));
            await otraVez.cerrar();
            hechas = [...hechas, ...nuevas.filter((x): x is (typeof medidas)[number] => !!x)];
          }
          for (const { l, r } of yaCortos)
            avisos.push({ grave: false, donde: etiquetas.get(l.regla.campo) ?? l.regla.campo, que: `el límite del panel ya se quedaba corto antes de tu cambio: ${frase(l, r).replace(/\*\*/g, "").replace("con tu cambio, ", "")}`, hacer: "cuando puedas, pon el panel de pages.actualizado.yml" });
          for (const { l, r } of hechas.filter((x) => x.r.estado !== "igual")) {
            // los que bajan van arriba, como aviso grave; aquí solo los que suben o sobran (para aflojar el panel)
            if (r.estado !== "baja") limites.push({ campo: etiquetas.get(l.regla.campo) ?? l.regla.campo, frase: frase(l, r) });
            if (r.estado === "baja") avisos.push({ grave: true, donde: etiquetas.get(l.regla.campo) ?? l.regla.campo, que: `el límite del panel se queda corto: ${frase(l, r).replace(/\*\*/g, "")}`, hacer: "pon el panel de pages.actualizado.yml" });
          }
          const aPoner = [...hechas, ...yaCortos]; // el panel nuevo arregla también lo que ya se quedaba corto
          if (aPoner.some((x) => x.r.estado !== "igual")) {
            const otras = reglasDelPanel(banco.panel).filter((x) => !aPoner.some((h) => h.l.regla.campo === x.campo && h.l.regla.clave === x.clave));
            pagesNuevo = aplicarReglas(readFileSync(join(despues, cfg.panel), "utf-8"), [...otras, ...aPoner.map(({ l, r }) => reglaNueva(l, r)).filter((x): x is Regla => !!x)]);
          }
        }
      }
      await banco.cerrar();
    }
  }

  const m = mensajeDeCodigo({ web: cfg.nombre, archivosCodigo: codigo, avisos, limites });
  const segundos = Math.round((Date.now() - inicio) / 1000);
  if (informe) {
    writeFileSync(informe, m.texto);
    if (pagesNuevo) writeFileSync(join(dirname(resolve(informe)), "pages.actualizado.yml"), pagesNuevo);
  }
  if (json) writeFileSync(json, JSON.stringify({ version: 1, tipo: "codigo", web: cfg.nombre, fecha: new Date().toISOString(), veredicto: m.bloquea ? "frenado" : avisos.length || limites.length ? "publicado-con-avisos" : "publicado", archivos: codigo, avisos, limites, segundos }, null, 2));
  console.log(m.texto);
  console.log(`(${segundos} s)`);
  process.exitCode = m.bloquea ? 1 : 0;
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("guardian/mi-cambio.ts")) main().catch((e) => { console.error(e); process.exit(2); });
