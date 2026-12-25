// Mejora 1 (2026-12-16): plantilla de arranque. Una web nueva sale ya protegida desde el primer minuto:
// con su panel (Pages CMS) y los límites que evitan los fallos más comunes, el Guardián (cambios del
// cliente), el Guardián al revés (cambios de Marcos en el código), «Deshacer» y la herramienta dentro.
//
//   npm run nueva-web -- --nombre "Panadería Luna" --carpeta ../web-panaderia-luna
//
// La web es lo más sencillo que se puede explicar: un JSON con los textos (lo que edita el cliente), la página
// en diseno.mjs, un build.mjs que las junta (solo Node, sin dependencias) y un CSS. Después se cambia el diseño a mano, como
// en cualquier web; lo que importa es que el Guardián y el panel ya vienen puestos y probados.
import { conAvisoEnElPanel, conEtiqueta, guionDelAviso } from "./guardian/aviso-web.js";
import { conBotones } from "./guardian/botones.js";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { conPublicado, FLUJO_PUBLICADO, herramientaParaLaWeb } from "./app/instalar.js";
import { flujosExtra } from "./app/actualizaciones.js";
import { arg } from "./argumentos.js";

/** «Panadería Luna» → «panaderia-luna» (carpeta, proyecto de Cloudflare). */
export function idDe(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 58) // lo más largo que admite el nombre de un proyecto de Cloudflare Pages
    .replace(/-+$/, "");
}

/** Todos los archivos de una carpeta, con su ruta relativa. */
export function todos(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? todos(join(dir, e.name), base) : [relative(base, join(dir, e.name)).split("\\").join("/")]));
}

export const LEEME = (nombre: string, id: string) => `# ${nombre}

Web creada con \`npm run nueva-web\`. Ya trae el panel, el Guardián y el
Guardián al revés. Lo que queda, una vez:

1. **Súbela a GitHub.** Crea el repositorio, privado y vacío, en
   https://github.com/new?name=${id}&visibility=private y, dentro de esta carpeta:

   \`\`\`
   git init -b main
   git add -A
   git commit -m "Web de ${nombre.replace(/["`$\\]/g, "")}"
   git remote add origin https://github.com/TU-USUARIO/${id}.git
   git push -u origin main
   \`\`\`

   Al minuto se crean solas dos ramas: \`contenido\`, donde guarda el cliente, y \`publicado\`, con lo que ya ha
   pasado el Guardián.
2. **Publícala.** En Cloudflare, conecta el repositorio con la rama de producción \`publicado\` y la orden
   \`node build.mjs\` (se publica \`dist/\`, ver \`wrangler.jsonc\`).
   Cuando sepas su dirección, escríbela en \`diseno.json\`, en \`"web"\` (con https://): hace falta para que salga
   la foto al mandar la web por WhatsApp y para el mapa que lee Google.
3. **Añádela a la app del Guardián** («Añadir web»). En la pestaña «Guardián» salen los pasos que quedan, uno a
   uno: que el panel guarde en \`contenido\`, el correo al cliente y la prueba.
4. **Las páginas legales.** Descárgalas en la app (Herramientas › Páginas legales) y déjalas en la carpeta
   \`legal/\`: salen con el diseño de la web y enlazadas en el pie.

## Día a día
- **El cliente** edita en el panel. Si un cambio rompe la web, no se publica y le llega un aviso con lo que
  tiene que arreglar y un dibujo de su panel con el campo en rojo.
- **Tú** cambias el código en la rama \`codigo\` (\`git push origin HEAD:codigo\`). El flujo «Revisar mi
  cambio» genera la web con el contenido de hoy y, si no rompe el panel ni ninguna página, lo publica. En tu
  ordenador, antes de subir: \`npm run mi-cambio -- --web <esta carpeta>/.guardian.json --repo <esta carpeta>\`
  desde la carpeta de la app.
- **Generar en local:** \`node build.mjs\` y abre \`dist/index.html\`.
`;

/** Los dos archivos del aviso con fechas, en la carpeta que se publica tal cual. */
export function ponerAviso(publica: string, raiz = "."): void {
  mkdirSync(publica, { recursive: true });
  writeFileSync(join(publica, "aviso.js"), guionDelAviso("#1f2937", raiz));
  writeFileSync(join(publica, "aviso.json"), '{\n  "texto": ""\n}\n');
}

