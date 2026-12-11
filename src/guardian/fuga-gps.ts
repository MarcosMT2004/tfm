// Ampliación 4: ¿llega la ubicación GPS de una foto subida a la web publicada?
// Copia la web, cambia una de sus fotos por la misma con la ubicación y el giro de un móvil (conExif),
// genera la web y mira todas las fotos que salen: cuántas llevan todavía la ubicación o el giro.
//
//   npx tsx src/guardian/fuga-gps.ts --web webs/ajat-mairie.json --copia webs-de-prueba/ajat-mairie --foto src/assets/images/village-ajat.jpg
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { conExif } from "../cliente-torpe/imagenes.js";
import { leerFoto } from "./fotos.js";

const arg = (n: string) => process.argv[process.argv.indexOf(`--${n}`) + 1];

/** Todas las fotos JPG de una carpeta, con su ruta relativa. */
function fotosJpg(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const r = join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" || e.name.startsWith(".") ? [] : fotosJpg(r, base);
    return /\.jpe?g$/i.test(e.name) ? [r.slice(base.length + 1)] : [];
  });
}

const cfg = JSON.parse(readFileSync(arg("web"), "utf-8"));
const copia = resolve(arg("copia"));
const foto = arg("foto");
const dir = resolve("resultados/tmp/fuga-gps", cfg.nombre.replace(/\W+/g, "-"));
rmSync(dir, { recursive: true, force: true });
cpSync(copia, dir, { recursive: true, verbatimSymlinks: true, filter: (s) => !s.includes("node_modules") });
if (existsSync(join(copia, "node_modules"))) symlinkSync(join(copia, "node_modules"), join(dir, "node_modules"));
// una plaza pública (Ajat), no la casa de nadie
writeFileSync(join(dir, foto), conExif(readFileSync(join(copia, foto)), { giro: 6, lat: 45.17, lon: 1.13 }));
const antes = new Set<string>(); // fotos que ya llevaban GPS antes (no hay en estas webs; se comprueba abajo)
const t = Date.now();
const r = spawnSync(cfg.construir.replace("{python}", "python3"), { cwd: dir, shell: true, encoding: "utf-8", maxBuffer: 50 * 1024 * 1024 });
if (r.status !== 0) throw new Error(`no se genera: ${r.stderr.slice(-500)}`);
// en Víctor la web es la propia carpeta y las subidas (img/subidas) no se publican: se mira solo img/_web
const publicada = join(dir, cfg.salida, process.argv.includes("--mirar") ? arg("mirar") : "");
const salida = fotosJpg(publicada);
const conGps = salida.filter((f) => !antes.has(f) && leerFoto(join(publicada, f)).gps);
const giradas = salida.filter((f) => leerFoto(join(publicada, f)).giro !== 1);
console.log(JSON.stringify({ web: cfg.nombre, foto, segundos: Math.round((Date.now() - t) / 1000), fotosGeneradas: salida.length, conGps, giradas }, null, 2));
