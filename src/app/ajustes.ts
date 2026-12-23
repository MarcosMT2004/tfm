// Los ajustes del Guardián de cada web (24-12), con casillas en vez de editar archivos. Se guardan donde siempre:
//   .guardian.json   qué quiere ver Marcos antes («delicados»), frases que no pueden faltar y su marca
//   guardian.yml     AVISOS_AL_CLIENTE: si el cliente recibe correo también cuando se publica con avisos
//   informe-mes.yml  INFORME_AL_CLIENTE: si el informe del mes le llega a él o solo a Marcos
// Aquí se leen y se escriben; la pantalla está en paginas/ajustes.ts.
import { type CampoPanel, textoDelPanel } from "../cliente-torpe/panel.js";
import type { ConfigWeb } from "../cliente-torpe/config.js";

export const FLUJO = ".github/workflows/guardian.yml";
export const INFORME = ".github/workflows/informe-mes.yml";

/** Lo que se suele querer ver antes, con las palabras que busca el Guardián en el nombre del campo (guardian/delicados.ts). */
export const GRUPOS_DELICADOS = [
  { id: "precios", titulo: "Precios y tarifas", palabras: ["precio", "tarifa"] },
  { id: "horarios", titulo: "Horarios", palabras: ["horario"] },
  { id: "contacto", titulo: "Teléfono, correo y dirección", palabras: ["teléfono", "correo", "dirección"] },
  { id: "borrar", titulo: "Que borre una página entera", palabras: ["borrar-paginas"] },
];

export const COLOR_DE_FABRICA = "#00463c"; // el del informe y el correo si no se elige otro (informe-pdf.ts, correo.ts)

export interface Ajustes {
  grupos: string[];
  otras: string[];
  frases: string[];
  avisos: boolean;
  informe?: boolean; // nada si la web no tiene el informe del mes
  marca: NonNullable<ConfigWeb["marca"]>;
}

const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const opcion = (texto: string, clave: string) => texto.match(new RegExp(`^\\s*${clave}:\\s*"([^"]*)"`, "m"))?.[1];
const ponerOpcion = (texto: string, clave: string, valor: boolean) => texto.replace(new RegExp(`(^\\s*${clave}:\\s*)"[^"]*"`, "m"), `$1"${valor ? "si" : "no"}"`);

export function leerAjustes(config: string, flujo: string, informe: string | undefined): Ajustes {
  const c = JSON.parse(config) as Partial<ConfigWeb>;
  const puestas = (c.delicados ?? []).map(normal);
  const grupos = GRUPOS_DELICADOS.filter((g) => g.palabras.every((p) => puestas.includes(normal(p))));
  const deGrupo = new Set(grupos.flatMap((g) => g.palabras.map(normal)));
  return {
    grupos: grupos.map((g) => g.id),
    otras: (c.delicados ?? []).filter((d) => !deGrupo.has(normal(d))),
    frases: c.frases ?? [],
    avisos: opcion(flujo, "AVISOS_AL_CLIENTE") === "si",
    informe: informe === undefined ? undefined : opcion(informe, "INFORME_AL_CLIENTE") === "si",
    marca: c.marca ?? {},
  };
}

const trozos = (t: string | undefined, separa: RegExp) => [...new Set((t ?? "").split(separa).map((x) => x.trim()).filter(Boolean))];
const mismas = (a: string[], b: string[]) => [...a].map(normal).sort().join("|") === [...b].map(normal).sort().join("|");

/** Los archivos que cambian con lo que se ha marcado en la pantalla. Vacío si está todo como estaba. */
export function aplicarAjustes(hoy: { config: string; flujo: string; informe?: string }, v: Record<string, string>): Map<string, string> {
  const salida = new Map<string, string>();
  const c = JSON.parse(hoy.config) as Partial<ConfigWeb>;
  const delicados = [...GRUPOS_DELICADOS.filter((g) => v[`d-${g.id}`]).flatMap((g) => g.palabras), ...trozos(v.otras, /[,\n]/)];
  const frases = trozos(v.frases, /\n/);
  const nombre = (v.nombre ?? "").trim();
  // la casilla del color siempre manda uno: si es el de fábrica y no había ninguno puesto, no se escribe
  const color = !/^#[0-9a-f]{6}$/i.test(v.color ?? "") || (v.color === COLOR_DE_FABRICA && !c.marca?.color) ? c.marca?.color : v.color;
  const nuevo = { ...c, delicados: mismas(delicados, c.delicados ?? []) ? c.delicados : delicados, frases: mismas(frases, c.frases ?? []) ? c.frases : frases, marca: { ...c.marca, nombre: nombre || undefined, color } };
  // lo que se queda vacío no se escribe
  if (!nuevo.delicados?.length) delete nuevo.delicados;
  if (!nuevo.frases?.length) delete nuevo.frases;
  if (!Object.values(nuevo.marca).some(Boolean)) delete (nuevo as Partial<ConfigWeb>).marca;
  const escrito = JSON.stringify(nuevo, null, 2);
  if (escrito !== JSON.stringify(c, null, 2)) salida.set(".guardian.json", `${escrito}\n`);
  const flujo = ponerOpcion(hoy.flujo, "AVISOS_AL_CLIENTE", !!v.avisos);
  if (flujo !== hoy.flujo) salida.set(FLUJO, flujo);
  const informe = hoy.informe && ponerOpcion(hoy.informe, "INFORME_AL_CLIENTE", !!v.informe);
  if (informe && informe !== hoy.informe) salida.set(INFORME, informe);
  return salida;
}

/** Cuántos campos de su panel llevan alguna de esas palabras, en su nombre o en el del apartado. */
export function camposDe(panel: string, palabras: string[]): number {
  const buscadas = palabras.map(normal);
  const contar = (campos: CampoPanel[], delante: string): number =>
    campos.reduce((n, c) => {
      const donde = `${delante} ${normal(`${c.label ?? ""} ${c.name}`)}`;
      return n + (c.fields?.length ? contar(c.fields, donde) : buscadas.some((p) => donde.includes(p)) ? 1 : 0);
    }, 0);
  return contar(textoDelPanel(panel)?.content ?? [], "");
}