/** Pone el Guardián en una web recién hecha: los flujos de GitHub, los botones del panel y la herramienta. */
export function ponerGuardian(carpeta: string, raiz = "."): void {
  // los botones del cliente en su panel («Deshacer mi último cambio» y «Volver a revisar mi web»)
  const panel = join(carpeta, ".pages.yml");
  writeFileSync(panel, conBotones(readFileSync(panel, "utf-8")) ?? readFileSync(panel, "utf-8"));
  // los tres flujos: Guardián (cliente), Revisar mi cambio (Marcos) y Deshacer
  // y «Publicar lo revisado», que deja en la rama «publicado» lo que ya ha pasado el Guardián
  mkdirSync(join(carpeta, ".github/workflows"), { recursive: true });
  for (const f of ["guardian.yml", "mi-cambio.yml", "deshacer.yml", FLUJO_PUBLICADO]) writeFileSync(join(carpeta, ".github/workflows", f), conPublicado(readFileSync(join(raiz, "plantillas", f), "utf-8")));
  // ronda 6: informe del mes, actualizaciones probadas solas y dependabot.yml (la plantilla no usa npm ni Python)
  for (const [ruta, datos] of flujosExtra(readdirSync(carpeta), readFileSync(join(carpeta, ".github/workflows/guardian.yml"), "utf-8"), raiz)) {
    mkdirSync(dirname(join(carpeta, ruta)), { recursive: true });
    writeFileSync(join(carpeta, ruta), datos);
  }
  // la herramienta dentro de la web (así no hace falta ningún token para leer el repositorio tfm)
  for (const [ruta, datos] of herramientaParaLaWeb(raiz)) {
    mkdirSync(dirname(join(carpeta, ruta)), { recursive: true });
    writeFileSync(join(carpeta, ruta), datos);
  }
}

/**
 * Crea la web en `carpeta` (que no existe o está vacía) a partir de plantillas/web-nueva, con su nombre, los
 * flujos del Guardián y la herramienta. `raiz` es la carpeta del TFM. Devuelve los archivos creados.
 */
export function crearWeb(nombre: string, carpeta: string, raiz = "."): string[] {
  if (existsSync(carpeta) && readdirSync(carpeta).length) throw new Error(`${carpeta} ya tiene archivos: elige una carpeta nueva (no se pisa nada)`);
  const id = idDe(nombre);
  const plantilla = join(raiz, "plantillas/web-nueva");
  mkdirSync(carpeta, { recursive: true });
  cpSync(plantilla, carpeta, { recursive: true });
  // el nombre del cliente donde la plantilla pone {{NOMBRE}} (y {{ID}} en el proyecto de Cloudflare)
  for (const f of [".guardian.json", "datos/inicio.json", "wrangler.jsonc"]) {
    const ruta = join(carpeta, f);
    const nombreJson = JSON.stringify(nombre).slice(1, -1); // con comillas y barras escapadas
    writeFileSync(ruta, readFileSync(ruta, "utf-8").replaceAll("{{NOMBRE}}", nombreJson).replaceAll("{{ID}}", id));
  }
  const panel = join(carpeta, ".pages.yml");
  writeFileSync(panel, conAvisoEnElPanel(readFileSync(panel, "utf-8"), "public/aviso.json")!);
  // el aviso con fechas («Cerrado del 1 al 15 de agosto»), que el cliente pone desde su panel (ronda 8)
  const pagina = join(carpeta, "diseno.mjs");
  writeFileSync(pagina, conEtiqueta("diseno.mjs", readFileSync(pagina, "utf-8"), "/aviso.js")!);
  ponerAviso(join(carpeta, "public"), raiz);
  writeFileSync(join(carpeta, "LEEME.md"), LEEME(nombre, id));
  ponerGuardian(carpeta, raiz);
  return todos(carpeta);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("src/nueva-web.ts")) {
  const nombre = arg("nombre");
  if (!nombre) {
    console.error('Uso: npm run nueva-web -- --nombre "Panadería Luna" [--carpeta ../web-panaderia-luna]');
    process.exit(1);
  }
  const carpeta = resolve(arg("carpeta") ?? join("..", `web-${idDe(nombre)}`));
  const archivos = crearWeb(nombre, carpeta);
  console.log(`Web «${nombre}» creada en ${carpeta} (${archivos.length} archivos). Los pasos que quedan están en LEEME.md.`);
}
