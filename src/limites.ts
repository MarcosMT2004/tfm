// Seguridad (25-12): qué puede tocar una web al generarse en este ordenador. Generarla es ejecutar un programa que ha
// escrito otra persona, y un programa cualquiera puede leer todos los archivos, también la clave de GitHub y los clientes.
//   - Si se genera solo con Node («node build.mjs»), se ejecuta con el permiso de Node (--permission): lee y escribe
//     dentro de su carpeta y nada más, y no puede lanzar otros programas.
//   - Si necesita más (paquetes de npm, Python, Jekyll…), no se puede limitar así: la app no ejecuta nada hasta que se
//     marca «Me fío de quien la hizo».
// No es una caja fuerte: Node 22 y 24 no le cortan internet (Node 25 sí). En GitHub no hace falta: allí cada
// revisión va en una máquina que se borra y sin claves.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";

/** Lo que se marca en «Añadir web». Pasa a los programas de la app en esta variable. */
const CONFIANZA = "GUARDIAN_CONFIANZA";
export const darConfianza = () => void (process.env[CONFIANZA] = "si");

const SOLO_NODE = /^node (?!-)([\w./-]+\.(?:mjs|cjs|js))$/;
const partes = (orden: string) => orden.split("&&").map((p) => p.trim());

/** ¿Se puede limitar? Todo lo que ejecuta es «node algo.mjs», y este Node sabe hacerlo (desde el 22.13). */
export const sePuedeLimitar = (orden: string) => partes(orden).every((p) => SOLO_NODE.test(p)) && process.allowedNodeEnvironmentFlags.has("--permission");

/** La orden que se ejecuta de verdad: con límites, salvo en GitHub o si se ha dicho que es de confianza. */
export function conLimites(orden: string): string {
  if (!orden.trim() || process.env.GITHUB_ACTIONS || process.env[CONFIANZA] || !sePuedeLimitar(orden)) return orden;
  // «.» es la carpeta de la web: las órdenes se lanzan desde ella
  return partes(orden).map((p) => p.replace(SOLO_NODE, `"${process.execPath}" --permission --allow-fs-read=. --allow-fs-write=. $1`)).join(" && ");
}

/** ¿Ha fallado porque quería salirse de los límites? */
export const quiereMasPermisos = (dicho: string) => dicho.includes("ERR_ACCESS_DENIED");

/** Enlaces a algo de fuera de la carpeta: Node los sigue aunque esté limitado, así que serían una puerta. */
function enlacesFuera(copia: string): string[] {
  const raiz = realpathSync(copia);
  return readdirSync(copia, { withFileTypes: true, recursive: true })
    .filter((e) => e.isSymbolicLink())
    .map((e) => join(e.parentPath, e.name))
    .filter((r) => {
      try {
        return !realpathSync(r).startsWith(raiz + sep);
      } catch {
        return true; // apunta a algo que ahora no está
      }
    });
}

/** Lo que ejecutaría la web sin que se pueda limitar, dicho con palabras. Vacío: se puede ejecutar sin preguntar. */
export function programasSinLimite(copia: string, orden: string): string[] {
  const hay: string[] = [];
  const leer = (f: string) => (existsSync(join(copia, f)) ? readFileSync(join(copia, f), "utf-8") : undefined);
  const pkg = JSON.parse(leer("package.json") ?? "{}");
  const paquetes = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies }).length;
  const alInstalar = ["preinstall", "install", "postinstall", "prepublish", "preprepare", "prepare", "postprepare", "dependencies"].some((s) => pkg.scripts?.[s]);
  if (paquetes || alInstalar || pkg.workspaces || existsSync(join(copia, "package-lock.json"))) hay.push(`instala paquetes de npm${paquetes ? ` (${paquetes})` : ""}`);
  if (leer("requirements.txt")?.trim()) hay.push("instala paquetes de Python");
  if (orden.trim() && !sePuedeLimitar(orden)) hay.push(`se genera con «${orden.replaceAll("{python}", "python")}»`);
  if (enlacesFuera(copia).length) hay.push("tiene enlaces a archivos de fuera de su carpeta");
  return hay;
}

export const PIDE_CONFIANZA = "si la web es tuya o te fías de quien la hizo, vuelve a intentarlo y marca «Me fío de quien la hizo». Si no, no la añadas.";
