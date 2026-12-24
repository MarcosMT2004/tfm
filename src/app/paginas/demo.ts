// «Enséñalo» (ronda 11, función 3): una web inventada que cualquiera puede romper delante de otra persona. A la
// izquierda, el panel del cliente; a la derecha, la web tal como quedaría, al momento. Al guardar, la revisa el
// Guardián de verdad (el mismo programa que en GitHub). Sirve para la defensa del TFM y para enseñárselo a un
// cliente: no necesita internet, ni GitHub, ni datos de nadie.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pagina as paginaDeLaWeb } from "../../../plantillas/demo/build.mjs";
import { lanzar, todas, type Tarea } from "../tareas.js";
import { crudo, html, type Html } from "../vista.js";
import { pantalla } from "./comun.js";

const DEMO = join("plantillas", "demo");
const publicada = () => JSON.parse(readFileSync(join(DEMO, "datos", "inicio.json"), "utf-8"));
const ID_DEMO = "probar-demo"; // «probar-»: el Guardián trabaja en una sola carpeta, así que una prueba cada vez

/** Lo escrito en el formulario, guardado como lo haría Pages CMS: un campo vacío no se guarda. */
function datosDe(v: Record<string, string>): Record<string, unknown> {
  const d = publicada();
  const t = (k: string) => (v[k] === undefined ? undefined : v[k].slice(0, 2000)) || undefined;
  return JSON.parse(
    JSON.stringify({
      titulo: t("titulo"), lema: t("lema"), foto: t("foto"), presentacion: t("presentacion"),
      platos: d.platos.map((_: unknown, i: number) => ({ nombre: t(`plato${i}`), precio: t(`precio${i}`) })),
      correo: t("correo"),
    }),
  );
}
const deLaWeb = (d: any): Record<string, string> => ({ titulo: d.titulo, lema: d.lema, foto: d.foto, presentacion: d.presentacion, correo: d.correo, ...Object.fromEntries(d.platos.flatMap((p: any, i: number) => [[`plato${i}`, p.nombre], [`precio${i}`, p.precio]])) });

/** La web mientras se escribe. El marco va cerrado (sandbox): lo que se pegue no puede tocar la app. */
export function vistaDemo(v: Record<string, string>): string {
  const css = readFileSync(join(DEMO, "css", "estilo.css"), "utf-8");
  return paginaDeLaWeb(datosDe(v)).replace('<link rel="stylesheet" href="/css/estilo.css">', `<style>${css}</style>`).replaceAll('src="/img/subidas/', 'src="/herramientas/demo/img/');
}
export const fotoDemo = (nombre: string): Buffer | undefined => {
  const f = join(DEMO, "img", "subidas", nombre);
  return existsSync(f) ? readFileSync(f) : undefined;
};

// en el panel de verdad la foto se elige de la biblioteca, no se escribe su dirección
const FOTOS: [string, string][] = [["/img/subidas/bodegon.jpg", "El bodegón de siempre"], ["/img/subidas/IMG_2041.jpg", "IMG_2041.jpg (ya borrada)"]];

// Cosas que hacen los clientes de verdad (salen del estudio de cambios reales y del Cliente Torpe)
const PRUEBAS: Record<string, Record<string, string>> = { foto: { foto: FOTOS[1][0] } }; // con lo que puede llegar ya puesto desde la bienvenida
const TRASTADAS: [string, Record<string, string>][] = [
  ["Un nombre muy largo", { titulo: "Restaurante Casa Olmo de Madridejos" }],
  ["Una foto que ya no está", { foto: FOTOS[1][0] }],
  ["Texto pegado de Word", { presentacion: "Abrimos también los lunes. <!--[if gte mso 9]> Normal 0 21" }],
  ["Un precio con letras", { precio1: "según mercado" }],
  ["Dejar el correo vacío", { correo: "" }],
  ["Un cambio normal", { lema: "Cocina manchega y vinos de aquí" }],
];

