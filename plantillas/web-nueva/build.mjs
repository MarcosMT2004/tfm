// Genera la web: lee datos/inicio.json (lo que edita el cliente en el panel) y escribe dist/index.html.
// Sin dependencias: solo Node. Se lanza con «node build.mjs» (lo mismo hace la publicación y el Guardián).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { pagina } from "./diseno.mjs";

const datos = JSON.parse(readFileSync("datos/inicio.json", "utf-8"));
const diseno = JSON.parse(readFileSync("diseno.json", "utf-8")); // estilo, color y dibujo: los eliges tú, no salen en el panel

// Si falta algo imprescindible, se para con un mensaje claro (el Guardián lo traduce para el cliente).
for (const campo of ["titulo", "presentacion", "foto", "enlace_contacto"])
  if (!datos[campo]) throw new Error(`Falta «${campo}» en datos/inicio.json`);
for (const foto of [datos.foto, ...(datos.galeria ?? []).map((f) => f?.foto).filter(Boolean)])
  if (!existsSync("." + foto)) throw new Error(`La foto ${foto} no existe`);

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", pagina(datos, diseno));
for (const carpeta of ["css", "img", "fuentes"]) cpSync(carpeta, `dist/${carpeta}`, { recursive: true });
if (existsSync("public")) cpSync("public", "dist", { recursive: true }); // lo que se publica tal cual
console.log("Web generada en dist/");
