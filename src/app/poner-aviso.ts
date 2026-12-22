// Ronda 8, función 3: los archivos que hay que cambiar en una web para que tenga el aviso con fechas
// (src/guardian/aviso-web.ts explica qué es). No escribe nada: la app los propone en GitHub.
import { conAvisoEnElPanel, conEtiqueta, dondeSePublica, guionDelAviso, PUEDE_SER_PAGINA } from "../guardian/aviso-web.js";
import { textoDelPanel } from "../cliente-torpe/panel.js";
import type { ArchivoDelRepo } from "./contenido-web.js";

const NO_ES_LA_WEB = /(^|\/)(node_modules|\.[^/]+|tests?|docs?|coverage)\/|\.(test|spec|config)\.\w+$/;

export interface CambiosDelAviso {
  archivos: Map<string, Buffer>;
  /** En qué archivos se ha puesto la línea que lo carga. */
  paginas: string[];
}

export async function archivosDelAviso(web: { archivos: ArchivoDelRepo[]; salida: string; panel: string; color: string; leer: (rutas: string[]) => Promise<Map<string, string>> }): Promise<CambiosDelAviso> {
  const rutas = web.archivos.map((a) => a.ruta);
  const media = textoDelPanel(web.panel)?.media;
  const m = Array.isArray(media) ? media[0] : media;
  const medios = typeof m === "string" ? { input: m, output: `/${m.replace(/^\//, "")}` } : m;
  const sitio = dondeSePublica(rutas, web.salida, medios);
  if (!sitio) throw new Error("No se sabe en qué carpeta poner el aviso para que se publique (no hay «public» ni «static»).");
  const ruta = (f: string) => (sitio.carpeta ? `${sitio.carpeta}/${f}` : f);
  const panel = conAvisoEnElPanel(web.panel, ruta("aviso.json"));
  if (!panel) throw new Error("El panel de esta web ya tiene el aviso con fechas (o no se ha podido leer su lista de apartados).");
  // la salida que se genera al publicar no se toca: se cambia lo que la genera
  const generada = web.salida === "." ? [] : [`${web.salida}/`];
  const candidatos = web.archivos.filter((a) => PUEDE_SER_PAGINA.test(a.ruta) && a.bytes < 400_000 && !NO_ES_LA_WEB.test(a.ruta) && !generada.some((g) => a.ruta.startsWith(g))).map((a) => a.ruta);
  const archivos = new Map<string, Buffer>();
  const paginas: string[] = [];
  for (const [r, texto] of await web.leer(candidatos)) {
    const nuevo = conEtiqueta(r, texto, `${sitio.url}/aviso.js`);
    if (nuevo === undefined) continue;
    archivos.set(r, Buffer.from(nuevo));
    paginas.push(r);
  }
  if (!paginas.length) throw new Error("No se ha encontrado dónde acaba la página (</body>) en el código de la web: hay que poner la línea a mano.");
  archivos.set(".pages.yml", Buffer.from(panel));
  archivos.set(ruta("aviso.js"), Buffer.from(guionDelAviso(web.color)));
  if (!rutas.includes(ruta("aviso.json"))) archivos.set(ruta("aviso.json"), Buffer.from('{\n  "texto": ""\n}\n'));
  return { archivos, paginas };
}
