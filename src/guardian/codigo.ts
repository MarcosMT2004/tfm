// Guardián al revés: el Guardián normal vigila los cambios del CLIENTE. Este vigila los de MARCOS en el
// código (CSS, plantillas, generador). Si agranda la letra de un título, el límite del panel que se sacó
// con el código viejo («como mucho 35 letras seguidas») puede quedarse corto y el cliente volvería a
// romper la web sin saberlo. Si arregla algo (p. ej. «overflow-wrap: anywhere»), una regla puede sobrar.
//
//   npx tsx src/guardian/codigo.ts --web webs/victorcorts.json --antes <copia con el código viejo> --despues <copia con el código nuevo> --reglas resultados/<web>/reglas/reglas.json [--salida carpeta]
//
// No repite el Cliente Torpe entero: solo vuelve a medir los límites del panel que dependen del diseño
// (letras, letras seguidas, elementos de una lista y «sin código»), cada uno en su campo. Así se ve
// cuánto tiempo ahorra frente a repetirlo todo (selección de pruebas).
//   1. ¿El contenido de hoy se rompe con el código nuevo? (se genera tal cual con los dos códigos)
//   2. Para cada límite: ¿el valor justo en el límite sigue sin romper? Si rompe, el límite BAJA (se
//      busca el nuevo con búsqueda binaria). Si no, ¿aguanta más? Puede SUBIR, o la regla SOBRA.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { leerConfig } from "../cliente-torpe/config.js";
import { Banco } from "../cliente-torpe/banco.js";
import { rutaTexto } from "../cliente-torpe/panel.js";
import { cambiarDatos, HTML } from "../cliente-torpe/mutaciones.js";
import { aplicarReglas, FRASE, LETRAS, type Regla } from "../cliente-torpe/reglas.js";

export interface Limite {
  regla: Regla;
  tipo: "palabra" | "letras" | "elementos" | "codigo";
  valor: number | undefined; // el límite de hoy (codigo: no tiene número)
  minimo: number; // lo más pequeño que se prueba
  tope: number; // lo más grande que se prueba (como en el buscador de reglas)
}

export interface Revision {
  estado: "igual" | "baja" | "sube" | "sobra";
  antes: number | undefined;
  ahora: number | undefined;
}

/** Las reglas del panel que dependen del diseño y se pueden volver a medir. */
export function limitesDeReglas(reglas: Regla[]): Limite[] {
  const salida: Limite[] = [];
  for (const r of reglas) {
    const palabra = r.clave === "pattern" && typeof r.valor === "string" ? r.valor.match(/\\S\{(\d+)\}/) : null;
    if (palabra) salida.push({ regla: r, tipo: "palabra", valor: Number(palabra[1]) - 1, minimo: 4, tope: 99 });
    else if (r.clave === "pattern" && r.valor === "^[^<>]*$") salida.push({ regla: r, tipo: "codigo", valor: undefined, minimo: 0, tope: 0 });
    else if (r.clave === "maxlength") salida.push({ regla: r, tipo: "letras", valor: Number(r.valor), minimo: 1, tope: 400 });
    else if (r.clave === "list.max") salida.push({ regla: r, tipo: "elementos", valor: Number(r.valor), minimo: 1, tope: 60 });
  }
  return salida;
}

/** Último valor entre «bien» (no rompe) y «mal» (rompe) que no rompe (búsqueda binaria). */
async function ultimoBueno(rompe: (n: number) => Promise<boolean>, bien: number, mal: number): Promise<number> {
  while (mal - bien > 1) {
    const medio = Math.floor((bien + mal) / 2);
    if (await rompe(medio)) mal = medio;
    else bien = medio;
  }
  return bien;
}

/** Vuelve a medir un límite con el código nuevo. «rompe(n)» genera la web con el valor de tamaño n. */
export async function revisarLimite(l: Limite, rompe: (n: number) => Promise<boolean>): Promise<Revision> {
  if (l.tipo === "codigo") return { estado: (await rompe(0)) ? "igual" : "sobra", antes: undefined, ahora: undefined };
  const antes = l.valor!;
  if (await rompe(antes)) {
    // ni el mínimo aguanta: se dice 0 (el campo ya no admite ni lo más corto que se prueba)
    const ahora = (await rompe(l.minimo)) ? 0 : await ultimoBueno(rompe, l.minimo, antes);
    return { estado: "baja", antes, ahora };
  }
  if (!(await rompe(l.tope))) return { estado: "sobra", antes, ahora: undefined };
  if (await rompe(antes + 1)) return { estado: "igual", antes, ahora: antes };
  return { estado: "sube", antes, ahora: await ultimoBueno(rompe, antes + 1, l.tope) };
}

