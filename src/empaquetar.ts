// Prepara la app para dársela a otra persona: npx tsx src/empaquetar.ts  →  dist/guardian.zip
//
// Entra solo lo que la app usa (se siguen los import y los programas que lanza), sin las webs, los datos ni los
// resultados de Marcos, y sin comentarios, porque algunos hablan de sus clientes. Antes de escribir el .zip se busca
// si queda algo suyo; si queda, no se hace. No publica nada: deja el archivo en este ordenador.
import { transformSync } from "esbuild";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { dependencias } from "./app/instalar.js";
import { crearZip } from "./app/zip.js";

const SUELTOS = ["package.json", "package-lock.json", "tsconfig.json", "abrir-guardian.cmd", "abrir-guardian.ps1", "abrir-guardian.command", "webs/demo.json"];

/** Solo lo que está en git: así no se cuela nada que haya suelto en la carpeta (unas notas, una clave, una prueba). */
const dentroDe = (carpeta: string): string[] =>
  execFileSync("git", ["ls-files", "-z", "--", carpeta], { encoding: "utf-8" }).split("\0").filter((f) => f && existsSync(f) && !f.endsWith(".test.ts"));

/** Los archivos de código: la app, lo que importa y los programas que lanza aparte («src/guardian/main.ts»…). */
function codigo(): Set<string> {
  const todos = new Set<string>();
  const porMirar = ["src/app/servidor.ts"];
  while (porMirar.length) {
    const entrada = porMirar.pop()!;
    if (todos.has(entrada) || !existsSync(entrada)) continue;
    for (const f of dependencias(entrada)) {
      todos.add(f);
      for (const [, otro] of readFileSync(f, "utf-8").matchAll(/["'`](src\/[\w./-]+\.(?:ts|mjs))["'`]/g)) if (!todos.has(otro)) porMirar.push(otro);
    }
  }
  // la prueba con usuarios es del trabajo del máster: la app se da cuenta de que no está y no la enseña
  return new Set([...todos].filter((f) => !/usuarios/.test(f)));
}

/** El mismo código sin comentarios. De los .yml solo se quitan las líneas que nombran a Marcos o a un cliente. */
export function sinComentarios(ruta: string, texto: string): string {
  if (/\.(ts|mjs|js)$/.test(ruta)) return transformSync(texto, { loader: ruta.endsWith(".ts") ? "ts" : "js", charset: "utf8", legalComments: "none", target: "esnext" }).code;
  if (ruta.endsWith(".css")) return texto.replace(/\/\*[^]*?\*\//g, "");
  if (ruta.endsWith(".yml"))
    return texto
      .replace(/^ *- name: Herramienta \(desde el repositorio tfm\)\n(?:.+\n)+\n/gm, "") // la app siempre mete la copia en la web
      .replace(/^\s*#.*(Marcos|V[ií]ctor|tfm).*\n/gm, "")
      .replace(/ +# [^\n"']*Marcos[^\n"']*$/gm, "");
  return texto;
}

/** Los resultados que enseña la app, solo con lo que hace falta para contar: sin el nombre de las webs ni sus textos. */
function resultados(salida: Map<string, Buffer>) {
  const poner = (ruta: string, datos: unknown) => salida.set(ruta, Buffer.from(JSON.stringify(datos)));
  const nuevas = JSON.parse(readFileSync("resultados/webs-nuevas/reservadas.json", "utf-8"));
  const nombres = nuevas.webs.map((_: string, i: number) => `web-${i + 1}`);
  poner("resultados/webs-nuevas/reservadas.json", { fecha: nuevas.fecha, carpeta: "medida", webs: nombres, reglas: { webs: nuevas.reglas.webs, hoy: nuevas.reglas.hoy, luego: nuevas.reglas.luego } });
  nuevas.webs.forEach((w: string, i: number) => {
    const filas = JSON.parse(readFileSync(join("resultados/webs-nuevas", nuevas.carpeta, `${w}.json`), "utf-8"));
    poner(`resultados/webs-nuevas/medida/${nombres[i]}.json`, filas.map((f: any) => ({ ...f, web: nombres[i], avisos: [] })));
  });
  readdirSync("resultados/comparativa").filter((f) => f.endsWith(".json")).forEach((f, i) => {
    const filas = JSON.parse(readFileSync(join("resultados/comparativa", f), "utf-8"));
    poner(`resultados/comparativa/web-${i + 1}.json`, filas.map(({ motivo: _m, detalle: _d, ...x }: any) => ({ ...x, web: `web-${i + 1}` })));
  });
}

export function archivosDelPaquete(): Map<string, Buffer> {
  const salida = new Map<string, Buffer>();
  for (const ruta of [...new Set([...SUELTOS, ...codigo(), ...dentroDe("src/app/estatico"), ...dentroDe("plantillas")])].sort()) {
    const datos = readFileSync(ruta);
    salida.set(ruta, /\.(ts|mjs|js|css|yml)$/.test(ruta) ? Buffer.from(sinComentarios(ruta, datos.toString("utf-8"))) : datos);
  }
  const p = JSON.parse(salida.get("package.json")!.toString("utf-8"));
  salida.set("package.json", Buffer.from(JSON.stringify({ ...p, name: "guardian", description: "Revisa los cambios de tus clientes antes de publicarlos.", scripts: { app: p.scripts.app } }, null, 2) + "\n"));
  salida.set("LEEME.txt", readFileSync("src/empaquetar-leeme.txt"));
  resultados(salida);
  return salida;
}

const SUYO = /\bMarcos\b|MarcosMT2004|[Vv][ií]ctor ?[Cc]orts|\bV[ií]ctor\b|[Tt]ierra[ -]?[Ll]lana|\\marcu\\|[A-Z]:\\+Obsidian|@upv\.|\bTFM\b/;
/** Claves de GitHub, de servicios de internet y certificados: no debería haber ninguna, pero si la hay, no se hace. */
const CLAVE = /gh[pousr]_\w{20,}|github_pat_\w{20,}|\bsk-[\w-]{20,}|\bAKIA[A-Z0-9]{16}\b|\bAIza[\w-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY/;

/** Lo que queda en el paquete que es de Marcos, o una clave: archivo, línea y texto. Vacío si no queda nada. */
export function loMio(archivos: Map<string, Buffer>): string[] {
  return [...archivos].filter(([r]) => !/\.(woff2|png|jpe?g|webp|ico|heic)$/.test(r)).flatMap(([ruta, datos]) =>
    datos.toString("utf-8").split("\n").flatMap((l, i) => (SUYO.test(l) || CLAVE.test(l) ? [`${ruta}:${i + 1}: ${l.trim().slice(0, 160)}`] : [])));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const archivos = archivosDelPaquete();
  const queda = loMio(archivos);
  if (queda.length) {
    console.error(`No se ha hecho el paquete: queda algo tuyo en ${queda.length} sitios.\n${queda.join("\n")}`);
    process.exit(1);
  }
  mkdirSync("dist", { recursive: true });
  const destino = join("dist", "guardian.zip");
  writeFileSync(destino, crearZip(new Map([...archivos].map(([r, d]) => [`guardian/${r}`, d]))));
  console.log(`Hecho: ${basename(destino)}, ${archivos.size} archivos. Está en la carpeta «dist» y no se ha enviado a nadie.`);
}
