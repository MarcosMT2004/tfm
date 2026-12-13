// Doble de Jekyll: dentro del texto de una entrada puede ir «{%- include_relative masa.md %}», que mete
// otro archivo. Si el nombre ya no es un archivo (el editor lo ha convertido en enlace), Jekyll para con
// este texto (Liquid Exception). Las entradas están en la carpeta que dice jekyll.json.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { entradas, escribirWeb, fallar } from "./comun.mjs";

const { carpeta } = JSON.parse(readFileSync("jekyll.json", "utf-8"));
const paginas = { "index.html": "<h1>Recetas</h1>" };
for (const { slug, datos } of entradas(carpeta)) {
  const texto = datos.body.replace(/\{%-?\s*include_relative\s+(.+?)\s*-?%\}/g, (_, archivo) => {
    if (!/^[\w.-]+$/.test(archivo) || !existsSync(join(carpeta, archivo)))
      fallar(`  Liquid Exception: Invalid syntax for include tag. File contains invalid characters or sequences: ${archivo} Valid syntax: {% include_relative file.ext %} in ${carpeta}/${slug}.md\n             Error: Invalid syntax for include tag. File contains invalid characters or sequences: ${archivo}`);
    return readFileSync(join(carpeta, archivo), "utf-8");
  });
  paginas[`${slug}/index.html`] = `<h1>${datos.title ?? slug}</h1><p>${texto}</p>`;
}
escribirWeb(paginas);
