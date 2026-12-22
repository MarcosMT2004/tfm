// Ronda 8, función 7: aligerar las fotos de una web de una vez. Las que pesan de más se rehacen con el mismo
// nombre y la misma forma, a 2000 píxeles como mucho, y se quedan solo si se ahorra de verdad. Usa lo mismo que
// el «arreglo con un clic» del Guardián (arreglos.ts). No cambia la web: deja las fotos nuevas en una carpeta y
// la app las propone en GitHub.
//
//   npx tsx src/app/aligerar.ts --repo dueño/web [--rama contenido] --salida carpeta
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { leerFoto } from "../guardian/fotos.js";
import { huellaGit, rehacerFoto } from "../guardian/arreglos.js";
import { listaDeArchivos, type ArchivoDelRepo } from "./contenido-web.js";
import { leerArchivo, pedirGitHub } from "./github.js";

const PESADA = 300 * 1024; // por debajo no merece la pena tocarla
type Tamano = { ancho: number; alto: number; bytes: number };
export interface Aligerado {
  fotos: { archivo: string; huella: string; antes: Tamano; despues: Tamano }[];
  fallidas: string[]; // no se han podido abrir
  miradas: number;
}

/** Rehacer una foto siempre pierde algo de calidad: solo si ahorra 100 KB y una quinta parte. */
export const merecePena = (antes: number, despues: number) => antes - despues > 100 * 1024 && despues < antes * 0.8;

export async function aligerar(web: string, rutas: string[], salida: string, decir: (t: string) => void = () => {}): Promise<Aligerado> {
  const r: Aligerado = { fotos: [], fallidas: [], miradas: rutas.length };
  for (const [i, archivo] of rutas.entries()) {
    const de = join(web, archivo);
    const a = join(salida, archivo);
    if (statSync(de).size < PESADA) continue;
    decir(`${i + 1} de ${rutas.length}: ${archivo}`);
    try {
      const d = leerFoto(de);
      if (d.formato !== "jpg" && d.formato !== "png") throw new Error("no es una foto JPG ni PNG");
      const despues = await rehacerFoto(de, a);
      if (merecePena(d.bytes, despues.bytes)) r.fotos.push({ archivo, huella: huellaGit(readFileSync(de)), antes: { ancho: d.ancho, alto: d.alto, bytes: d.bytes }, despues });
      else rmSync(a);
    } catch {
      r.fallidas.push(archivo);
      rmSync(a, { force: true });
    }
  }
  return r;
}

/** Las fotos que pesan de más y que la web publica (las de «.assetsignore» no las baja ningún visitante). */
export function fotosPesadas(archivos: ArchivoDelRepo[], noSePublica = ""): ArchivoDelRepo[] {
  const fuera = noSePublica.split(/\r?\n/).map((l) => l.trim().replace(/^\/|\/$/g, "")).filter((l) => l && !l.startsWith("#") && !l.includes("*"));
  return archivos.filter((a) => /\.(jpe?g|png)$/i.test(a.ruta) && a.bytes >= PESADA && !/(^|\/)(node_modules|\.[^/]+)\//.test(a.ruta) && !fuera.some((f) => a.ruta === f || a.ruta.startsWith(`${f}/`)));
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const [repo, rama, salida] = [arg("repo")!, arg("rama") ?? "contenido", arg("salida")!];
  rmSync(salida, { recursive: true, force: true });
  const originales = join(salida, "originales");
  const nuevas = join(salida, "nuevas");
  const archivos = await listaDeArchivos(repo, rama);
  // como mucho 150 cada vez, las que más pesan: una propuesta enorme no hay quien la revise
  const pesadas = fotosPesadas(archivos, await leerArchivo(repo, ".assetsignore", rama)).sort((a, b) => b.bytes - a.bytes).slice(0, 150);
  console.log(`${pesadas.length} fotos de más de 300 KB. Bajándolas`);
  for (const f of pesadas) {
    const b = await pedirGitHub(`/repos/${repo}/git/blobs/${f.sha}`);
    mkdirSync(dirname(join(originales, f.ruta)), { recursive: true });
    writeFileSync(join(originales, f.ruta), Buffer.from(b.content, "base64"));
  }
  const r = await aligerar(originales, pesadas.map((f) => f.ruta), nuevas, console.log);
  mkdirSync(salida, { recursive: true });
  writeFileSync(join(salida, "resumen.json"), JSON.stringify({ ...r, repo, rama, fecha: new Date().toISOString() }, null, 2));
  const mb = (k: "antes" | "despues") => r.fotos.reduce((s, f) => s + f[k].bytes, 0) / 1048576;
  console.log(r.fotos.length ? `${r.fotos.length === 1 ? "1 foto" : `${r.fotos.length} fotos`}: de ${mb("antes").toFixed(1)} MB a ${mb("despues").toFixed(1)} MB` : "Ninguna foto se puede aligerar más: ya están bien.");
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("app/aligerar.ts")) main().catch((e) => { console.error((e as Error).message); process.exit(1); });
