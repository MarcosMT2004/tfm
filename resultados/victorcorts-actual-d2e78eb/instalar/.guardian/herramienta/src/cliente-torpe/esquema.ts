// Las reglas que la web YA exige, leídas de su propio código: hoy, los esquemas de las colecciones de
// Astro, que Astro guarda como JSON Schema en .astro/collections/<colección>.schema.json al generar.
// Sirven para detectar sin probar nada el «desajuste»: una regla que la web exige y el panel no.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Esquema = any; // JSON Schema

/** Ruta de los datos (carpeta o archivo) → esquema de la colección de Astro que los lee. */
export function esquemasAstro(carpeta: string): Map<string, { coleccion: string; esquema: Esquema; tipo: "file" | "glob" }> {
  const salida = new Map<string, { coleccion: string; esquema: Esquema; tipo: "file" | "glob" }>();
  const config = ["src/content.config.ts", "src/content.config.mjs", "src/content/config.ts"].map((f) => join(carpeta, f)).find(existsSync);
  if (!config) return salida;
  const codigo = readFileSync(config, "utf-8");
  // const mairie = defineCollection({ loader: file('src/content/donnees/mairie.yml') ...
  const variables = new Map<string, { ruta: string; tipo: "file" | "glob" }>();
  for (const m of codigo.matchAll(/const\s+(\w+)\s*=\s*defineCollection\(\{[\s\S]*?loader:\s*(file|glob)\(([^)]*)\)/g)) {
    const ruta = m[2] === "file" ? m[3].match(/['"]([^'"]+)['"]/)?.[1] : m[3].match(/base:\s*['"]([^'"]+)['"]/)?.[1];
    if (ruta) variables.set(m[1], { ruta: ruta.replace(/^\.\//, "").replace(/\/$/, ""), tipo: m[2] as "file" | "glob" });
  }
  // export const collections = { mairie, 'comptes-rendus': comptesRendus, ... }
  const bloque = codigo.match(/export\s+const\s+collections\s*=\s*\{([\s\S]*?)\}/)?.[1] ?? "";
  for (const parte of bloque.split(",").map((p) => p.trim()).filter(Boolean)) {
    const [nombre, variable] = parte.includes(":") ? parte.split(":").map((x) => x.trim().replace(/['"]/g, "")) : [parte, parte];
    const v = variables.get(variable);
    const archivo = join(carpeta, ".astro/collections", `${nombre}.schema.json`);
    if (v && existsSync(archivo)) salida.set(v.ruta, { coleccion: nombre, esquema: JSON.parse(readFileSync(archivo, "utf-8")), tipo: v.tipo });
  }
  return salida;
}

/** El esquema de una entrada: en las colecciones «file», cada clave de primer nivel es una entrada. */
export function esquemaDeEntrada(e: { esquema: Esquema; tipo: "file" | "glob" }): Esquema {
  const s = e.esquema;
  if (s.anyOf) {
    const obj = s.anyOf.find((x: any) => x.additionalProperties && typeof x.additionalProperties === "object");
    if (obj) return { type: "object", properties: {}, additionalProperties: obj.additionalProperties, __porClave: true };
    return s.anyOf.find((x: any) => x.type === "object") ?? s.anyOf[0];
  }
  return s;
}

/** Baja por el esquema siguiendo los nombres de campo del panel (las listas pasan por «items»). */
export function bajar(esquema: Esquema, nombre: string): { hijo: Esquema | undefined; obligatorio: boolean } {
  let s = esquema;
  while (s && s.type === "array" && s.items) s = s.items;
  if (!s) return { hijo: undefined, obligatorio: false };
  const hijo = s.properties?.[nombre] ?? (s.__porClave || typeof s.additionalProperties === "object" ? s.additionalProperties : undefined);
  const obligatorio = Array.isArray(s.required) && s.required.includes(nombre) && hijo?.default === undefined;
  return { hijo: hijo?.anyOf ? hijo.anyOf.find((x: any) => x.type !== "null") ?? hijo : hijo, obligatorio };
}
