// Genera la web: junta cada página de paginas/ con lo que el cliente escribe en su panel (datos/*.json) y la deja
// en dist/. Sin dependencias: solo Node. Se lanza con «node build.mjs» (lo mismo hacen la publicación y el Guardián).
//
// En las páginas:  {{seccion.campo}}  un texto     {{&campo}}  un texto con **negrita**, enlaces y saltos de línea
//                  {{@campo}}         un enlace    {{#lista}} … {{/lista}}  se repite con cada elemento
//                  {{~_1}}            algo del diseño que cambia en cada elemento (el icono); si falta, el del primero
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

// Todo lo que viene del panel se escapa: si el cliente pega «<script>», sale como texto y no se ejecuta.
const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Solo enlaces normales: nada de «javascript:». */
const enlace = (u) => (/^\s*(https?:|tel:|mailto:|sms:|[^:]*$|[/#.?])/i.test(String(u ?? "")) ? esc(u) : "#");

/** «**negrita**», «*cursiva*», «[texto](enlace)» y saltos de línea, a HTML. */
export function aHtml(texto) {
  return esc(texto)
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${enlace(u.replace(/&amp;/g, "&").replace(/&quot;/g, '"'))}">${t}</a>`)
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/\r?\n/g, "<br>");
}

const buscar = (datos, camino) => camino.split(".").reduce((o, k) => o?.[k], datos);

/** Rellena una página con sus datos. Dentro de una lista, los campos son los de cada elemento. */
export function pintar(plantilla, datos, primero = {}) {
  let salida = "";
  let resto = plantilla;
  for (;;) {
    const m = resto.match(/\{\{([#&@~]?)([\w.]+)\}\}/);
    if (!m) return salida + resto;
    salida += resto.slice(0, m.index);
    resto = resto.slice(m.index + m[0].length);
    const valor = buscar(datos, m[2]);
    if (m[1] === "#") {
      // una lista puede llevar otra dentro con el mismo nombre: se cuenta hasta dar con su cierre
      let abiertas = 1;
      let fin = 0;
      for (const x of resto.matchAll(new RegExp(`\\{\\{([#/])${m[2].replace(/\./g, "\\.")}\\}\\}`, "g"))) {
        abiertas += x[1] === "#" ? 1 : -1;
        if (!abiertas) {
          fin = x.index;
          break;
        }
      }
      const [uno, separador = ""] = cortar(resto.slice(0, fin));
      salida += (Array.isArray(valor) ? valor : []).map((v) => pintar(uno, v, valor[0])).join(separador);
      resto = resto.slice(fin + `{{/${m[2]}}}`.length);
    } else salida += m[1] === "~" ? esc(valor ?? primero[m[2]]) : m[1] === "&" ? aHtml(valor ?? "") : m[1] === "@" ? enlace(valor) : esc(valor);
  }
}

/** Lo que se repite y lo que va entre uno y otro (saltos de línea): «…{{|}}…». Vale el último, que es el de esta lista. */
function cortar(t) {
  const i = t.lastIndexOf("{{|}}");
  return i < 0 ? [t] : [t.slice(0, i), t.slice(i + 5)];
}

function todos(dir, base = "") {
  return readdirSync(join(dir, base), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? todos(dir, join(base, e.name)) : [join(base, e.name)]));
}

function generar() {
  const leer = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : {});
  const general = leer("datos/general.json");
  rmSync("dist", { recursive: true, force: true });
  cpSync("publico", "dist", { recursive: true });
  for (const pagina of todos("paginas")) {
    const nombre = pagina.split("\\").join("/");
    const datos = leer(`datos/${nombre.replace(/\.html?$/, "").replace(/\//g, "-")}.json`);
    mkdirSync(dirname(join("dist", nombre)), { recursive: true });
    writeFileSync(join("dist", nombre), pintar(readFileSync(join("paginas", nombre), "utf-8"), { ...datos, general }));
  }
  console.log("Web generada en dist/");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) generar();
