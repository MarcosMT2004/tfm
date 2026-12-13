// Doble de una página de contactos (como un componente de Astro o de Next): convierte cada teléfono en
// enlace con .replace(). Si un contacto nuevo no tiene teléfono, el propio JavaScript falla con el error
// real («Cannot read properties of undefined (reading 'replace')»): aquí no se imita, ocurre de verdad.
import { readFileSync } from "node:fs";
import { escribirWeb } from "./comun.mjs";

const { contactos } = JSON.parse(readFileSync("src/data/contactos.json", "utf-8"));
const enlace = (tel) => `tel:${tel.replace(/\s+/g, "")}`;
console.log("▶ src/pages/contactos.astro\n  └─ /contactos/index.html");
escribirWeb({
  "index.html": "<h1>Club</h1>",
  "contactos/index.html": `<h1>Contactos</h1>${contactos.map((c) => `<p>${c.nombre} · ${c.cargo} · <a href="${enlace(c.telefono)}">${c.telefono}</a></p>`).join("")}`,
});
