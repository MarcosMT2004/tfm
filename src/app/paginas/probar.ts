// Pantalla «Probar un cambio»: elegir un campo del panel, escribir un valor y ver qué diría el Guardián,
// sin tocar GitHub ni la web publicada. El cambio se hace en una copia aparte de la copia de prueba.
// Sirve para enseñarlo en la defensa del TFM y para que Marcos compruebe un caso antes de entregar.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { leerConfig } from "../../cliente-torpe/config.js";
import { leerDatos } from "../../cliente-torpe/datos.js";
import { cambiarDatos, PEGADO_DE_WORD } from "../../cliente-torpe/mutaciones.js";
import { Campo, leerPanel, rutaTexto } from "../../cliente-torpe/panel.js";
import { buscarWeb, leerWebs, Web } from "../registro.js";
import { leerAprendido } from "../../cliente-torpe/aprendido.js";
import { lanzar, Tarea, todas } from "../tareas.js";
import { nombreEnElPanel } from "../reglas-por-tipo.js";
import { crudo, html, inicial, pagina, vacio } from "../vista.js";

const TIPOS_SENCILLOS = new Set(["string", "text", "rich-text", "code", "number", "date", "select", "boolean", "image", "file"]);

const sePuedeProbar = (w: Web) => !!(w.copia && w.config && existsSync(join(w.copia, ".pages.yml")) && existsSync(w.config));

/** Los campos sencillos del panel (un valor, no listas ni bloques), con su valor de hoy. */
function camposSencillos(w: Web): { campo: Campo; id: string; nombre: string; valor: string }[] {
  const cfg = leerConfig(w.config!);
  const panel = leerPanel(w.copia!, cfg.panel);
  const textoPanel = readFileSync(join(w.copia!, ".pages.yml"), "utf-8");
  // «Noticias › Título», como en el panel; si es de una lista, cuál («nº 2»), para no confundir dos iguales
  const nombrar = (id: string) => {
    const n = [...id.matchAll(/\[(\d+)\]/g)].map((m) => `nº ${Number(m[1]) + 1}`).join(", ");
    return nombreEnElPanel(textoPanel, { campo: id }) + (n ? ` (${n})` : "");
  };
  const vistos = new Set<string>();
  return panel.campos
    .filter((c) => TIPOS_SENCILLOS.has(c.def.type) && !c.def.list)
    .map((c) => {
      let v: any = leerDatos(join(w.copia!, c.archivo), c.formato);
      for (const p of c.ruta) v = v?.[p];
      const id = rutaTexto(c);
      return { campo: c, id, nombre: nombrar(id), valor: v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v) };
    })
    .filter((x) => !vistos.has(x.id) && vistos.add(x.id));
}

// Ronda 5, mejora 8: los cambios raros típicos de un cliente, con un clic (salen de los que prueba el Cliente Torpe)
const EJEMPLOS: [string, string][] = [
  ["Vacío", ""],
  ["Pegado de Word", PEGADO_DE_WORD],
  ["Palabra larguísima", "Superextraordinariamentebonitoyespectacularmentelarguisimo"],
  ["Correo largo", "informacion.asociacion.productores@federaciondeasociaciones.org"],
  ["Con código", "<b>hola</b>"],
  ["Decimal", "5.5"],
  ["Con emojis", "¡Oferta! 🎉🎉🎉"],
];

