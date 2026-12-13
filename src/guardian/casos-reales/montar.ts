// Monta una web mínima (publicada y con el cambio del cliente) en una carpeta temporal y pasa el Guardián de
// verdad (main.ts) con esa carpeta como directorio de trabajo. Lo usan las pruebas que necesitan el Guardián
// entero sin instalar ningún generador: la web se genera con un «doble» de dobles/ (ver casos-reales.test.ts).
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const AQUI = dirname(new URL(import.meta.url).pathname);
const MAIN = join(AQUI, "..", "main.ts");
const DOBLES = join(AQUI, "dobles");
const TSX = pathToFileURL(createRequire(import.meta.url).resolve("tsx/esm")).href;

export type Archivos = Record<string, string | Buffer>;
export interface WebMinima {
  doble: string; // archivo de dobles/ que hace de generador
  config: Archivos; // configuración del doble (esquema.json…)
  panel: string; // .pages.yml
  antes: Archivos; // la web publicada
  cambio: Archivos; // lo que guarda el cliente desde el panel (archivo → contenido nuevo)
  borrar?: string[]; // lo que borra el cliente desde el panel
  salida?: string; // carpeta de la web generada (dist)
}

/** Monta la web publicada y la versión con el cambio del cliente en una carpeta temporal. */
export function montar(c: WebMinima): string {
  const dir = mkdtempSync(join(tmpdir(), "guardian-real-"));
  const escribir = (base: string, archivos: Archivos) => {
    for (const [ruta, texto] of Object.entries(archivos)) {
      mkdirSync(dirname(join(base, ruta)), { recursive: true });
      writeFileSync(join(base, ruta), texto, typeof texto === "string" && ruta.endsWith(".png") ? "latin1" : undefined);
    }
  };
  const antes = join(dir, "antes");
  escribir(antes, { ...c.antes, ...c.config, ".pages.yml": c.panel });
  cpSync(DOBLES, join(antes, "dobles"), { recursive: true });
  cpSync(antes, join(dir, "despues"), { recursive: true });
  escribir(join(dir, "despues"), c.cambio);
  for (const b of c.borrar ?? []) rmSync(join(dir, "despues", b));
  writeFileSync(join(dir, "web.json"), JSON.stringify({ nombre: "Web de prueba", construir: `node dobles/${c.doble}`, panel: ".pages.yml", salida: c.salida ?? "dist", paginas: ["index.html"], limiteArchivoMB: 100 }));
  return dir;
}

/** Pasa el Guardián de verdad (main.ts) con la carpeta del caso como directorio de trabajo. */
export function guardian(dir: string): Promise<{ codigo: number | null; resultado: any; salida: string }> {
  return new Promise((ok) => {
    const p = spawn(process.execPath, ["--import", TSX, MAIN, "--web", "web.json", "--antes", "antes", "--despues", "despues", "--json", "resultado.json"], { cwd: dir });
    let salida = "";
    p.stdout.on("data", (d) => (salida += d));
    p.stderr.on("data", (d) => (salida += d));
    p.on("close", (codigo) => {
      let resultado: any = null;
      try {
        resultado = JSON.parse(readFileSync(join(dir, "resultado.json"), "utf-8"));
      } catch {}
      ok({ codigo, resultado, salida });
    });
  });
}