/** El valor de prueba de tamaño n, el mismo que usa el buscador de reglas. */
function valorDe(l: Limite, n: number, actual: any): any {
  if (l.tipo === "palabra") return `Muestra ${LETRAS.repeat(3).slice(0, n)}`;
  if (l.tipo === "letras") return FRASE.repeat(Math.ceil(n / FRASE.length) + 1).slice(0, n);
  if (l.tipo === "elementos") return Array.isArray(actual) && actual.length ? Array.from({ length: n }, (_, i) => actual[i % actual.length]) : actual;
  return HTML;
}

/** La regla con el límite nuevo (o nada, si sobra). */
export function reglaNueva(l: Limite, r: Revision): Regla | undefined {
  if (r.estado === "sobra") return undefined;
  if (r.estado === "igual" || r.ahora === undefined) return l.regla;
  const n = r.ahora;
  if (l.tipo === "palabra") return { ...l.regla, valor: `^(?![\\s\\S]*\\S{${n + 1}})[\\s\\S]*$`, mensaje: `Ninguna palabra de más de ${n} letras seguidas` };
  return { ...l.regla, valor: n };
}

export function frase(l: Limite, r: Revision): string {
  const que = l.tipo === "palabra" ? "letras seguidas" : l.tipo === "letras" ? "letras" : "elementos";
  if (l.tipo === "codigo") return r.estado === "igual" ? "sin código: sigue haciendo falta" : "sin código: **ya no hace falta** (el código pegado ya no se ejecuta)";
  if (r.estado === "igual") return `${r.antes} ${que}: sigue valiendo`;
  if (r.estado === "baja") return `**baja de ${r.antes} a ${r.ahora} ${que}**: con tu cambio, ${r.antes} ya rompe la web`;
  if (r.estado === "sube") return `puede subir de ${r.antes} a ${r.ahora} ${que}`;
  return `${r.antes} ${que}: **ya no hace falta** (ni con ${l.tope} se rompe)`;
}

/** ¿Se rompe la web de `banco` si el campo del límite lleva un valor de tamaño n? (undefined si el panel no tiene ese campo) */
export function rompeCon(banco: Banco, l: Limite, alProbar = () => {}): ((n: number) => Promise<boolean>) | undefined {
  const c = banco.panel.campos.find((x) => rutaTexto(x) === l.regla.campo);
  if (!c) return undefined;
  return async (n: number) => {
    alProbar();
    const r = await banco.probar((carpeta) => cambiarDatos(carpeta, c.archivo, c.formato, c.ruta, (actual) => valorDe(l, n, actual)));
    return r.problemas.length > 0;
  };
}

/** Vuelve a medir cada límite en el banco (ya preparado y con copias de trabajo abiertas). También lo usa
 * el Guardián al revés automático (mi-cambio.ts). */
export async function revisarLimites(banco: Banco, limites: Limite[]): Promise<{ hechas: { l: Limite; r: Revision }[]; pruebas: number }> {
  let pruebas = 0;
  const revisiones = await Promise.all(
    limites.map(async (l) => {
      const rompe = rompeCon(banco, l, () => pruebas++);
      return rompe ? { l, r: await revisarLimite(l, rompe) } : undefined;
    }),
  );
  return { hechas: revisiones.filter((x): x is { l: Limite; r: Revision } => !!x), pruebas };
}

/**
 * ¿Lo que ha salido al volver a medir un límite lo trae este cambio de código, o ya pasaba con el código
 * viejo? Se cuenta solo si con el código viejo era distinto: una prueba más con la web vieja, en el punto
 * justo. Un límite que ya se quedaba corto antes no es culpa del cambio (no se frena por él, se avisa aparte). Sin esto, cada cambio repetía los mismos
 * «ya no hace falta» aunque no tuvieran nada que ver con él (prueba en GitHub real, 2026-12-16).
 */
