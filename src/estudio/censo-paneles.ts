// Censo de paneles: ¿cuántos campos de paneles reales de Pages CMS no tienen ningún límite?
// Es la pregunta de partida del TFM con cifras: si casi ningún campo limita el largo de un texto o el
// tamaño de una foto, el cliente puede guardar cosas que rompen la web sin que el panel se lo impida.
//
// Solo LEE el .pages.yml de repositorios públicos (los que salen al buscar «filename:.pages.yml» en
// GitHub). Los paneles se guardan en datos/estudio/paneles/ (no se suben: son de otras personas) y al
// final se escriben solo cifras agregadas, sin nombres, en resultados/estudio/censo-paneles.json.
//
//   npx tsx src/estudio/censo-paneles.ts --lista repos.txt     (un «usuario/repo» por línea)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";

type Clase = "texto" | "foto" | "numero" | "lista";
const CLASES: Clase[] = ["texto", "foto", "numero", "lista"];

export interface Censo {
  campos: number; // campos que el cliente rellena (los bloques no cuentan; sus campos de dentro, sí)
  obligatorios: number;
  porTipo: Record<Clase, { campos: number; conLimite: number }>;
  conservaOcultos: boolean; // settings.content.merge: Pages CMS no borra al guardar lo que el panel no muestra
}

/** Qué cuenta como límite en cada clase de campo (lo que Pages CMS deja poner en el panel). */
function limite(f: any, clase: Clase): boolean {
  const o = f.options ?? {};
  if (clase === "texto") return !!f.pattern || o.maxlength !== undefined;
  if (clase === "foto") return o.maxsize !== undefined || o.extensions !== undefined;
  if (clase === "numero") return o.min !== undefined || o.max !== undefined;
  return typeof f.list === "object" && f.list?.max !== undefined; // lista: cuántos elementos como mucho
}

function claseDe(tipo: string): Clase | undefined {
  if (["string", "text", "rich-text", "code"].includes(tipo)) return "texto";
  if (["image", "file"].includes(tipo)) return "foto";
  if (tipo === "number") return "numero";
  return undefined;
}

export function censoPanel(texto: string): Censo {
  const c: Censo = { campos: 0, obligatorios: 0, conservaOcultos: false, porTipo: { texto: { campos: 0, conLimite: 0 }, foto: { campos: 0, conLimite: 0 }, numero: { campos: 0, conLimite: 0 }, lista: { campos: 0, conLimite: 0 } } };
  let panel: any;
  try {
    panel = YAML.parse(texto);
  } catch {
    return c; // un panel con el YAML roto no se puede contar
  }
  const contar = (f: any, clase: Clase) => {
    c.porTipo[clase].campos++;
    if (limite(f, clase)) c.porTipo[clase].conLimite++;
  };
  const recorrer = (fields: unknown) => {
    if (!Array.isArray(fields)) return;
    for (const f of fields) {
      if (!f || typeof f !== "object") continue;
      if (f.list) contar(f, "lista");
      if (Array.isArray(f.fields) || f.type === "object" || f.type === "block") {
        recorrer(f.fields);
        if (Array.isArray(f.blocks)) for (const b of f.blocks) recorrer(b?.fields);
        continue;
      }
      c.campos++;
      if (f.required) c.obligatorios++;
      const clase = claseDe(String(f.type ?? "string"));
      if (clase) contar(f, clase);
    }
  };
  const entradas = Array.isArray(panel?.content) ? panel.content : [];
  for (const e of entradas) recorrer(e?.fields);
  c.conservaOcultos = panel?.settings?.content?.merge === true || entradas.some((e: any) => e?.settings?.content?.merge === true);
  return c;
}

export interface CensoTotal {
  paneles: number;
  panelesSinNingunLimite: number; // ni un largo, ni un tamaño, ni un mínimo/máximo
  conservanOcultos: number; // los demás pierden al guardar los datos que el panel no describe
  campos: number;
  obligatorios: number;
  porTipo: Record<Clase, { campos: number; conLimite: number; sinLimitePct: number }>;
}

export function juntarCensos(censos: Censo[]): CensoTotal {
  const conCampos = censos.filter((c) => c.campos > 0);
  const porTipo = {} as CensoTotal["porTipo"];
  for (const k of CLASES) {
    const campos = conCampos.reduce((s, c) => s + c.porTipo[k].campos, 0);
    const conLimite = conCampos.reduce((s, c) => s + c.porTipo[k].conLimite, 0);
    porTipo[k] = { campos, conLimite, sinLimitePct: campos ? Math.round((100 * (campos - conLimite)) / campos) : 0 };
  }
  return {
    paneles: conCampos.length,
    panelesSinNingunLimite: conCampos.filter((c) => CLASES.every((k) => c.porTipo[k].conLimite === 0)).length,
    conservanOcultos: conCampos.filter((c) => c.conservaOcultos).length,
    campos: conCampos.reduce((s, c) => s + c.campos, 0),
    obligatorios: conCampos.reduce((s, c) => s + c.obligatorios, 0),
    porTipo,
  };
}

// ---------- Uso desde la terminal ----------
if (process.argv[1]?.endsWith("censo-paneles.ts")) {
  const i = process.argv.indexOf("--lista");
  const repos = readFileSync(process.argv[i + 1], "utf-8").split("\n").map((l) => l.trim()).filter(Boolean);
  const dir = join("datos", "estudio", "paneles");
  mkdirSync(dir, { recursive: true });
  const censos: Censo[] = [];
  const vistos = new Set<string>(); // paneles idénticos (copias de una misma plantilla) cuentan una vez
  let repetidos = 0;
  for (const repo of repos) {
    const archivo = join(dir, repo.replace("/", "__") + ".yml");
    if (!existsSync(archivo)) {
      const r = await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/.pages.yml`);
      writeFileSync(archivo, r.ok ? await r.text() : "");
    }
    const texto = readFileSync(archivo, "utf-8");
    if (vistos.has(texto)) {
      repetidos++;
      continue;
    }
    vistos.add(texto);
    censos.push(censoPanel(texto));
  }
  const total = { fecha: new Date().toISOString().slice(0, 10), buscados: repos.length, repetidos, ...juntarCensos(censos) };
  mkdirSync(join("resultados", "estudio"), { recursive: true });
  writeFileSync(join("resultados", "estudio", "censo-paneles.json"), JSON.stringify(total, null, 2) + "\n");
  console.log(JSON.stringify(total, null, 2));
}
