// Herramienta «Ponerle panel a una web» (ronda 10, función 1): la pantalla. Lo que hace está en src/panelizar.
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { idDe } from "../../nueva-web.js";
import { type InformePanel, noVale } from "../../panelizar/main.js";
import { DIBUJOS_ESTADO } from "../iconos.js";
import { repoDesde } from "../registro.js";
import { enCurso, lanzar, type Paso, type Tarea } from "../tareas.js";
import { bloque, cuantos, fecha, html, mayuscula, type Html } from "../vista.js";
import { pantalla, TSX } from "./herramientas.js";

const PANELES = join("datos", "cache", "paneles");
const leer = (id: string): InformePanel | undefined => {
  const f = join(PANELES, id, "informe.json");
  return /^[a-z0-9-]+$/.test(id) && existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : undefined;
};
export const portadaDelPanel = (id: string) => (leer(id) && existsSync(join(PANELES, id, "portada.jpg")) ? readFileSync(join(PANELES, id, "portada.jpg")) : undefined);

export function paginaPonerPanel(error?: string, v: Record<string, string> = {}): string {
  const hechas = (existsSync(PANELES) ? readdirSync(PANELES) : []).flatMap((id) => (leer(id) ? [{ id, r: leer(id)! }] : [])).sort((a, b) => b.r.fecha.localeCompare(a.r.fecha));
  return pantalla(
    "Ponerle panel a una web",
    "Una web hecha en HTML, con sus textos, fotos y tarjetas listos para que el cliente los cambie solo. Se ve exactamente igual.",
    html`${error ? html`<p class="error" role="alert">${error}</p>` : ""}
      <form class="formulario" method="post" action="/herramientas/panel" data-espera="Empezando…">
        <div class="campo"><label for="origen">Carpeta del ordenador o repositorio de GitHub</label><input type="text" id="origen" name="origen" required placeholder="C:\\Webs\\bar-pepe  o  usuario/bar-pepe" value="${v.origen ?? ""}" autocomplete="off" spellcheck="false"><div class="ayuda">La carpeta donde está el index.html. No se toca: se hace una nueva al lado.</div></div>
        <div class="campo"><label for="nombre">Nombre del cliente</label><input type="text" id="nombre" name="nombre" required placeholder="Bar Pepe" value="${v.nombre ?? ""}" maxlength="60"></div>
        <div><button class="boton boton-principal" type="submit">Ponerle panel</button></div>
      </form>
      ${hechas.length ? html`<h2>Webs con panel nuevo</h2><ul class="propuestas">${hechas.map(({ id, r }) => html`<li><div><strong>${r.nombre}</strong><p>${mayuscula(cuantos(r.paginas.length, "página", "páginas"))} · ${fecha(r.fecha, false)}</p></div><a class="boton" href="/herramientas/panel/${id}">Ver</a></li>`)}</ul>` : ""}`,
  );
}

export function ponerPanelTarea(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  const [origen, nombre] = [(v.origen ?? "").trim().replace(/^"|"$/g, ""), (v.nombre ?? "").trim()];
  const id = idDe(nombre);
  if (!id) return { error: "Escribe el nombre del cliente." };
  const local = existsSync(origen) && statSync(origen).isDirectory() ? resolve(origen) : undefined;
  const repo = local ? undefined : repoDesde(origen);
  if (!local && !repo) return { error: "No encuentro esa carpeta en este ordenador, ni parece un repositorio de GitHub («usuario/web»)." };
  const pega = local && noVale(local);
  if (pega) return { error: pega };
  // un repositorio se copia antes; la web nueva queda junto a la carpeta de esta herramienta
  const copia = join("datos", "cache", "paneles-copia", id);
  const de = local ?? copia;
  const salida = local ? `${local}-con-panel` : resolve("..", `web-${id}-con-panel`);
  if (existsSync(salida) && readdirSync(salida).length) return { error: `Ya existe ${salida}. Bórrala o cámbiale el nombre si quieres repetirlo: aquí no se pisa nada.` };
  const tareaId = `panel-${id}`;
  const ya = enCurso(tareaId);
  if (ya) return { tarea: ya };
  const pasos: Paso[] = [];
  if (repo) {
    rmSync(copia, { recursive: true, force: true });
    pasos.push({ titulo: "Copiar la web", orden: process.execPath, args: [resolve("src/app/clonar.mjs"), repo, copia], conToken: true });
  }
  pasos.push({ titulo: "Crear el panel y comprobar que se ve igual", orden: process.execPath, args: [TSX, "src/panelizar/main.ts", "--origen", de, "--salida", salida, "--nombre", nombre, "--informe", join(PANELES, id)] });
  return { tarea: lanzar({ titulo: `Ponerle panel a ${nombre}`, webId: tareaId, pasos, resultado: { url: `/herramientas/panel/${id}`, texto: "Ver el panel" } }) };
}

