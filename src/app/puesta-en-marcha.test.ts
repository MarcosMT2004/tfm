// Pruebas de «Instalar el Guardián» como lista de pasos (23-12, al ponerlo desde cero en una web nueva).
import { test } from "node:test";
import assert from "node:assert/strict";
import { panelDe, pasosPuesta, type DatosPuesta } from "./puesta-en-marcha.js";
import { correoAlCliente, correoDeLosPasos, correoDeLosTrabajos } from "./github.js";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { guardadosEnElPanel } from "./estado.js";
import { pendientes } from "./bandeja.js";
import { listaPuesta } from "./paginas/guardian.js";
import { textoProponer } from "./paginas/reglas.js";
import { textoBoton } from "./paginas/bandeja.js";
import { explicarCausa } from "./explicar.js";
import { FOTOS_RARAS } from "../cliente-torpe/imagenes.js";

const nueva: DatosPuesta = { id: "taller", repo: "marcos/taller", revisada: true, reglas: 18, sinPoner: 18, instalado: false, ramaPrincipal: "main", cambios: 0 };
const estados = (d: Partial<DatosPuesta>) => Object.fromEntries(pasosPuesta({ ...nueva, ...d }).map((p) => [p.id, p.estado]));

test("pasosPuesta: siempre hay un solo «ahora», el primero que falta", () => {
  assert.deepEqual(estados({}), { revisar: "hecho", reglas: "ahora", guardian: "luego", rama: "luego", prueba: "luego", correo: "luego" });
  assert.equal(estados({ sinPoner: 0 }).guardian, "ahora");
  assert.equal(estados({ sinPoner: 5 }).reglas, "hecho", "con elegir unas cuantas vale: no todas hacen falta");
  assert.equal(estados({ sinPoner: 0, instalado: true }).rama, "ahora");
  assert.equal(estados({ sinPoner: 0, instalado: true, ramaPrincipal: "contenido" }).prueba, "ahora", "primero se ve funcionar; el correo, después");
});

test("pasosPuesta: las reglas no paran a nadie: si el Guardián ya está, se sigue por lo que falta", () => {
  const e = estados({ instalado: true });
  assert.equal(e.reglas, "opcional");
  assert.equal(e.rama, "ahora");
});

test("pasosPuesta: las reglas y el Guardián van en una sola propuesta: hecha esa, lo que toca es aceptarla", () => {
  const ps = pasosPuesta({ ...nueva, propuestaGuardian: "https://github.com/marcos/taller/pull/1" });
  assert.equal(ps.find((p) => p.estado === "ahora")?.id, "guardian");
  assert.match(pasosPuesta(nueva)[1].texto, /misma propuesta/);
});

test("pasosPuesta: con la propuesta hecha, lo que toca es aceptarla en GitHub", () => {
  const p = pasosPuesta({ ...nueva, propuestaReglas: "https://github.com/marcos/taller/pull/1" })[1];
  assert.equal(p.boton?.url, "/web/taller/propuesta/1");
  assert.match(p.texto, /acéptala/);
});

test("pasosPuesta: todo hecho cuando el correo sale y el cliente ya ha guardado algo", () => {
  assert.ok(Object.values(estados({ sinPoner: 0, instalado: true, ramaPrincipal: "contenido", correo: "sale", cambios: 2 })).every((x) => x === "hecho"));
  assert.equal(estados({ sinPoner: 0, instalado: true, ramaPrincipal: "contenido", correo: "falla", cambios: 2 }).correo, "ahora");
  // sin haber frenado nada todavía no se sabe si el correo está puesto: no se da por hecho ni se tapa la prueba
  const e = estados({ sinPoner: 0, instalado: true, ramaPrincipal: "contenido", cambios: 1 });
  assert.equal(e.correo, "ahora");
  assert.equal(e.prueba, "hecho");
});

test("correoDeLosPasos: por los pasos de GitHub se sabe si el correo salió, falló o no está puesto", () => {
  const paso = (name: string, conclusion: string) => ({ name, conclusion });
  assert.equal(correoDeLosPasos([paso("Correo al cliente", "success"), paso("Avisar si el correo no ha salido", "skipped")]), "sale");
  // con «continue-on-error», GitHub da el paso por bueno aunque falle: lo dice el aviso de detrás
  assert.equal(correoDeLosPasos([paso("Correo al cliente", "success"), paso("Avisar si el correo no ha salido", "success")]), "falla");
  assert.equal(correoDeLosPasos([paso("Correo al cliente", "failure")]), "falla");
  assert.equal(correoDeLosPasos([paso("Correo al cliente", "skipped")]), "sin-poner");
  assert.equal(correoDeLosPasos([paso("Otra cosa", "success")]), undefined);
});

const base = { web: { id: "taller", nombre: "Taller", tipo: "cliente", repo: "marcos/taller" }, pasos: [], reglas: 18, instalar: true, frase: "", detalle: "", tono: "neutro" } as any;
const repo = (x: object) => ({ repo: "marcos/taller", url: "https://github.com/marcos/taller", privado: true, ramaPrincipal: "main", guardianInstalado: false, ramaContenido: false, ...x });

test("Pendiente: una web de un cliente sin el Guardián sale (antes ponía «todas protegidas y al día»)", () => {
  const ps = pendientes([{ ...base, repo: repo({}) }]);
  assert.equal(ps.length, 1);
  assert.match(ps[0].que, /Falta poner el Guardián/);
  assert.equal(ps[0].enlace, "/web/taller/instalar");
  assert.equal(pendientes([{ ...base, instalar: false, repo: repo({}) }]).length, 0, "sin los archivos preparados no se puede poner todavía");
});