export function formularioProbar(webId?: string, error?: string, valores: Record<string, string> = {}, aprendidoAhora?: string): string {
  const aprendidos = leerAprendido();
  const webs = leerWebs().filter(sePuedeProbar);
  const w = webId ? buscarWeb(webId) : webs.length === 1 ? webs[0] : undefined; // si solo hay una, ya está elegida
  const campos = w && sePuedeProbar(w) ? camposSencillos(w) : [];
  const elegido = campos.find((c) => c.id === valores.campo) ?? campos[0];
  return pagina({
    titulo: "Probar un cambio",
    seccion: "probar",
    cuerpo: html`
      <div class="banda"><div class="encabezado"><div>
        <h1>Probar un cambio</h1>
        <p class="subtitulo">Haz un cambio como si fueras el cliente y mira qué diría el Guardián. Se prueba en una copia.</p>
      </div></div></div>
      ${error ? html`<p class="error">${error}</p>` : ""}
      ${aprendidoAhora !== undefined ? html`<p class="aviso-caja">${aprendidoAhora === "0" ? "Ese caso ya estaba aprendido." : "Aprendido. A partir de ahora, ese valor se puede probar en los campos del mismo tipo de todas las webs."}</p>` : ""}
      <div class="probar-columnas"><div>
      ${
        !webs.length
          ? vacio("Pruébalo con un bar inventado", "Aquí harás cambios en una copia de tus webs, y todavía no hay ninguna. Mientras tanto, rompe la de este bar.", ["/herramientas/demo?prueba=foto", "Probar con el bar"], "sin-copia")
          : html`
        <nav class="elegir-web" aria-label="Elige una web">${webs.map((x) => html`<a href="/probar?web=${x.id}"${crudo(x.id === w?.id ? ' aria-current="true"' : "")}>${inicial(x.nombre)}${x.nombre}</a>`)}</nav>
        ${w ? "" : html`<p class="nota">Elige en qué web quieres probar.</p>`}
        ${
          w && campos.length
            ? html`
        <form class="formulario" method="post" action="/probar" data-espera="Revisando…">
          <input type="hidden" name="web" value="${w.id}">
          <div class="campo">
            <label for="campo">Campo del panel</label>
            <select id="campo" name="campo">${campos.map((c) => html`<option value="${c.id}" data-valor="${c.valor}" ${c.id === elegido?.id ? "selected" : ""}>${c.nombre}</option>`)}</select>
            <div class="ayuda">${campos.length} campos de un solo valor. Las listas y los bloques los prueba la app al preparar la web.</div>
          </div>
          <div class="campo">
            <label for="valor">Valor nuevo</label>
            <textarea id="valor" name="valor" spellcheck="false" placeholder="Escribe lo que pondría el cliente">${valores.valor ?? elegido?.valor ?? ""}</textarea>
            <div class="ejemplos" role="group" aria-label="Ejemplos rápidos">${EJEMPLOS.map(([t, v]) => html`<button type="button" class="boton boton-chico" data-ejemplo="${v}">${t}</button>`)}</div>
            <div class="ayuda">Pulsa un ejemplo para ponerlo, o escribe lo que quieras. En una foto, escribe una que no existe.</div>
          </div>
          <div><button class="boton boton-principal" type="submit">Revisar con el Guardián</button></div>
        </form>`
            : w
              ? vacio("Esta web no tiene copia aquí", "Vuelve a añadirla para hacer su copia de prueba en este ordenador.", ["/anadir", "Añadir web"], "sin-copia")
              : ""
        }`
      }
      </div>${
        aprendidos.length
          ? html`<details class="bloque aprendido"><summary>Lo que ha aprendido de fallos reales (${aprendidos.length})</summary>
      <p class="nota">Valores que frenó el Guardián en alguna web. Se pueden probar en las demás.</p>
      <div class="envoltura-tabla"><table class="tabla">
        <thead><tr><th>Tipo de campo</th><th>Valor</th><th>Por qué se frenó</th><th>Dónde</th></tr></thead>
        <tbody>${aprendidos.map((a) => html`<tr><td>${({ number: "Número", string: "Texto", boolean: "Sí o no", date: "Fecha", image: "Foto", file: "Archivo", rich_text: "Texto con formato", text: "Texto largo" } as Record<string, string>)[a.tipo] ?? a.tipo}</td><td><code>${JSON.stringify(a.valor).slice(0, 80)}</code></td><td>${a.motivo}</td><td class="nota">${a.web}</td></tr>`)}</tbody>
      </table></div></details>`
          : ""
      }</div>`,
  });
}

export function probar(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  const w = v.web ? buscarWeb(v.web) : undefined;
  if (!w || !sePuedeProbar(w)) return { error: "Elige una web con copia de prueba." };
  const c = camposSencillos(w).find((x) => x.id === v.campo);
  if (!c) return { error: "Ese campo no está en el panel." };
  // el Guardián trabaja siempre en resultados/tmp/guardian: una prueba cada vez
  if (todas().some((t) => t.webId.startsWith("probar-") && t.estado === "en-curso")) return { error: "Ya hay una prueba en curso. Espera a que termine (menos de un minuto)." };
  const valor = v.valor ?? "";
  // el valor se guarda como lo haría Pages CMS: número en los campos número, sí/no en las casillas
  let nuevo: unknown = valor;
  if (c.campo.def.type === "number" && valor.trim() !== "" && !isNaN(Number(valor.replace(",", ".")))) nuevo = Number(valor.replace(",", "."));
  if (c.campo.def.type === "boolean") nuevo = /^(true|sí|si|1)$/i.test(valor.trim());
  if (valor === "" ) nuevo = undefined;

  const carpeta = resolve("resultados/tmp/probar", w.id);
  const despues = join(carpeta, "despues");
  rmSync(carpeta, { recursive: true, force: true });
  mkdirSync(carpeta, { recursive: true });
  cpSync(w.copia!, despues, { recursive: true, filter: (f) => !/[\\/](node_modules|\.git)([\\/]|$)/.test(f) });
  cambiarDatos(despues, c.campo.archivo, c.campo.formato, c.campo.ruta, () => nuevo);
  const aviso = join(carpeta, "aviso.md");
  return {
    tarea: lanzar({
      titulo: `Probar en ${w.nombre}: ${c.campo.def.label ?? c.campo.def.name}`,
      webId: `probar-${w.id}`,
      pasos: [{ titulo: "Guardián", orden: process.execPath, args: [resolve("node_modules/tsx/dist/cli.mjs"), "src/guardian/main.ts", "--web", w.config!, "--antes", w.copia!, "--despues", despues, "--informe", aviso, "--json", join(carpeta, "resultado.json")], codigosBien: [1] }],
      aviso,
    }),
  };
}

export function leerAviso(ruta?: string): string | undefined {
  return ruta && existsSync(ruta) ? readFileSync(ruta, "utf-8") : undefined;
}