/** Un campo, dibujado como lo verá el cliente. Los del diseño («_1») no salen. */
function campo(c: any): Html {
  if (c.list) return html`<div class="muestra-lista"><strong>${c.label}</strong><small>Se pueden añadir, quitar y ordenar</small><div>${(c.fields as any[]).filter((f) => !f.hidden).map(campo)}</div></div>`;
  if (c.fields) return html`${(c.fields as any[]).map(campo)}`;
  return html`<span class="muestra-campo${c.type === "image" ? " es-foto" : c.type === "text" ? " es-largo" : ""}">${c.label}</span>`;
}

export function paginaPanelHecho(id: string): string | undefined {
  const r = leer(id);
  if (!r) return undefined;
  const distintas = r.paginas.filter((p) => p.igual === false);
  const sin = r.paginas.filter((p) => r.sinTocar.includes(p.ruta));
  const suma = (k: "campos" | "listas" | "fotos") => r.paginas.reduce((n, p) => n + p[k], 0);
  const carpeta = basename(r.salida);
  return pantalla(
    r.nombre,
    `Panel creado el ${fecha(r.fecha)}.`,
    html`${
        distintas.length
          ? bloque("aviso", `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.aviso}</svg>`, "Mira estas páginas", `Algo no está en el mismo sitio en ${distintas.map((p) => p.ruta).join(", ")}. Compáralas con la web vieja antes de subirla.`)
          : bloque("bien", `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.bien}</svg>`, "Se ve igual que antes", `Se ha medido cada cosa de ${cuantos(Math.min(r.paginas.length, 30), "página", "páginas")}, la vieja y la nueva: todo está en su sitio.`, [[suma("campos"), "campos"], [suma("listas"), "listas"]])
      }
      <section class="panel-hecho"><img src="/herramientas/panel/${id}/portada.jpg" alt="Portada de ${r.nombre}" width="1280" height="800">
      <div><h2>Cómo publicarla</h2><ol class="pasos-panel">
        <li><strong>Sube la carpeta a GitHub</strong><span>Está en <code>${dirname(r.salida)}</code> y se llama <code>${carpeta}</code>. Repositorio privado, en la rama <code>main</code>. Las órdenes están en su LEEME.md.</span></li>
        <li><strong>Conéctala en Cloudflare</strong><span>Rama <code>main</code>, orden <code>node build.mjs</code> y carpeta <code>dist</code>.</span></li>
        <li><strong>Añádela a la app</strong><span>El panel y el Guardián van dentro. En <a href="/anadir">Añadir web</a> salen los pasos que quedan, uno a uno.</span></li>
      </ol></div></section>
      <h2>Lo que podrá cambiar el cliente</h2>
      <div class="muestra-panel">${r.panel.map((c) => html`<details${r.panel.indexOf(c) === 0 ? " open" : ""}><summary>${c.label}</summary><div>${(c.fields as any[]).map((a) => html`<section><h3>${a.label}</h3><div class="muestra-campos">${campo(a)}</div></section>`)}</div></details>`)}</div>
      ${sin.length ? html`<p class="nota">Sin panel, porque no salían igual: ${sin.map((p) => p.ruta).join(", ")}. Siguen en la web tal como estaban.</p>` : ""}
      ${r.fijos.length ? html`<section class="bloque"><h2>Lo que se queda en el código</h2><p>Textos mezclados con el diseño. Se cambian a mano en <code>paginas/</code>.</p><ul class="corregir">${r.fijos.slice(0, 12).map((f) => html`<li>${f.texto.length > 90 ? `${f.texto.slice(0, 87)}…` : f.texto} <small>${f.pagina}</small></li>`)}</ul></section>` : ""}
      <p class="nota">Puedes cambiar el nombre de cualquier apartado en <code>.pages.yml</code> («label»). El menú, los formularios, el logo y los adornos no están en el panel a propósito.</p>`,
  );
}
