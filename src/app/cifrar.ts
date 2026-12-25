// Seguridad (25-12): la clave de GitHub y los datos de los clientes, cifrados en el disco. Si alguien se lleva el disco,
// una copia de la carpeta o entra con otro usuario de Windows, no los puede leer.
//   - Los archivos se cifran con AES-256-GCM (viene con Node) y una llave al azar que solo tiene este ordenador.
//   - Esa llave se guarda en datos/llave.txt cerrada por Windows (DPAPI): solo la abre el mismo usuario de Windows.
//     Se pide a PowerShell, que ya viene puesto, una vez cada vez que se abre la app.
// Lo que no evita: un programa que se ejecute con tu usuario puede pedirle lo mismo a Windows (para eso, limites.ts).
// En Mac y Linux no hay nada parecido sin instalar algo: ahí se guarda como antes, solo para tu usuario.
import { spawnSync } from "node:child_process";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const MARCA = "guardian-cifrado:1:";
export const estaCifrado = (texto: string) => texto.startsWith(MARCA);

/** Cierra (Protect) o abre (Unprotect) la llave con el usuario de Windows. Va por la entrada, no en la orden: las órdenes se ven. */
function windows(que: "Protect" | "Unprotect", base64: string): string | undefined {
  const guion = `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${que}([Convert]::FromBase64String([Console]::In.ReadLine()), $null, 'CurrentUser'))`;
  const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", guion], { input: `${base64}\n`, encoding: "utf-8", timeout: 20_000, windowsHide: true });
  return r.status === 0 ? r.stdout.trim() || undefined : undefined;
}
/** Quién cierra la llave. Las pruebas ponen otro. Sin ninguno, no se cifra. */
export const guardallaves: { usar?: typeof windows; archivo: string } = { usar: process.platform === "win32" ? windows : undefined, archivo: join("datos", "llave.txt") };

let llave: Buffer | undefined;
export const olvidarLlave = () => void (llave = undefined);

function abrirLlave(): Buffer | undefined {
  if (llave) return llave;
  const { usar, archivo } = guardallaves;
  if (!usar || !existsSync(archivo)) return undefined;
  const abierta = usar("Unprotect", readFileSync(archivo, "utf-8").trim());
  return abierta ? (llave = Buffer.from(abierta, "base64")) : undefined;
}

/** La llave para cifrar: la que hay o, si no hay, una nueva. */
function llaveParaCifrar(): Buffer | undefined {
  const { usar, archivo } = guardallaves;
  if (!usar || abrirLlave()) return llave;
  const nueva = randomBytes(32);
  const cerrada = usar("Protect", nueva.toString("base64"));
  // se comprueba que se puede volver a abrir antes de cifrar nada con ella
  if (!cerrada || usar("Unprotect", cerrada) !== nueva.toString("base64")) return undefined;
  mkdirSync(dirname(archivo), { recursive: true });
  if (existsSync(archivo)) renameSync(archivo, archivo.replace(/\.txt$/, `-vieja-${Date.now()}.txt`)); // de otro usuario u otro ordenador: no se tira
  writeFileSync(archivo, cerrada + "\n", { mode: 0o600 });
  return (llave = nueva);
}

/** El texto cifrado. Si este ordenador no puede, el texto tal cual: es peor perder los datos que no cifrarlos. */
export function cifrar(texto: string): string {
  const k = llaveParaCifrar();
  if (!k) return texto;
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const datos = Buffer.concat([c.update(texto, "utf-8"), c.final()]);
  return MARCA + Buffer.concat([iv, c.getAuthTag(), datos]).toString("base64") + "\n";
}

/** Lo contrario. Lo que no está cifrado (lo de antes) sale igual. */
export function descifrar(texto: string): string {
  if (!estaCifrado(texto)) return texto;
  const k = abrirLlave();
  if (!k) throw new Error("está cifrado con otro usuario de Windows u otro ordenador");
  const b = Buffer.from(texto.slice(MARCA.length), "base64");
  const d = createDecipheriv("aes-256-gcm", k, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf-8");
}

/** Lo que lleva datos de personas o abre algo. Lo demás (precios, qué webs hay) se queda legible. */
const PRIVADOS = ["clientes.json", "material.json", "legales.json", "prueba-usuarios.json", "token-github.txt"];
export const esPrivado = (archivo: string) => PRIVADOS.some((f) => archivo.replaceAll("\\", "/") === `datos/${f}`);

/** Al abrir la app: lo que se guardó sin cifrar antes de existir esto. */
export function cifrarLoDeAntes() {
  for (const f of PRIVADOS) {
    const archivo = join("datos", f);
    if (!existsSync(archivo)) continue;
    const texto = readFileSync(archivo, "utf-8");
    if (estaCifrado(texto)) continue;
    const cifrado = cifrar(texto);
    if (!estaCifrado(cifrado)) return; // aquí no se puede
    writeFileSync(`${archivo}.nuevo`, cifrado, { mode: 0o600 });
    renameSync(`${archivo}.nuevo`, archivo);
  }
}
