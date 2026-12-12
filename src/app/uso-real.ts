// Idea 7 de la ronda 4: cifras de uso real. Lo que ha hecho el Guardián de verdad en las webs (no en los
// casos de prueba) y, con un botón en cada cambio frenado o con avisos, si acertó o era una falsa
// alarma. Así se mide la precisión en uso real, que es lo que más pesa en la evaluación del TFM.
// Las marcas se guardan en este ordenador (datos/veredictos.jsonl), una línea por marca.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Paso } from "./github.js";

export interface Marca {
  web: string;
  paso: number; // id de la ejecución del Guardián
  acierto: boolean; // true: era un fallo de verdad; false: no era un fallo
  fecha?: string;
}

const ARCHIVO = "datos/veredictos.jsonl";

export function marcar(m: Marca, archivo = ARCHIVO) {
  mkdirSync(dirname(archivo), { recursive: true });
  appendFileSync(archivo, JSON.stringify({ ...m, fecha: m.fecha ?? new Date().toISOString() }) + "\n");
}

/** Las marcas, quedándose con la última de cada cambio. */
export function leerMarcas(archivo = ARCHIVO): Marca[] {
  if (!existsSync(archivo)) return [];
  const ultimas = new Map<string, Marca>();
  for (const l of readFileSync(archivo, "utf-8").split("\n").filter(Boolean)) {
    const m: Marca = JSON.parse(l);
    ultimas.set(`${m.web}|${m.paso}`, m);
  }
  return [...ultimas.values()];
}

export function usoReal(pasos: { web: string; paso: Pick<Paso, "id" | "estado" | "segundos" | "resultado"> }[], marcas: Marca[]) {
  const conAlarma = pasos.filter(({ paso }) => paso.estado === "frenado" || paso.estado === "publicado-con-avisos");
  const marca = (web: string, id: number) => marcas.find((m) => m.web === web && m.paso === id);
  const marcados = conAlarma.filter(({ web, paso }) => marca(web, paso.id));
  const aciertos = marcados.filter(({ web, paso }) => marca(web, paso.id)!.acierto).length;
  // qué avisa más (por el texto del aviso, sin el valor concreto que puso el cliente)
  const porTipo = new Map<string, number>();
  for (const { paso } of conAlarma) for (const a of paso.resultado?.avisos ?? []) {
    const k = a.que.replace(/«[^»]*»/g, "«…»").replace(/\(.*?\)/g, "").trim();
    porTipo.set(k, (porTipo.get(k) ?? 0) + 1);
  }
  return {
    cambios: pasos.length,
    frenados: pasos.filter(({ paso }) => paso.estado === "frenado").length,
    conAvisos: pasos.filter(({ paso }) => paso.estado === "publicado-con-avisos").length,
    marcados: marcados.length,
    falsasAlarmas: marcados.length - aciertos,
    sinMarcar: conAlarma.length - marcados.length,
    precision: marcados.length ? Math.round((aciertos / marcados.length) * 100) : undefined,
    porTipo: [...porTipo].sort((a, b) => b[1] - a[1]),
  };
}
