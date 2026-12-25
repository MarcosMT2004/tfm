// Antes de instalar o generar una web que se añade: ¿ejecuta programas que podrían leer todo el ordenador? Si es así y
// no se ha marcado «Me fío de quien la hizo», se para aquí, sin haber ejecutado nada. Paso aparte de «Añadir web».
import { comoSeGenera } from "../como-se-genera.js";
import { PIDE_CONFIANZA, programasSinLimite } from "../limites.js";

const [copia, orden = ""] = process.argv.slice(2);
try {
  const hay = programasSinLimite(copia, comoSeGenera(copia, orden).construir);
  if (hay.length) throw new Error(`Esta web ejecuta programas que podrían leer cualquier archivo de tu ordenador: ${hay.join(" y ")}. No se ha ejecutado ninguno.\nQué hacer: ${PIDE_CONFIANZA}`);
  console.log("Puede generarse sin salir de su carpeta.");
} catch (e: any) {
  console.error(e.message);
  process.exit(1);
}
