// Copia un repositorio de GitHub (solo la última versión). Primero sin token, como cualquier repositorio
// público; si GitHub no deja (privado), otra vez con el token, que va en una cabecera y no se guarda en
// la copia. Se lanza como proceso aparte desde la app (paso «Copiar la web»).
import { spawnSync } from "node:child_process";

const [repo, destino] = process.argv.slice(2);
const url = `https://github.com/${repo}.git`;
const clonar = (extra) => spawnSync("git", [...extra, "clone", "--depth", "1", url, destino], { stdio: "inherit", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } }).status;

if (clonar([]) === 0) process.exit(0);
const token = process.env.GUARDIAN_TOKEN;
if (!token) {
  console.error("No se pudo copiar. Si el repositorio es privado, arranca la app con GITHUB_TOKEN.");
  process.exit(1);
}
console.log("Repositorio privado: se prueba con el token.");
const cabecera = `http.extraHeader=Authorization: Basic ${Buffer.from(`x-access-token:${token}`).toString("base64")}`;
process.exit(clonar(["-c", cabecera]) ?? 1);
