// Doble de Astro (colecciones de contenido con esquema): si una entrada no tiene un dato que el esquema
// exige, para con el mismo texto que Astro 5 (InvalidContentEntryDataError). Lo que exige cada colección
// está en esquema.json: { "notas": { "carpeta": "…", "obligatorios": ["title"], "formas": [[…], […]] } }.
// «formas»: la entrada tiene que tener todos los datos de una de ellas (en Astro, z.union).
import { readFileSync } from "node:fs";
import { entradas, escribirWeb, fallar } from "./comun.mjs";

const esquema = JSON.parse(readFileSync("esquema.json", "utf-8"));
const AYUDA = `
  Hint:
    See https://docs.astro.build/en/guides/content-collections/ for more information on content schemas.
  Error reference:
    https://docs.astro.build/en/reference/errors/invalid-content-entry-data-error/`;
const paginas = { "index.html": "<h1>Inicio</h1>" };
for (const [nombre, c] of Object.entries(esquema)) {
  for (const { slug, datos } of entradas(c.carpeta)) {
    const cabecera = `[InvalidContentEntryDataError] ${nombre} → ${slug} data does not match collection schema.\n`;
    const falta = (c.obligatorios ?? []).find((k) => datos[k] === undefined || datos[k] === "");
    if (falta) fallar(`${cabecera}\n  ${falta}**: **${falta}: Required\n${AYUDA}\n  Location:\n    ${process.cwd()}/${c.carpeta}/${slug}:0:0`);
    if (c.formas && !c.formas.some((f) => f.every((k) => datos[k] !== undefined))) {
      const tipo = c.formas.map((f) => `{ ${f.map((k) => `${k}: string`).join("; ")} }`).join(" | ");
      const { body, ...recibido } = datos;
      fallar(`${cabecera}\n  ****: Did not match union.\n> Expected type \`${tipo}\`\n> Received \`${JSON.stringify(recibido)}\`\n${AYUDA}`);
    }
    paginas[`${nombre}/${slug}/index.html`] = `<h1>${datos.title ?? slug}</h1><p>${datos.summary ?? datos.description ?? ""}</p>`;
  }
}
escribirWeb(paginas);
