// Copia un repositorio de GitHub (solo la última versión) bajando su .tar.gz, como el botón «Download» de GitHub.
// Así no hace falta tener git: «tar» viene con Windows 10, Mac y Linux. La clave, si hay, va en una cabecera y no se
// guarda en la copia. Se lanza como proceso aparte desde la app (paso «Copiar la web»).
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const [repo, destino] = process.argv.slice(2);
const clave = process.env.GITHUB_TOKEN;
const seAcaba = (que, hacer) => {
  console.error(`${que}\nQué hacer: ${hacer}`);
  process.exit(1);
};

const r = await fetch(`${process.env.GITHUB_API ?? "https://api.github.com"}/repos/${repo}/tarball`, { headers: { "User-Agent": "guardian-app", ...(clave ? { Authorization: `Bearer ${clave}` } : {}) } }).catch(() => undefined);
if (!r) seAcaba("No se ha podido hablar con GitHub.", "mira si tienes internet y vuelve a probar.");
if (r.status === 404) seAcaba(`GitHub no encuentra «${repo}» o tu clave no puede verlo.`, clave ? "comprueba el nombre y que tu clave de GitHub tenga permiso en ese repositorio." : "comprueba el nombre. Si es privado, conecta antes la app con GitHub.");
if (!r.ok) seAcaba(`GitHub no ha dejado copiar «${repo}» (código ${r.status}).`, "revisa tu clave en «Conexión con GitHub» o espera unos minutos.");
const datos = await r.arrayBuffer().catch(() => undefined);
if (!datos) seAcaba("La descarga se ha cortado.", "mira si tienes internet y vuelve a probar.");
mkdirSync(destino, { recursive: true });
// lo de dentro viene en una carpeta con el nombre del repositorio: --strip-components la quita
const tar = spawnSync("tar", ["-xzf", "-", "--strip-components=1"], { cwd: destino, input: Buffer.from(datos), stdio: ["pipe", "inherit", "inherit"] });
if (tar.status !== 0) seAcaba("No se ha podido abrir lo que ha mandado GitHub.", "mira si queda sitio en el disco y vuelve a probar.");
console.log(`Copiada la última versión de ${repo}.`);
