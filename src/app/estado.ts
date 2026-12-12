// El estado de una web en una frase, juntando lo que dice GitHub (¿está el Guardián?, ¿qué pasó con el
// último cambio?) y lo que dejó el Cliente Torpe (informe y reglas).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { EstadoRepo, estadoRepo, historial, Paso, token } from "./github.js";
import { leerResumen, leerReglas } from "./explicar.js";
import type { Web } from "./registro.js";
import { haceCuanto, ultimoTono, type Tono } from "./vista.js";
import type { Resumen } from "../cliente-torpe/informe.js";
import { textoFragilidad } from "../cliente-torpe/fragilidad.js";
import { huellaHerramienta, versionAlDia } from "./instalar.js";

// la huella de la herramienta de este ordenador se calcula una vez por arranque de la app
let huella: string | undefined;
const huellaLocal = () => (huella ??= huellaHerramienta());

export interface EstadoWeb {
  web: Web;
  repo?: EstadoRepo;
  pasos: Paso[];
  errorGitHub?: string;
  resumen?: Resumen;
  conReglas?: Resumen; // el Cliente Torpe repetido con el panel propuesto
  reglas: number;
  instalar: boolean;
  /** ¿La copia del Guardián de la web es la de este ordenador? (undefined si no tiene Guardián) */
  alDia?: boolean;
  /** Pendientes que añaden otras comprobaciones (publicación fallida, más frágil…), para la bandeja. */
  pendientesExtra?: Omit<import("./bandeja.js").Pendiente, "web">[];
  frase: string;
  detalle: string;
  tono: Tono;
}

/** Los cambios del cliente (rama contenido) que el Guardián ya terminó de revisar. */
export const cambiosDelCliente = (pasos: Paso[]) => pasos.filter((p) => p.rama === "contenido" && p.estado !== "en-curso" && p.estado !== "sin-cambios");

/** Las webs cuyo último cambio está frenado: es lo primero que hay que mirar. */
export const frenadosAhora = (estados: EstadoWeb[]) =>
  estados.flatMap((e) => {
    const p = cambiosDelCliente(e.pasos)[0];
    return p?.estado === "frenado" ? [{ e, p }] : [];
  });

/** Los últimos cambios de los clientes en todas las webs, del más nuevo al más viejo. */
export const cambiosRecientes = (estados: EstadoWeb[], cuantos: number) =>
  estados
    .flatMap((e) => cambiosDelCliente(e.pasos).map((p) => ({ e, p })))
    .sort((a, b) => b.p.fecha.localeCompare(a.p.fecha))
    .slice(0, cuantos);

export async function estadoWeb(web: Web, conHistorial = true): Promise<EstadoWeb> {
  const e: EstadoWeb = { web, pasos: [], reglas: 0, instalar: false, frase: "", detalle: "", tono: "neutro" };
  if (web.resultados) {
    e.resumen = leerResumen(web.resultados);
    if (existsSync(`${web.resultados}-con-reglas`)) e.conReglas = leerResumen(`${web.resultados}-con-reglas`);
    e.reglas = leerReglas(web.resultados)?.reglas.length ?? 0;
    e.instalar = existsSync(join(web.resultados, "instalar"));
  }
  // las webs ajenas del experimento no tienen Guardián: no hace falta preguntar a GitHub
  if (web.repo && web.tipo !== "ajena") {
    try {
      e.repo = await estadoRepo(web.repo);
      if (conHistorial && e.repo.guardianInstalado) e.pasos = await historial(web.repo);
      if (e.repo.guardianInstalado) e.alDia = versionAlDia(e.repo.version ?? undefined, huellaLocal());
    } catch (err: any) {
      e.errorGitHub = token() ? `No se pudo leer GitHub (${err.message})` : "Sin token de GitHub: solo se ven los datos locales";
    }
  }
  Object.assign(e, frase(e));
  if (conHistorial) ultimoTono.set(web.id, e.tono); // para el punto del menú lateral
  return e;
}

function frase(e: EstadoWeb): Pick<EstadoWeb, "frase" | "detalle" | "tono"> {
  const torpe = e.resumen ? `El cliente podría romperla de ${e.resumen.rompenRealistas} formas desde el panel · ${textoFragilidad(e.resumen, e.conReglas)}` : "Todavía no se ha probado";
  if (!e.repo && e.web.tipo === "ajena") return { frase: "Solo para pruebas", detalle: torpe, tono: "neutro" };
  if (!e.repo) return { frase: e.errorGitHub ? "No se pudo leer GitHub" : "Sin repositorio", detalle: e.errorGitHub ? `${torpe}. ${e.errorGitHub}` : torpe, tono: "neutro" };
  if (!e.repo.guardianInstalado) return { frase: "Sin Guardián", detalle: torpe, tono: "neutro" };
  if (!e.repo.ramaContenido) return { frase: "Guardián a medias", detalle: "Falta la rama «contenido», donde guarda el cliente", tono: "aviso" };
  const cambios = cambiosDelCliente(e.pasos);
  const ultimo = cambios[0];
  const enCurso = e.pasos.find((p) => p.rama === "contenido" && p.estado === "en-curso");
  const panelEnMain = e.repo.ramaPrincipal !== "contenido";
  if (enCurso) return { frase: "Revisando un cambio ahora", detalle: enCurso.titulo, tono: "acento" };
  if (ultimo?.estado === "frenado") {
    const motivo = ultimo.resultado?.avisos.find((a) => a.grave);
    return { frase: "Último cambio frenado", detalle: motivo ? `${motivo.donde}: ${motivo.que}` : ultimo.titulo, tono: "mal" };
  }
  if (panelEnMain) return { frase: "Guardián instalado", detalle: "Pero la rama principal es «main»: el panel guarda sin pasar por el Guardián", tono: "aviso" };
  const publicado = cambios.find((p) => p.estado.startsWith("publicado"));
  return { frase: "Guardián activo", detalle: publicado ? `Último cambio publicado ${haceCuanto(publicado.fecha)}` : "Todavía no ha revisado ningún cambio del cliente", tono: "bien" };
}

