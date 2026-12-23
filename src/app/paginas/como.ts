// Mejora 8 (12-12): «Cómo funciona», una pantalla para explicar el Guardián en un minuto (por ejemplo, al
// tribunal): los tres pasos con las cifras reales de las pruebas y la puerta con dos cambios de ejemplo.
import { existsSync, readFileSync } from "node:fs";
import { cambiosDelCliente, estadoWeb } from "../estado.js";
import type { Paso } from "../github.js";
import { puerta } from "../puerta.js";
import { leerWebs } from "../registro.js";
import { cuantos, html, pagina, num } from "../vista.js";

/** Los casos de prueba del Guardián (resultados/guardian/README.md): cuántos acierta de cuántos. */
export function casosGuardian(): { aciertos: number; total: number } {
  const f = "resultados/guardian/README.md";
  const filas = existsSync(f) ? readFileSync(f, "utf-8").split("\n").filter((l) => l.startsWith("|")).slice(2).map((l) => l.split("|").slice(1, -1).map((c) => c.trim())) : [];
  return { aciertos: filas.filter((x) => x[4] === "✅").length, total: filas.length };
}

// Dos cambios de ejemplo, inventados pero como los de verdad (el del decimal pasó en la copia de Ajat).
const ejemplo = (estado: Paso["estado"], campo: string, antes: string, despues: string): Paso => ({
  id: 0, url: "", fecha: "", rama: "contenido", titulo: "", autor: "", estado,
  resultado: { version: 1, web: "", fecha: "", veredicto: estado as any, cambios: [{ campo, antes, despues }], nuevas: [], borradas: [], fotosNuevas: [], fotosBorradas: [], avisos: [], segundos: 0 },
});
const FRENADO = ejemplo("frenado", "Orden en la lista (1 = el primero)", "«5»", "«5.5»");
const PUBLICADO = ejemplo("publicado", "Teléfono", "«600 123 456»", "«600 123 457»");

export async function comoFunciona(): Promise<string> {
  const estados = await Promise.all(leerWebs().map((w) => estadoWeb(w)));
  const medidas = estados.filter((e) => e.resumen && e.conReglas);
  const probados = medidas.reduce((n, e) => n + e.resumen!.probados, 0); // solo las webs que se cuentan al lado
  const hoy = medidas.reduce((n, e) => n + e.resumen!.rompenRealistas, 0);
  const luego = medidas.reduce((n, e) => n + e.conReglas!.rompenRealistas, 0);
  const evita = hoy ? Math.round((1 - luego / hoy) * 100) : 0;
  const reales = estados.flatMap((e) => cambiosDelCliente(e.pasos));
  const { aciertos, total } = casosGuardian();
  return pagina({
    titulo: "Cómo funciona",
    cuerpo: html`
      <div class="banda"><div class="encabezado"><div>
        <h1>Cómo funciona el Guardián</h1>
        <p class="subtitulo">Para que una web no se rompa cuando el cliente la edita desde su panel. Sin inteligencia artificial: pruebas y reglas que se pueden explicar.</p>
      </div></div></div>
      <ol class="como como-grande">
        <li><strong>1. Probar</strong>Antes de entregar la web, el Cliente Torpe prueba en una copia los cambios raros que podría hacer el cliente: textos larguísimos, decimales, fotos de móvil…<span class="como-cifra"><b>${probados.toLocaleString("es-ES")}</b> cambios probados en ${medidas.length} webs</span></li>
        <li><strong>2. Poner reglas</strong>Con lo que rompe la web se preparan reglas para su panel, y el cliente ya no puede guardar eso.<span class="como-cifra"><b>${evita} %</b> de los fallos evitados (${hoy} → ${luego})</span></li>
        <li><strong>3. Vigilar</strong>Lo que las reglas no pueden impedir lo frena el Guardián: revisa cada cambio antes de publicarlo y, si rompe algo, la web sigue igual y se avisa al cliente.<span class="como-cifra"><b>${aciertos} de ${total}</b> casos de prueba acertados${reales.length ? html`, ${cuantos(reales.length, "cambio real revisado", "cambios reales revisados")}` : ""}</span></li>
      </ol>
      <h2>La puerta</h2>
      <p class="nota">Cada cambio del cliente pasa por el Guardián. Si rompe algo, se queda fuera y la web no cambia.</p>
      ${puerta(FRENADO)}
      <p class="nota">Si no rompe nada, pasa y se publica solo.</p>
      ${puerta(PUBLICADO)}
      <p class="tras-lista"><a href="/cifras">Ver todos los resultados</a></p>`,
  });
}
