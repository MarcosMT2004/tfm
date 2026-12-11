// Instala lo que necesita una web para generarse, dentro de su copia: paquetes de npm y de Python.
// Se lanza como proceso aparte desde la app (paso «Instalar lo que necesita la web»).
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const copia = process.argv[2];
const correr = (orden) => {
  console.log(`$ ${orden}`);
  execSync(orden, { cwd: copia, stdio: "inherit" });
};
let algo = false;
if (existsSync(join(copia, "package.json"))) {
  correr(existsSync(join(copia, "package-lock.json")) ? "npm ci --no-audit --no-fund" : "npm install --no-audit --no-fund");
  algo = true;
}
if (existsSync(join(copia, "requirements.txt"))) {
  const py = process.platform === "win32" ? "python" : "python3";
  correr(`${py} -m pip install --quiet -r requirements.txt`);
  algo = true;
}
console.log(algo ? "Listo." : "No necesita instalar nada (ni package.json ni requirements.txt).");