test("Pendiente: si el correo al cliente no sale, se dice", () => {
  const con = (correo: string) => pendientes([{ ...base, correo, repo: repo({ guardianInstalado: true, ramaContenido: true, ramaPrincipal: "contenido" }) }]);
  assert.match(con("falla")[0].que, /correo/);
  assert.equal(con("falla")[0].urgencia, 2);
  assert.equal(con("sin-poner")[0].urgencia, 3);
  assert.equal(con("sale").length, 0);
});

test("todas las fotos raras que prueba el Cliente Torpe tienen su frase (salía «Hace «sube-vertical»»)", () => {
  for (const f of Object.keys(FOTOS_RARAS)) assert.doesNotMatch(explicarCausa({ cambio: `sube-${f.replace(/\..*/, "")}`, rotura: "se-sale", campos: ["foto"], tipoCampo: "image", realista: true, detalle: "" } as any).que, /«/, f);
});

// Los dos salieron al repetirlo con GitHub de verdad (23-12)
test("guardadosEnElPanel: lo que sube Marcos a «contenido» no cuenta como probar el panel", () => {
  const paso = (titulo: string) => ({ rama: "contenido", estado: "publicado", titulo }) as any;
  assert.equal(guardadosEnElPanel([paso("Guardián al día"), paso("Merge branch 'main' into contenido")]), 0);
  assert.equal(guardadosEnElPanel([paso("Update datos/inicio.json (via Pages CMS)"), paso("Guardián al día")]), 1);
});

test("Pendiente: un enlace al panel dice «Abrir el panel», no «Abrir la web»", () => {
  assert.equal(textoBoton("https://app.pagescms.org/marcos/taller/contenido"), "Abrir el panel");
  assert.equal(textoBoton("https://taller.example"), "Abrir la web");
});

test("todas las direcciones del panel llevan «/github/»: sin eso, Pages CMS dice «Página no encontrada»", () => {
  assert.equal(panelDe("marcos/taller"), "https://app.pagescms.org/github/marcos/taller/contenido");
  assert.equal(pasosPuesta(nueva).find((p) => p.id === "prueba")!.boton!.url, panelDe(nueva.repo));
  // ninguna pantalla escribe la dirección a mano
  for (const f of readdirSync("src/app", { recursive: true, encoding: "utf-8" }).filter((x) => /(?<!\.test)\.ts$/.test(x) && !x.endsWith("puesta-en-marcha.ts"))) assert.doesNotMatch(readFileSync(join("src/app", f), "utf-8"), /app\.pagescms\.org\/[^"]*\$\{/, f);
});

test("correoDeLosTrabajos: sin los datos del correo, GitHub se salta el trabajo entero y no apunta ningún paso (visto en GitHub de verdad)", () => {
  assert.equal(correoDeLosTrabajos([{ name: "revisar", conclusion: "failure", steps: [{ name: "Guardián", conclusion: "success" }] }, { name: "publicar", conclusion: "skipped", steps: [] }]), "sin-poner");
  assert.equal(correoDeLosTrabajos([{ name: "publicar", conclusion: "success", steps: [{ name: "Correo al cliente", conclusion: "success" }] }]), "sale");
});

// Revisión del código del 23-12 (segunda vuelta)
test("correoAlCliente: cuenta el último correo que tenía que salir, no solo el del último cambio frenado", async () => {
  const p = (id: number, estado: string) => ({ id, estado, rama: "contenido" }) as any;
  const leer = (r: Record<number, any>) => async (id: number) => r[id];
  // frenado sin los datos puestos; después Marcos los pone y sale el de un cambio publicado con aviso
  assert.equal(await correoAlCliente([p(3, "publicado"), p(2, "publicado-con-avisos"), p(1, "frenado")], leer({ 2: "sale", 1: "sin-poner" })), "sale");
  // con los avisos al cliente apagados, que no salga ese no dice nada: se mira el anterior
  assert.equal(await correoAlCliente([p(2, "publicado-con-avisos"), p(1, "frenado")], leer({ 2: "sin-poner", 1: "sale" })), "sale");
  assert.equal(await correoAlCliente([p(2, "frenado"), p(1, "frenado")], leer({ 2: "falla", 1: "sale" })), "falla");
  assert.equal(await correoAlCliente([p(1, "publicado")], leer({})), undefined);
  // el que avisa de que un cambio espera el visto bueno también cuenta
  assert.equal(await correoAlCliente([p(2, "esperando"), p(1, "frenado")], leer({ 2: "falla", 1: "sale" })), "falla");
});

test("Instalar: un enlace a un paso («…/instalar#correo») abre ese paso", () => {
  // app.js abre lo que está plegado si el enlace apunta al propio <details>
  assert.match(String(listaPuesta(pasosPuesta({ ...nueva, instalado: true }))), /<details id="correo"/);
});

test("Pendiente: si falta la rama «contenido», lleva al paso que lo explica (se crea sola, no hay que hacerla a mano)", () => {
  const [p] = pendientes([{ ...base, repo: repo({ guardianInstalado: true }) }]);
  assert.equal(p.enlace, "/web/taller/instalar#rama");
  assert.match(p.hacer, /sola/);
});

test("Reglas: sin ninguna marcada, el botón no dice «las 0 reglas»", () => {
  assert.equal(textoProponer(0), "Marca alguna regla");
  assert.equal(textoProponer(1), "Proponer la regla marcada");
  assert.equal(textoProponer(4), "Proponer las 4 reglas marcadas");
});

test("cambiar la rama principal: se dice qué botón es y que hay que confirmar (en GitHub el lápiz de al lado la renombra)", () => {
  const p = pasosPuesta({ ...nueva, instalado: true, ramaContenido: true }).find((x) => x.id === "rama")!;
  for (const x of [/dos flechas/, /lápiz no/, /«Update»/, /confirma/]) assert.match(p.texto, x);
});
