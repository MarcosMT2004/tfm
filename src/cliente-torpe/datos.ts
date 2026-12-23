// Leer y escribir los archivos que edita el panel, en los tres formatos de Pages CMS:
//   json              → datos/pintura.json
//   yaml              → src/content/donnees/mairie.yml
//   yaml-frontmatter  → un .md con la cabecera YAML entre «---» y el texto debajo (campo «body»)
import { readFileSync, writeFileSync } from "node:fs";
import YAML from "yaml";

export type Formato = "json" | "yaml" | "yaml-frontmatter";

export function formatoDe(archivo: string, declarado?: string): Formato {
  if (declarado === "json" || declarado === "yaml" || declarado === "yaml-frontmatter") return declarado;
  if (archivo.endsWith(".json")) return "json";
  if (/\.ya?ml$/.test(archivo)) return "yaml";
  return "yaml-frontmatter";
}

export function leerDatos(ruta: string, formato: Formato): any {
  const texto = readFileSync(ruta, "utf-8").replace(/^\uFEFF/, ""); // sin la marca BOM de algunos editores de Windows
  if (formato === "json") return JSON.parse(texto);
  if (formato === "yaml") return YAML.parse(texto) ?? {};
  // la cabecera puede estar vacía («---» y «---» seguidos) si el cliente vació todos los campos
  const m = texto.match(/^---\r?\n(?:([\s\S]*?)\r?\n)??---[ \t]*(?:\r?\n|$)([\s\S]*)$/);
  if (!m) return { body: texto };
  return { ...(YAML.parse(m[1] ?? "") ?? {}), body: m[2] };
}

export function escribirDatos(ruta: string, formato: Formato, datos: any) {
  if (formato === "json") return writeFileSync(ruta, JSON.stringify(datos, null, 2));
  if (formato === "yaml") return writeFileSync(ruta, YAML.stringify(datos));
  const { body, ...cabecera } = datos ?? {};
  writeFileSync(ruta, `---\n${YAML.stringify(cabecera)}---\n${typeof body === "string" ? body : ""}`);
}
