// Convierte el aviso del Guardián (Markdown para el cliente) en datos, para el historial de la app.
// Sirve para las ejecuciones antiguas, que no guardaban resultado.json: el aviso sale en su registro.
import type { Resultado, Veredicto } from "../guardian/resultado.js";

/** Saca el aviso del registro de una ejecución de GitHub Actions (quita la hora de cada línea). */
export function avisoDelRegistro(registro: string): string | undefined {
  const lineas = registro.split(/\r?\n/).map((l) => l.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z ?/, "").replace(/\x1b\[[0-9;]*m/g, ""));
  const ini = lineas.findIndex((l) => /^# (⛔|✅|⚠️)/.test(l));
  if (ini < 0) return undefined;
  let fin = lineas.findIndex((l, i) => i > ini && (/^\(\d+ s\)$/.test(l) || l.startsWith("##[")));
  if (fin < 0) fin = lineas.length;
  return lineas.slice(ini, fin).join("\n").trim() + "\n";
}

export function avisoAResultado(md: string, web = "", fecha = ""): Resultado {
  const titulo = md.split("\n")[0] ?? "";
  const veredicto: Veredicto = titulo.includes("⛔") ? "frenado" : titulo.includes("⚠️") ? "publicado-con-avisos" : /No hay cambios/.test(titulo) ? "sin-cambios" : "publicado";
  const r: Resultado = { version: 1, web, fecha, veredicto, cambios: [], nuevas: [], borradas: [], fotosNuevas: [], fotosBorradas: [], avisos: [], segundos: 0 };
  const sinDetalles = md.split("<details>")[0];
  const [arriba, abajo = ""] = sinDetalles.split(/^## Lo que has cambiado\s*$/m);
  let grave = veredicto === "frenado";
  for (const l of arriba.split("\n")) {
    if (/^Además:/.test(l)) grave = false;
    const m = l.match(/^- \*\*(.+?):\*\* (.+?)\. \*\*Qué hacer:\*\* (.+?)\.?$/);
    if (m) r.avisos.push({ grave, donde: m[1], que: m[2], hacer: m[3] });
  }
  for (const l of abajo.split("\n")) {
    let m: RegExpMatchArray | null;
    if ((m = l.match(/^- Nuevo: (.+)$/))) r.nuevas.push(m[1]);
    else if ((m = l.match(/^- Borrado: (.+)$/))) r.borradas.push(m[1]);
    else if ((m = l.match(/^- Foto o archivo subido: (.+)$/))) r.fotosNuevas.push(m[1]);
    else if ((m = l.match(/^- Foto o archivo borrado: (.+)$/))) r.fotosBorradas.push(m[1]);
    else if ((m = l.match(/^- (.+?): (.*) → (.*)$/))) r.cambios.push({ campo: m[1], antes: m[2], despues: m[3] });
  }
  return r;
}
