// ¿Cuánto protegen las reglas rápidas (mejora 2)? Se mide sin generar la web otra vez, con los fallos que
// ya encontró el Cliente Torpe en cada web (resumen.json: qué cambio, en qué campo, rompía la web):
//   para cada fallo realista (el panel de hoy lo deja guardar), ¿lo dejaría guardar el panel con las reglas
//   rápidas? Si no, ese fallo queda evitado. Se hace lo mismo con el panel del buscador de reglas
//   (pages.propuesto.yml) para comparar con la cifra medida de verdad generando la web.
//
//   npx tsx src/cliente-torpe/reglas-rapidas-medir.ts > resultados/reglas-rapidas/medida.md
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { leerConfig } from "./config.js";
import { leerDatos } from "./datos.js";
import { BORRAR, generarMutaciones, panelLoDeja } from "./mutaciones.js";
import { leerPanel, rutaTexto, type Campo } from "./panel.js";
import { aplicarReglas } from "./reglas.js";
import { reglasRapidas } from "./reglas-rapidas.js";

const WEBS = [
  ["Víctor Corts", "webs/victorcorts-actual-d2e78eb.json", "webs-de-prueba/victorcorts-actual-d2e78eb", "resultados/victorcorts-actual-d2e78eb"],
  ["Ajat", "webs/ajat-mairie.json", "webs-de-prueba/ajat-mairie", "resultados/ajat-mairie"],
  ["Federación", "webs/federacion-kit.json", "webs-de-prueba/federacion-kit", "resultados/federacion-kit"],
  ["Portfolio", "webs/photography-portfolio.json", "webs-de-prueba/photography-portfolio-template", "resultados/photography-portfolio-template"],
];

/** El valor que deja cada cambio del Cliente Torpe: se aplica en una copia, se lee y se deshace. */
function valorDe(carpeta: string, c: Campo, aplicar: (carpeta: string, fotos: string) => void): any {
  const ruta = join(carpeta, c.archivo);
  const original = readFileSync(ruta);
  try {
    aplicar(carpeta, join(carpeta, ".fotos-raras"));
    let v: any = leerDatos(ruta, c.formato);
    for (const p of c.ruta) v = v?.[p];
    return v === undefined ? BORRAR : v;
  } finally {
    writeFileSync(ruta, original);
  }
}

const l = ["| Web | Reglas rápidas | Tiempo | Fallos realistas hoy | Con reglas rápidas | Con el panel del buscador (estimado) |", "|---|---|---|---|---|---|"];
for (const [nombre, config, copia, resultados] of WEBS) {
  if (!existsSync(copia) || !existsSync(join(resultados, "resumen.json"))) continue;
  const cfg = leerConfig(config);
  const tmp = mkdtempSync(join(tmpdir(), "rapidas-medir-"));
  cpSync(copia, tmp, { recursive: true, filter: (f) => !/node_modules|\.git$/.test(f) });
  const inicio = Date.now();
  const rapidas = reglasRapidas(tmp, cfg.panel);
  const ms = Date.now() - inicio;
  const original = readFileSync(join(tmp, cfg.panel), "utf-8");
  const panelHoy = leerPanel(tmp, cfg.panel);
  const conPanel = (texto: string) => {
    writeFileSync(join(tmp, cfg.panel), texto);
    const p = leerPanel(tmp, cfg.panel);
    writeFileSync(join(tmp, cfg.panel), original);
    return new Map(p.campos.map((c) => [rutaTexto(c), c]));
  };
  const rapido = conPanel(aplicarReglas(original, rapidas));
  const propuesto = existsSync(join(resultados, "reglas/pages.propuesto.yml")) ? conPanel(readFileSync(join(resultados, "reglas/pages.propuesto.yml"), "utf-8")) : undefined;
  const mutaciones = new Map(generarMutaciones(panelHoy.campos).map((m) => [`${m.campo}|${m.cambio}`, m]));
  const camposHoy = new Map(panelHoy.campos.map((c) => [rutaTexto(c), c]));
  const resumen = JSON.parse(readFileSync(join(resultados, "resumen.json"), "utf-8"));
  let fallos = 0, quedanRapidas = 0, quedanPropuesto = 0;
  for (const causa of resumen.causas.filter((c: any) => c.realista)) {
    for (const campo of causa.camposRealistas ?? []) {
      fallos++;
      const m = mutaciones.get(`${campo}|${causa.cambio}`);
      const c = camposHoy.get(campo);
      // cambios de fotos (subir, borrar): las reglas de texto no los paran; se cuentan como que siguen
      if (!m || !c || ["image", "file"].includes(c.def.type)) { quedanRapidas++; quedanPropuesto++; continue; }
      let v: any;
      try {
        v = valorDe(tmp, c, m.aplicar);
      } catch {
        quedanRapidas++; quedanPropuesto++; // un cambio que no se puede reproducir sin la web: cuenta como que sigue
        continue;
      }
      if (panelLoDeja(rapido.get(campo) ?? c, v)) quedanRapidas++;
      if (!propuesto || panelLoDeja(propuesto.get(campo) ?? c, v)) quedanPropuesto++;
    }
  }
  l.push(`| ${nombre} | ${rapidas.length} | ${ms} ms | ${fallos} | **${quedanRapidas}** | ${propuesto ? quedanPropuesto : "—"} |`);
}
console.log(l.join("\n"));