export async function loTraeTuCambio(l: Limite, r: Revision, rompeAntes: (n: number) => Promise<boolean>): Promise<boolean> {
  if (r.estado === "igual") return false;
  if (r.estado === "baja") return !(await rompeAntes(l.valor!)); // con el código viejo, el límite aguantaba
  if (l.tipo === "codigo") return rompeAntes(0); // antes el código pegado se ejecutaba
  if (r.estado === "sobra") return rompeAntes(l.tope); // antes lo más largo sí rompía
  return rompeAntes(l.valor! + 1); // sube: antes, pasar del límite ya rompía
}

async function main() {
  const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
  const cfg = leerConfig(arg("web")!);
  const antes = resolve(arg("antes")!);
  const despues = resolve(arg("despues")!);
  const datosReglas = JSON.parse(readFileSync(arg("reglas")!, "utf-8"));
  const salida = resolve(arg("salida") ?? "resultados/codigo");
  const inicio = Date.now();
  console.log(`Guardián al revés · ${cfg.nombre}`);

  // 1. El contenido de hoy, generado con el código viejo y con el nuevo
  const viejo = new Banco(cfg, antes, resolve("resultados/tmp/codigo-antes"));
  await viejo.preparar();
  await viejo.cerrar();
  const banco = new Banco(cfg, despues, resolve("resultados/tmp/codigo-despues"));
  await banco.preparar();
  const yaEstaban = new Set(viejo.problemasBase.map((p) => p.firma));
  const nuevos = banco.problemasBase.filter((p) => !yaEstaban.has(p.firma));
  console.log(`Contenido de hoy con el código nuevo: ${nuevos.length} problemas nuevos.`);

  // 2. Los límites del panel, uno por uno (en paralelo, en varias copias)
  await banco.abrirTrabajos(4);
  const limites = limitesDeReglas(datosReglas.reglas);
  const { hechas, pruebas } = await revisarLimites(banco, limites);
  await banco.cerrar();
  const segundos = Math.round((Date.now() - inicio) / 1000);

  // 3. Informe y panel actualizado
  mkdirSync(salida, { recursive: true });
  const cuenta = (e: Revision["estado"]) => hechas.filter((x) => x.r.estado === e).length;
  const md: string[] = [`# Guardián al revés · ${cfg.nombre}`, "", `- Límites del panel revisados: **${hechas.length}** en ${segundos} s (${pruebas} pruebas)`, `- Bajan: **${cuenta("baja")}** · suben: ${cuenta("sube")} · sobran: ${cuenta("sobra")} · siguen igual: ${cuenta("igual")}`, `- Contenido de hoy que se rompe con el código nuevo: **${nuevos.length}**`, ""];
  for (const p of nuevos) md.push(`- ⛔ ${p.firma} · ${p.detalle}`);
  md.push("", "| Campo | Qué pasa |", "|---|---|");
  for (const { l, r } of hechas.filter((x) => x.r.estado !== "igual")) md.push(`| \`${l.regla.campo}\` | ${frase(l, r)} |`);
  if (cuenta("igual")) md.push("", `Los otros ${cuenta("igual")} límites siguen valiendo.`);
  writeFileSync(join(salida, "informe.md"), md.join("\n") + "\n");
  writeFileSync(join(salida, "codigo.json"), JSON.stringify({ web: cfg.nombre, segundos, pruebas, contenidoRoto: nuevos, revisiones: hechas.map(({ l, r }) => ({ campo: l.regla.campo, tipo: l.tipo, ...r })) }, null, 2));
  const revisadas = new Set(hechas.map((x) => x.l.regla));
  const reglas = [...datosReglas.reglas.filter((r: Regla) => !limites.some((l) => l.regla === r) || !revisadas.has(r)), ...hechas.map(({ l, r }) => reglaNueva(l, r)).filter((x): x is Regla => !!x)];
  writeFileSync(join(salida, "pages.actualizado.yml"), aplicarReglas(readFileSync(join(despues, cfg.panel), "utf-8"), reglas));
  console.log(md.join("\n"));
}

if (process.argv[1]?.endsWith("codigo.ts")) main().catch((e) => { console.error(e); process.exit(1); });