export function paginaDemo(error?: string, escrito?: Record<string, string>, prueba = ""): string {
  const hoy = deLaWeb(publicada());
  const v = escrito ?? { ...hoy, ...(Object.hasOwn(PRUEBAS, prueba) ? PRUEBAS[prueba] : {}) };
  const campo = (k: string, t: string) => html`<div class="campo"><label for="${k}">${t}</label><input type="text" id="${k}" name="${k}" value="${v[k] ?? ""}" maxlength="2000" autocomplete="off"></div>`;
  return pantalla(
    "Enséñalo",
    "Un bar inventado. Escribe como si fueras el dueño y mira cómo queda su web. Al guardar, la revisa el Guardián.",
    html`${error ? html`<p class="error">${error}</p>` : ""}<div class="demo">
      <form class="formulario" method="post" action="/herramientas/demo" data-vista="/herramientas/demo/vista" data-espera="Revisando…">
        <div class="trastadas" role="group" aria-label="Pruébalo con un clic">${TRASTADAS.map(([t, x]) => html`<button type="button" class="boton" data-poner="${JSON.stringify({ ...hoy, ...x })}">${t}</button>`)}<button type="button" class="boton boton-texto" data-poner="${JSON.stringify(hoy)}">Dejarlo como estaba</button></div>
        <div class="panel-demo"><h2>El panel del bar</h2>
          ${campo("titulo", "Nombre del bar")}<div class="campo"><label for="foto">Foto</label><select id="foto" name="foto">${FOTOS.map(([ruta, nombre]) => html`<option value="${ruta}"${v.foto === ruta ? crudo(" selected") : ""}>${nombre}</option>`)}</select></div>
          ${campo("lema", "Frase")}
          <div class="campo"><label for="presentacion">Presentación</label><textarea id="presentacion" name="presentacion" rows="3" maxlength="2000">${v.presentacion ?? ""}</textarea></div>
          ${[0, 1, 2].map((i) => html`<div class="campo-doble">${campo(`plato${i}`, `Plato ${i + 1}`)}${campo(`precio${i}`, "Precio")}</div>`)}
          ${campo("correo", "Correo")}
        </div>
        <p class="barra-envio"><button class="boton boton-principal boton-grande" type="submit">Guardar como el cliente</button><span class="nota">El Guardián lo revisa en unos segundos.</span></p>
      </form>
      <div class="lado-demo"><div class="hoja-previa movil-demo"><iframe title="La web del bar en un móvil" src="/herramientas/demo/vista?${new URLSearchParams(v).toString()}" sandbox></iframe></div><p class="nota">Así quedaría la web si nadie lo revisara.</p></div>
    </div>`,
  );
}

const movil = (titulo: string, d: Record<string, string>): Html => html`<figure><div class="hoja-previa movil-demo"><iframe title="${titulo}" src="/herramientas/demo/vista?${new URLSearchParams(Object.entries(d).filter(([, v]) => v !== undefined)).toString()}" sandbox tabindex="-1"></iframe></div><figcaption>${titulo}</figcaption></figure>`;

/** El bar, bien o con la foto que falta: el ejemplo de la bienvenida. */
export const movilDeEjemplo = (titulo: string, roto: boolean): Html => movil(titulo, { ...deLaWeb(publicada()), ...(roto ? PRUEBAS.foto : {}) });

/** Tras la revisión, los dos móviles: lo que quería el dueño y lo que ven sus clientes. */
export function movilesDemo(frenado: boolean): Html {
  const f = join("resultados", "tmp", "probar", "demo", "despues", "datos", "inicio.json");
  const nuevo = existsSync(f) ? deLaWeb(JSON.parse(readFileSync(f, "utf-8"))) : deLaWeb(publicada());
  return html`<div class="dos-moviles${frenado ? " con-freno" : ""}">${frenado ? html`${movil("Lo que ha guardado el dueño", nuevo)}${movil("Lo que ven sus clientes: la web sigue bien", deLaWeb(publicada()))}` : html`${movil("Antes", deLaWeb(publicada()))}${movil("Lo que ven ahora sus clientes", nuevo)}`}</div>`;
}

export function guardarDemo(v: Record<string, string>): { tarea?: Tarea; error?: string } {
  if (todas().some((t) => t.webId.startsWith("probar-") && t.estado === "en-curso")) return { error: "Ya hay una prueba en curso. Espera unos segundos." };
  const carpeta = resolve("resultados/tmp/probar", "demo");
  const despues = join(carpeta, "despues");
  rmSync(carpeta, { recursive: true, force: true });
  mkdirSync(carpeta, { recursive: true });
  cpSync(DEMO, despues, { recursive: true, filter: (f) => !/[\\/]dist([\\/]|$)/.test(f) });
  writeFileSync(join(despues, "datos", "inicio.json"), JSON.stringify(datosDe(v), null, 2) + "\n");
  const aviso = join(carpeta, "aviso.md");
  return {
    tarea: lanzar({
      titulo: "Casa Olmo: el dueño ha guardado un cambio",
      webId: ID_DEMO,
      pasos: [{ titulo: "Guardián", orden: process.execPath, args: [resolve("node_modules/tsx/dist/cli.mjs"), "src/guardian/main.ts", "--web", "webs/demo.json", "--antes", resolve(DEMO), "--despues", despues, "--informe", aviso, "--json", join(carpeta, "resultado.json")], codigosBien: [1] }],
      aviso,
    }),
  };
}
