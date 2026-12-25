// Pruebas de la plantilla de GitHub Actions del Guardián (npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import YAML from "yaml";

const flujo = YAML.parse(readFileSync("plantillas/guardian.yml", "utf-8"));
const deshacer: string = YAML.parse(readFileSync("plantillas/deshacer.yml", "utf-8")).jobs.deshacer.steps.find((s: any) => s.name === "Deshacer").run;

test("plantilla: lo que está bien se publica sin esperar; si algo se frena, lleva avisos o borra, se espera por si guarda algo más", () => {
  const { directos, revisar, esperar, publicar } = flujo.jobs;
  assert.doesNotMatch(JSON.stringify([directos, revisar]), /sleep/); // se revisa al momento
  const veredicto = revisar.steps.find((s: any) => s.id === "veredicto").run;
  const dir = mkdtempSync(join(tmpdir(), "seguro-"));
  const seguro = (r: object) => {
    writeFileSync(join(dir, "resultado.json"), JSON.stringify({ borradas: [], fotosBorradas: [], ...r }));
    writeFileSync(join(dir, "out"), "");
    execFileSync("bash", ["-e", "-c", veredicto], { cwd: dir, env: { ...process.env, GITHUB_OUTPUT: join(dir, "out") } });
    return /^seguro=si$/m.test(readFileSync(join(dir, "out"), "utf-8"));
  };
  try {
    assert.equal(seguro({ veredicto: "publicado" }), true);
    assert.equal(seguro({ veredicto: "sin-cambios" }), true);
    for (const r of [{ veredicto: "publicado", borradas: ["a.md"] }, { veredicto: "publicado", fotosBorradas: ["a.jpg"] }, { veredicto: "publicado-con-avisos" }, { veredicto: "frenado" }, { veredicto: "esperando" }]) assert.equal(seguro(r), false, JSON.stringify(r));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  assert.match(esperar.if, /needs\.revisar\.outputs\.seguro != 'si'/);
  assert.match(publicar.if, /^!cancelled\(\) && needs\.esperar\.outputs\.ultimo != 'no' && \(\(/);
  // un frenado pone la ejecución en rojo solo si es lo último que guardó
  assert.match(esperar.steps.find((s: any) => /^Marcar como fallido/.test(s.name)).if, /ultimo == 'si' && needs\.revisar\.outputs\.resultado == 'failure'/);
});

test("plantilla, esperar: acaba en cuanto hay algo más nuevo; si no, a los minutos de haber guardado; y si GitHub no contesta, sigue", () => {
  const run = flujo.jobs.esperar.steps.find((s: any) => s.id === "mirar").run;
  const dir = mkdtempSync(join(tmpdir(), "esperar-"));
  const esperar = (gh: string, hace: number, minutos = "3") => {
    writeFileSync(join(dir, "out"), "");
    writeFileSync(join(dir, "veces"), "");
    const guardado = new Date(Date.now() - hace * 1000).toISOString();
    // «sleep» de mentira: solo se cuenta, y a la segunda el cliente ya ha guardado otra cosa
    const r = spawnSync("bash", ["-e", "-c", `sleep() { echo x >> veces; }\ngh() { ${gh}; }\n${run}`], { cwd: dir, encoding: "utf-8", timeout: 20000, env: { ...process.env, ESPERA_MINUTOS: minutos, GUARDADO: guardado, GITHUB_RUN_NUMBER: "7", GITHUB_REPOSITORY: "a/b", GITHUB_REF_NAME: "contenido", GITHUB_OUTPUT: join(dir, "out"), GITHUB_STEP_SUMMARY: join(dir, "resumen") } });
    assert.equal(r.status, 0, r.stderr);
    return { ultimo: readFileSync(join(dir, "out"), "utf-8").trim(), veces: readFileSync(join(dir, "veces"), "utf-8").split("\n").length - 1 };
  };
  try {
    assert.deepEqual(esperar("echo 8", 5), { ultimo: "ultimo=no", veces: 0 });
    assert.deepEqual(esperar("[ $(wc -l < veces) -ge 2 ] && echo 8 || echo 7", 5), { ultimo: "ultimo=no", veces: 2 });
    assert.deepEqual(esperar("echo 7", 200), { ultimo: "ultimo=si", veces: 0 }); // la revisión ya ha tardado más
    assert.deepEqual(esperar("echo 7", 5, "0"), { ultimo: "ultimo=si", veces: 0 });
    assert.deepEqual(esperar("echo null", 200), { ultimo: "ultimo=si", veces: 0 });
    assert.deepEqual(esperar("echo mal; return 1", 200), { ultimo: "ultimo=si", veces: 0 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("publicar: no se lanza una publicación mientras la anterior sigue en marcha", () => {
  const pasos = flujo.jobs.publicar.steps;
  const n = pasos.findIndex((s: any) => s.name === "Esperar a que acabe la publicación anterior");
  assert.ok(n >= 0 && n < pasos.findIndex((s: any) => s.name === "Versión revisada") && n < pasos.findIndex((s: any) => /^Publicar/.test(s.name ?? "")) && n < pasos.findIndex((s: any) => /^Quitar de main/.test(s.name ?? "")));
  const dir = mkdtempSync(join(tmpdir(), "publicacion-"));
  const veces = (gh: string) => {
    writeFileSync(join(dir, "veces"), "");
    const r = spawnSync("bash", ["-e", "-c", `sleep() { echo x >> veces; }\ngh() { ${gh}; }\n${pasos[n].run}`], { cwd: dir, env: { ...process.env, GITHUB_REPOSITORY: "a/b", FLUJO_PUBLICAR: "publicar.yml" } });
    assert.equal(r.status, 0);
    return readFileSync(join(dir, "veces"), "utf-8").split("\n").length - 1;
  };
  try {
    assert.equal(veces("echo 0"), 0);
    assert.equal(veces("[ $(wc -l < veces) -ge 3 ] && echo 0 || echo 1"), 3);
    assert.equal(veces("echo 1"), 30); // no se queda para siempre
    assert.equal(veces("return 1"), 0); // si GitHub no contesta, se publica
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("plantilla: las piezas de la web se bajan una vez si las dos versiones usan las mismas", () => {
  for (const f of ["guardian.yml", "mi-cambio.yml"]) {
    const orden = (Object.values((YAML.parse(readFileSync(`plantillas/${f}`, "utf-8")) as any).jobs) as any[]).flatMap((j) => j.steps).find((p) => p.name === "Instalar").run as string;
    const probar = (paquete: string, lockNuevo = "{}") => {
      const d = mkdtempSync(join(tmpdir(), "piezas-"));
      for (const c of ["bin", "tfm", "antes", "despues"]) mkdirSync(join(d, c));
      for (const c of ["antes", "despues"]) writeFileSync(join(d, c, "package.json"), paquete);
      writeFileSync(join(d, "antes", "package-lock.json"), "{}");
      writeFileSync(join(d, "despues", "package-lock.json"), lockNuevo);
      const falso = (n: string, s: string) => writeFileSync(join(d, "bin", n), `#!/bin/bash\n${s}\n`, { mode: 0o755 });
      falso("npm", `basename "$PWD" >> ${d}/npm; mkdir -p node_modules; echo x > node_modules/pieza`);
      falso("npx", "exit 0");
      falso("sudo", "exit 0");
      const r = spawnSync("bash", ["-e", "-c", orden], { cwd: d, env: { PATH: `${join(d, "bin")}:${process.env.PATH}` }, timeout: 20000 });
      assert.equal(r.status, 0);
      assert.equal(readFileSync(join(d, "despues/node_modules/pieza"), "utf-8"), "x\n");
      const donde = readFileSync(join(d, "npm"), "utf-8").trim().split("\n");
      rmSync(d, { recursive: true, force: true });
      return donde;
    };
    assert.deepEqual(probar("{}"), ["tfm", "antes"]);
    assert.deepEqual(probar("{}", '{"otra":1}'), ["tfm", "antes", "despues"]);
    assert.deepEqual(probar('{"scripts":{"postinstall":"node x"}}'), ["tfm", "antes", "despues"]); // puede dejar algo fuera de node_modules
  }
});

test("plantilla (ronda 3, idea 9): el Guardián hace capturas y el correo las adjunta", () => {
  const pasos = flujo.jobs.revisar.steps;
  assert.match(pasos.find((s: any) => s.id === "guardian").run, /--capturas \.\.\/capturas/);
  // solo las dos que se ven dentro del correo: «antes» y «después» sueltas repetían la comparación
  assert.equal(flujo.jobs.publicar.steps.find((s: any) => s.name === "Correo al cliente").with.attachments, "capturas/comparacion.png, capturas/panel.png");
});

// Ronda 8: el panel guarda en «main» sin pasar por «contenido». Se ejecutan los mismos pasos del flujo (los
// textos «run» de la plantilla) en repositorios de Git de verdad, con un «gh» de mentira.
function repositorio() {
  const dir = mkdtempSync(join(tmpdir(), "directos-"));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_ALLOW_PROTOCOL: "file", GIT_AUTHOR_NAME: "x", GIT_AUTHOR_EMAIL: "x@x", GIT_COMMITTER_NAME: "x", GIT_COMMITTER_EMAIL: "x@x" };
  const git = (...a: string[]) => execFileSync("git", a, { cwd: join(dir, "despues"), encoding: "utf-8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", join(dir, "origen.git")], { env });
  execFileSync("git", ["clone", "-q", join(dir, "origen.git"), join(dir, "despues")], { env, stdio: "ignore" });
  const guardar = (archivo: string, texto: string, mensaje: string) => {
    writeFileSync(join(dir, "despues", archivo), texto);
    git("add", "-A");
    git("commit", "-qm", mensaje);
  };
  const subir = (...ramas: string[]) => git("push", "-q", "origin", ...ramas);
  git("checkout", "-q", "-B", "main");
  guardar("a.json", "uno\n", "Primera versión");
  git("branch", "contenido");
  subir("main", "contenido");
  /** Ejecuta un paso del flujo como lo haría GitHub y devuelve lo que deja en GITHUB_OUTPUT. */
  const paso = (trabajo: string, cual: (s: any) => boolean, extra: Record<string, string> = {}, cwd = dir) => {
    const run = flujo.jobs[trabajo].steps.find(cual).run as string;
    writeFileSync(join(dir, "salida"), "");
    execFileSync("bash", ["-e", "-c", `gh() { if [ "$1" = api ]; then echo "\${ULTIMA:-7}"; else echo "$@" >> "${dir}/gh"; fi; }\n${run}`], { cwd, env: { ...env, GITHUB_OUTPUT: join(dir, "salida"), GITHUB_STEP_SUMMARY: join(dir, "resumen"), GITHUB_SHA: git("rev-parse", "origin/main"), GITHUB_REPOSITORY: "a/b", GITHUB_REF_NAME: "main", GITHUB_RUN_NUMBER: "7", FLUJO_PUBLICAR: "publicar.yml", ...extra }, stdio: ["ignore", "ignore", "pipe"] });
    return Object.fromEntries(readFileSync(join(dir, "salida"), "utf-8").trim().split("\n").map((l) => l.split("=")));
  };
  const mirar = (extra = {}) => paso("directos", (s) => s.id === "mirar", extra, join(dir, "despues"));
  const ver = (rama: string, archivo: string) => git("show", `origin/${rama}:${archivo}`);
  return { dir, git, guardar, subir, paso, mirar, ver, fin: () => rmSync(dir, { recursive: true, force: true }) };
}

test("directos (ronda 8): ve los cambios del panel guardados en main, y no los de Marcos ni los que ya pasaron por contenido", () => {
  const r = repositorio();
  try {
    r.guardar("codigo.js", "x\n", "Cambio de Marcos");
    r.subir("main");
    assert.equal(r.mirar().cuantos, "0");
    r.guardar("a.json", "dos\n", "Update a.json (via Pages CMS)");
    r.guardar("b.json", "b\n", "Create b.json (via Pages CMS)");
    r.subir("main");
    assert.equal(r.mirar().cuantos, "2");
    // si «contenido» ya los tiene, están revisados
    r.git("push", "-q", "origin", "main:contenido");
    assert.equal(r.mirar().cuantos, "0");
  } finally {
    r.fin();
  }
});

test("directos (ronda 8): lo que rompe se quita de main, y el cliente no pierde lo que escribió", () => {
  const r = repositorio();
  try {
    r.guardar("a.json", "dos\n", "Update a.json (via Pages CMS)");
    r.guardar("codigo.js", "x\n", "Cambio de Marcos entre medias");
    r.guardar("a.json", "roto\n", "Update a.json (via Pages CMS)");
    r.subir("main");
    const { base } = r.mirar();
    r.paso("publicar", (s) => /Quitar de main/.test(s.name ?? ""), { BASE: base });
    r.git("fetch", "-q");
    assert.equal(r.ver("main", "a.json"), "uno"); // la web vuelve a como estaba…
    assert.equal(r.ver("main", "codigo.js"), "x"); // …sin perder lo de Marcos
    assert.equal(r.ver("contenido", "a.json"), "roto"); // y lo del cliente sigue en su panel
    assert.match(readFileSync(join(r.dir, "gh"), "utf-8"), /publicar\.yml --ref main[\s\S]*guardian\.yml --ref contenido/);
    // cuando el cliente lo arregla, pasa a main como siempre
    r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
    r.guardar("a.json", "arreglado\n", "Update a.json (via Pages CMS)");
    r.subir("contenido");
    r.paso("publicar", (s) => /^Publicar/.test(s.name ?? ""));
    r.git("fetch", "-q");
    assert.equal(r.ver("main", "a.json"), "arreglado");
    assert.equal(r.mirar().cuantos, "0");
  } finally {
    r.fin();
  }
});

test("directos (ronda 8): lo que está bien pasa a contenido", () => {
  const r = repositorio();
  try {
    r.guardar("a.json", "dos\n", "Update a.json (via Pages CMS)");
    r.subir("main");
    r.paso("publicar", (s) => /Pasar a contenido lo guardado/.test(s.name ?? ""));
    r.git("fetch", "-q");
    assert.equal(r.ver("contenido", "a.json"), "dos");
  } finally {
    r.fin();
  }
});

test("directos (ronda 8): si las dos ramas cambian la misma línea, no se queda a medias", () => {
  const r = repositorio();
  try {
    r.git("checkout", "-q", "contenido");
    r.guardar("a.json", "pendiente\n", "Update a.json (via Pages CMS)");
    r.subir("contenido");
    r.git("checkout", "-q", "main");
    // Marcos cambia esa línea en main: «contenido» sigue con lo del cliente
    r.guardar("a.json", "de Marcos\n", "Cambio de Marcos");
    r.subir("main");
    r.paso("sincronizar", (s) => /Pasar main a contenido/.test(s.name ?? ""), {}, join(r.dir, "despues"));
    r.git("fetch", "-q");
    assert.equal(r.ver("contenido", "a.json"), "pendiente");
    // el cliente guarda en main y está bien: vale lo último que guardó
    r.git("checkout", "-q", "main");
    r.guardar("a.json", "lo último\n", "Update a.json (via Pages CMS)");
    r.subir("main");
    r.paso("publicar", (s) => /Pasar a contenido lo guardado/.test(s.name ?? ""));
    r.git("fetch", "-q");
    assert.equal(r.ver("contenido", "a.json"), "lo último");
  } finally {
    r.fin();
  }
});

test("plantilla (ronda 19): el cliente recibe correo si se frena su cambio y también si se publica con avisos", () => {
  const p = readFileSync("plantillas/guardian.yml", "utf-8");
  const paso = p.slice(p.indexOf("- name: Correo al cliente"));
  assert.match(paso, /RESULTADO == 'failure'/);
  assert.match(paso, /AVISOS_AL_CLIENTE == 'si' && env\.VEREDICTO == 'publicado-con-avisos'/);
  // y si espera el visto bueno: si no, ve la web igual y no sabe por qué (mes simulado del 23-12)
  assert.match(paso, /AVISOS_AL_CLIENTE == 'si' && env\.VEREDICTO == 'esperando' && github\.ref_name == 'contenido'/);
  assert.match(flujo.jobs.publicar.if, /github\.ref_name == 'contenido' && needs\.revisar\.outputs\.veredicto == 'esperando' && needs\.revisar\.outputs\.correo == 'si'/);
  assert.match(flujo.jobs.publicar.steps.find((s: any) => /^Publicar/.test(s.name ?? "")).if, /VEREDICTO != 'esperando'/); // y no publica
  assert.match(paso, /html_body: file:\/\/correo\.html/);
  // se escribe después de publicar: si la publicación falla, no se le dice que ya está en la web
  assert.ok(p.indexOf("- name: Publicar (pasar") < p.indexOf("- name: Correo al cliente"));
});

test("plantilla (ronda 20): el correo lleva versión de texto, y si el servidor de correo falla no se da por fallido un cambio publicado", () => {
  for (const [archivo, nombre] of [["guardian", "Correo al cliente"], ["informe-mes", "Mandar el informe por correo"]]) {
    const pasos: any[] = Object.values(YAML.parse(readFileSync(`plantillas/${archivo}.yml`, "utf-8")).jobs).flatMap((j: any) => j.steps);
    const i = pasos.findIndex((s) => s.name === nombre);
    assert.equal(pasos[i].with.body, "file://correo.txt");
    assert.equal(pasos[i].with.html_body, "file://correo.html");
    assert.equal(pasos[i].with.convert_markdown, undefined); // lo que escribe el cliente no pasa como HTML
  }
  const pasos: any[] = flujo.jobs.publicar.steps;
  const i = pasos.findIndex((s) => s.name === "Correo al cliente");
  assert.equal(pasos[i]["continue-on-error"], true);
  assert.match(pasos[i + 1].if, /steps\.correo\.outcome == 'failure'/);
  assert.match(pasos[i + 1].run, /::warning/);
});

// Revisión de seguridad (23-12): los programas de la web (npm ci, su generador) se ejecutan en un trabajo que
// no puede escribir en el repositorio ni conoce la clave del correo; publica otro, que no los ejecuta.
for (const archivo of ["guardian.yml", "mi-cambio.yml"])
  test(`plantilla ${archivo}: lo que ejecuta programas de la web no puede escribir en el repositorio`, () => {
    const texto = readFileSync(`plantillas/${archivo}`, "utf-8");
    const f = YAML.parse(texto);
    assert.deepEqual(f.permissions, { contents: "read" });
    const { revisar, publicar } = f.jobs;
    assert.deepEqual(revisar.permissions ?? f.permissions, { contents: "read" });
    for (const s of revisar.steps.filter((x: any) => /actions\/checkout/.test(x.uses ?? ""))) assert.equal(s.with["persist-credentials"], false, "el token se quedaría en .git/config");
    assert.doesNotMatch(JSON.stringify(revisar), /CORREO_CLAVE|GH_TOKEN|github\.token/);
    assert.deepEqual(publicar.permissions, { contents: "write", actions: "write" });
    assert.doesNotMatch(JSON.stringify(publicar), /npm |npx |pip install|\bnode\b/);
    // las acciones de otros autores, fijadas por su commit: una etiqueta la puede mover su autor
    for (const [, accion] of texto.matchAll(/uses: (\S+)/g)) if (!accion.startsWith("actions/")) assert.match(accion, /@[0-9a-f]{40}$/);
  });

test("redirecciones: el parche solo lleva el archivo de redirecciones, y al publicar no entra nada más", () => {
  const r = repositorio();
  const poner = (archivo: string, texto: string) => {
    mkdirSync(join(r.dir, "despues", archivo, ".."), { recursive: true });
    writeFileSync(join(r.dir, "despues", archivo), texto);
  };
  const probar = (redirecciones: string, nuevo: string) => {
    r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
    r.guardar(".guardian.json", JSON.stringify({ redirecciones }), "Update a.json (via Pages CMS)");
    r.guardar("a.json", redirecciones, "Update a.json (via Pages CMS)");
    r.subir("contenido");
    poner(nuevo, "/vieja /nueva 301\n"); // lo añade el Guardián
    poner("basura.js", "x"); // lo deja npm o el generador
    r.paso("revisar", (s) => /^Redirecciones/.test(s.name ?? ""));
    const parche = readFileSync(join(r.dir, "redirecciones.patch"), "utf-8");
    assert.doesNotMatch(parche, /basura/);
    // aunque el parche viniera manipulado, publicar solo acepta ese archivo
    writeFileSync(join(r.dir, "redirecciones.patch"), parche + "diff --git a/malo.yml b/malo.yml\nnew file mode 100644\n--- /dev/null\n+++ b/malo.yml\n@@ -0,0 +1 @@\n+x\n");
    r.git("reset", "-q", "--hard");
    r.git("clean", "-qfd");
    r.paso("publicar", (s) => /^Publicar/.test(s.name ?? ""));
    r.git("fetch", "-q");
    for (const rama of ["main", "contenido"]) {
      assert.equal(r.ver(rama, nuevo), "/vieja /nueva 301");
      assert.doesNotMatch(r.git("ls-tree", "-r", "--name-only", `origin/${rama}`), /malo|basura/);
    }
  };
  try {
    probar("_redirects", "_redirects");
    probar("public/", "public/obras/vieja/index.html");
  } finally {
    r.fin();
  }
});

test("guardian.yml: si el correo no enseña la comparación (dos fotos iguales), tampoco va suelta como adjunto", () => {
  const p = readFileSync("plantillas/guardian.yml", "utf-8");
  assert.ok(p.indexOf("rm -f capturas/comparacion.png") > 0 && p.indexOf("rm -f capturas/comparacion.png") < p.indexOf("- name: Correo al cliente"));
});

// 23-12: en GitHub de verdad, una descarga se quedó parada y la revisión no acababa. Se corta y se prueba otra vez.
for (const flujo of ["guardian.yml", "mi-cambio.yml"])
  test(`${flujo}: si «Instalar» se queda parado, se corta y se repite; si falla las dos veces, el paso falla`, () => {
    const pasos = Object.values((YAML.parse(readFileSync(`plantillas/${flujo}`, "utf-8")) as any).jobs).flatMap((j: any) => j.steps);
    const orden = pasos.find((p: any) => p.name === "Instalar").run as string;
    const probar = (npx: string, sudo = "exit 0") => {
      const d = mkdtempSync(join(tmpdir(), "instalar-"));
      for (const c of ["bin", "tfm", "antes", "despues"]) mkdirSync(join(d, c));
      const falso = (n: string, s: string) => writeFileSync(join(d, "bin", n), `#!/bin/bash\n${s}\n`, { mode: 0o755 });
      falso("npm", "exit 0");
      falso("sudo", sudo);
      falso("npx", `echo x >> ${d}/veces; ${npx.replaceAll("VECES", `$(wc -l < ${d}/veces)`)}`);
      const r = spawnSync("bash", ["-e", "-c", orden], { cwd: d, env: { PATH: `${join(d, "bin")}:${process.env.PATH}`, LIMITE_INSTALAR: "1" }, timeout: 20000 });
      return { salida: r.status, veces: readFileSync(join(d, "veces"), "utf-8").trim().split("\n").length };
    };
    assert.deepEqual(probar("exit 0"), { salida: 0, veces: 1 });
    assert.deepEqual(probar('[ "VECES" -gt 1 ] || sleep 30'), { salida: 0, veces: 2 });
    // las letras de más no son imprescindibles: si su descarga falla o se corta, se revisa igual
    assert.deepEqual(probar("exit 0", "exit 124"), { salida: 0, veces: 1 });
    const mal = probar("exit 1");
    assert.equal(mal.veces, 2);
    assert.notEqual(mal.salida, 0);
  });

// Mes simulado (23-12): lo que se ve al encadenar muchos cambios.
/** Pulsa «Deshacer mi último cambio»: el mismo paso del flujo, firmado por el Guardián. */
function pulsarDeshacer(r: ReturnType<typeof repositorio>) {
  r.git("fetch", "-q");
  r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
  const { GIT_AUTHOR_NAME: _, GIT_AUTHOR_EMAIL: __, ...env } = process.env;
  execFileSync("bash", ["-e", "-c", deshacer], { cwd: join(r.dir, "despues"), env: { ...env, GIT_CONFIG_GLOBAL: "/dev/null", HASTA: "ultimo", GITHUB_STEP_SUMMARY: join(r.dir, "resumen") }, stdio: "ignore" });
  r.git("fetch", "-q");
}

test("deshacer: un cambio que se quitó de main se deshace él, no el bueno de antes", () => {
  const r = repositorio();
  try {
    r.guardar("bueno.json", "bueno\n", "Create bueno.json (via Pages CMS)");
    r.subir("main", "main:contenido");
    r.guardar("a.json", "roto\n", "Update a.json (via Pages CMS)");
    r.subir("main");
    r.paso("publicar", (s) => /Quitar de main/.test(s.name ?? ""), { BASE: r.mirar().base, GIT_AUTHOR_NAME: "Guardián" }); // así firma en GitHub
    pulsarDeshacer(r);
    assert.equal(r.ver("contenido", "a.json"), "uno");
    assert.equal(r.ver("contenido", "bueno.json"), "bueno");
  } finally {
    r.fin();
  }
});

test("deshacer: la foto que se subió para ese cambio se va con él; otra que no usa, no", () => {
  const r = repositorio();
  try {
    r.git("checkout", "-q", "contenido");
    r.guardar("otra.jpg", "otra", "Create otra.jpg (via Pages CMS)");
    r.guardar("nueva.heic", "foto", "Create nueva.heic (via Pages CMS)");
    r.guardar("a.json", "foto: nueva.heic\n", "Update a.json (via Pages CMS)");
    r.subir("contenido");
    pulsarDeshacer(r);
    assert.equal(r.ver("contenido", "a.json"), "uno");
    assert.throws(() => r.ver("contenido", "nueva.heic"));
    assert.equal(r.ver("contenido", "otra.jpg"), "otra");
  } finally {
    r.fin();
  }
});

// «publicar» solo baja .guardian.json: juntar ramas, quitar un cambio y añadir una redirección tienen que ir igual.
test("publicar: funciona sin bajar los archivos de la web", () => {
  const paso = flujo.jobs.publicar.steps.find((s: any) => s.name === "Versión revisada");
  assert.equal(paso.with["sparse-checkout"], ".guardian.json");
  const r = repositorio();
  const aligerar = () => {
    rmSync(join(r.dir, "despues"), { recursive: true, force: true });
    execFileSync("git", ["-C", join(r.dir, "origen.git"), "config", "uploadpack.allowFilter", "true"]);
    execFileSync("git", ["clone", "-q", "--filter=blob:none", "--no-checkout", `file://${join(r.dir, "origen.git")}`, join(r.dir, "despues")], { stdio: "ignore" });
    r.git("sparse-checkout", "set", "--no-cone", ".guardian.json");
  };
  try {
    r.guardar(".guardian.json", '{"redirecciones":"_redirects"}', "Guardián");
    r.guardar("foto.jpg", "foto", "Foto");
    r.subir("main", "main:contenido");
    r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
    r.guardar("a.json", "dos\n", "Update a.json (via Pages CMS)");
    r.subir("contenido");
    aligerar();
    r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
    assert.throws(() => readFileSync(join(r.dir, "despues/foto.jpg")), "no se ha bajado");
    writeFileSync(join(r.dir, "redirecciones.patch"), "diff --git a/_redirects b/_redirects\nnew file mode 100644\n--- /dev/null\n+++ b/_redirects\n@@ -0,0 +1 @@\n+/a /b 301\n");
    r.paso("publicar", (s) => /^Publicar/.test(s.name ?? ""));
    r.git("fetch", "-q");
    assert.equal(r.ver("main", "a.json"), "dos");
    assert.equal(r.ver("main", "_redirects"), "/a /b 301");
    assert.equal(r.ver("contenido", "_redirects"), "/a /b 301");
    assert.equal(r.ver("main", "foto.jpg"), "foto"); // y no se pierde lo que no se bajó

    // guardado en «main» y roto
    r.git("checkout", "-q", "-B", "main", "origin/main");
    r.guardar("a.json", "roto\n", "Update a.json (via Pages CMS)");
    r.subir("main");
    const { base } = r.mirar();
    aligerar();
    r.git("checkout", "-q", "-B", "main", "origin/main");
    r.paso("publicar", (s) => /Quitar de main/.test(s.name ?? ""), { BASE: base });
    r.git("fetch", "-q");
    assert.equal(r.ver("main", "a.json"), "dos");
    assert.equal(r.ver("contenido", "a.json"), "roto");
    assert.equal(r.ver("main", "foto.jpg"), "foto");
  } finally {
    r.fin();
  }
});

// Cuarta noche (24-12): ningún cambio se queda sin revisar porque se junte con otro.
test("colas: cada rama tiene la suya, y lo que escribe en las ramas va por turnos sin que se pierda ninguno", () => {
  const leer = (f: string) => YAML.parse(readFileSync(`plantillas/${f}`, "utf-8"));
  assert.equal(flujo.concurrency.group, "guardian-${{ github.ref_name }}");
  for (const f of ["mi-cambio.yml", "actualizaciones.yml", "deshacer.yml"]) assert.doesNotMatch(leer(f).concurrency?.group ?? "", /guardian/, f);
  for (const f of ["guardian.yml", "mi-cambio.yml", "actualizaciones.yml", "deshacer.yml"])
    for (const [nombre, j] of Object.entries<any>(leer(f).jobs))
      if (/git push|pulls\/\$PR\/merge/.test(JSON.stringify(j))) assert.deepEqual(j.concurrency, { group: "guardian-publicar", queue: "max" }, `${f} › ${nombre}`);
});

test("directos: si el Guardián publica algo mientras espera, lo guardado en main se revisa igual; solo se deja para la siguiente si la hay", () => {
  const r = repositorio();
  try {
    r.guardar("a.json", "dos\n", "Update a.json (via Pages CMS)");
    r.subir("main");
    const suyo = r.git("rev-parse", "HEAD");
    // entre medias se publica un cambio bueno de «contenido»
    r.git("checkout", "-q", "contenido");
    r.guardar("b.json", "b\n", "Create b.json (via Pages CMS)");
    r.subir("contenido");
    r.paso("publicar", (s) => /^Publicar/.test(s.name ?? ""), { GITHUB_SHA: r.git("rev-parse", "HEAD") });
    r.git("fetch", "-q");
    assert.notEqual(r.git("rev-parse", "origin/main"), suyo);
    assert.equal(r.mirar({ GITHUB_SHA: suyo }).cuantos, "1");
    assert.equal(r.mirar({ GITHUB_SHA: suyo, ULTIMA: "8" }).cuantos, "despues");
  } finally {
    r.fin();
  }
});

test("sincronizar: no pasa a contenido lo que el cliente ha guardado después en main, que está sin revisar", () => {
  const r = repositorio();
  try {
    r.guardar("codigo.js", "x\n", "Cambio de Marcos");
    r.subir("main");
    const suyo = r.git("rev-parse", "HEAD");
    r.guardar("a.json", "roto\n", "Update a.json (via Pages CMS)");
    r.subir("main");
    r.paso("sincronizar", (s) => /Pasar main a contenido/.test(s.name ?? ""), { GITHUB_SHA: suyo }, join(r.dir, "despues"));
    r.git("fetch", "-q");
    assert.equal(r.ver("contenido", "codigo.js"), "x");
    assert.equal(r.ver("contenido", "a.json"), "uno");
    assert.equal(r.mirar().cuantos, "1"); // y su revisión lo sigue viendo
  } finally {
    r.fin();
  }
});

test("versión publicada: un cambio de Marcos que aún no está en contenido no parece quitado por el cliente", () => {
  const r = repositorio();
  const antes = (archivo: string) => {
    rmSync(join(r.dir, "antes"), { recursive: true, force: true });
    r.git("worktree", "prune");
    r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
    r.paso("revisar", (s) => /^Versión publicada/.test(s.name ?? ""), { BASE: "" });
    return readFileSync(join(r.dir, "antes", archivo), "utf-8");
  };
  const publicar = () => r.paso("publicar", (s) => /^Publicar/.test(s.name ?? ""));
  try {
    r.guardar("marcos.json", "1\n", "Marcos");
    r.subir("main", "main:contenido");
    r.guardar("marcos.json", "2\n", "Marcos cambia el contenido");
    r.subir("main");
    const deMarcos = r.git("rev-parse", "HEAD");
    r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
    r.guardar("a.json", "dos\n", "Update a.json (via Pages CMS)");
    r.subir("contenido");
    assert.equal(antes("marcos.json"), "1\n"); // igual que en «contenido»: solo se ve lo del cliente
    // se publica y, a la vez, lo de Marcos pasa a «contenido»: las dos ramas tienen ya todo
    publicar();
    r.paso("sincronizar", (s) => /Pasar main a contenido/.test(s.name ?? ""), { GITHUB_SHA: deMarcos }, join(r.dir, "despues"));
    r.git("fetch", "-q");
    assert.equal(antes("marcos.json"), "2\n");
    assert.equal(antes("a.json"), "dos\n"); // lo ya publicado no vuelve a salir como cambio
  } finally {
    r.fin();
  }
});

test("publicar: si contenido ha avanzado mientras se revisaba, la redirección se añade encima y solo se publica lo revisado", () => {
  const r = repositorio();
  try {
    r.guardar(".guardian.json", '{"redirecciones":"_redirects"}', "Guardián");
    r.subir("main", "main:contenido");
    r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
    r.guardar("a.json", "dos\n", "Update a.json (via Pages CMS)");
    const revisado = r.git("rev-parse", "HEAD");
    r.guardar("b.json", "sin revisar\n", "Create b.json (via Pages CMS)");
    r.subir("contenido");
    r.git("checkout", "-q", "-B", "contenido", revisado);
    writeFileSync(join(r.dir, "redirecciones.patch"), "diff --git a/_redirects b/_redirects\nnew file mode 100644\n--- /dev/null\n+++ b/_redirects\n@@ -0,0 +1 @@\n+/a /b 301\n");
    r.paso("publicar", (s) => /^Publicar/.test(s.name ?? ""));
    r.git("fetch", "-q");
    assert.equal(r.ver("main", "a.json"), "dos");
    assert.equal(r.ver("main", "_redirects"), "/a /b 301");
    assert.throws(() => r.ver("main", "b.json"));
    assert.equal(r.ver("contenido", "b.json"), "sin revisar");
    assert.equal(r.ver("contenido", "_redirects"), "/a /b 301");
  } finally {
    r.fin();
  }
});

test("publicar: si Marcos cambió la misma línea en main, no se queda sin publicar: vale lo del cliente", () => {
  const r = repositorio();
  try {
    r.guardar("a.json", "de Marcos\n", "Cambio de Marcos");
    r.subir("main");
    r.git("checkout", "-q", "contenido");
    r.guardar("a.json", "del cliente\n", "Update a.json (via Pages CMS)");
    r.subir("contenido");
    r.paso("publicar", (s) => /^Publicar/.test(s.name ?? ""));
    r.git("fetch", "-q");
    assert.equal(r.ver("main", "a.json"), "del cliente");
  } finally {
    r.fin();
  }
});

test("deshacer mientras se publica: la web acaba sin el cambio, y un guardado frenado antes no se cuela", () => {
  const r = repositorio();
  try {
    r.git("checkout", "-q", "contenido");
    r.guardar("a.json", "dos\n", "Update a.json (via Pages CMS)");
    r.subir("contenido");
    const revisado = r.git("rev-parse", "HEAD");
    pulsarDeshacer(r);
    r.git("checkout", "-q", "-B", "contenido", revisado);
    r.paso("publicar", (s) => /^Publicar/.test(s.name ?? ""));
    r.git("fetch", "-q");
    assert.equal(r.ver("main", "a.json"), "dos"); // la revisión que ya iba en marcha acaba
    r.git("checkout", "-q", "-B", "contenido", "origin/contenido");
    r.paso("publicar", (s) => /^Publicar/.test(s.name ?? "")); // la que lanza «Deshacer»
    r.git("fetch", "-q");
    assert.equal(r.ver("main", "a.json"), "uno");
  } finally {
    r.fin();
  }
});

test("publicar: lo que dejó la revisión se abre aparte y solo se cogen los archivos conocidos", () => {
  const pasos = flujo.jobs.publicar.steps;
  assert.equal(pasos.find((s: any) => /download-artifact/.test(s.uses ?? "")).with.path, "${{ runner.temp }}/revision");
  const dir = mkdtempSync(join(tmpdir(), "coger-"));
  try {
    for (const c of ["temp/revision/capturas", "temp/revision/despues", "web"]) mkdirSync(join(dir, c), { recursive: true });
    for (const f of ["correo.html", "capturas/panel.png", "despues/otra.txt", "otra.txt"]) writeFileSync(join(dir, "temp/revision", f), "x");
    execFileSync("bash", ["-e", "-c", pasos.find((s: any) => s.name === "Coger solo lo que hace falta").run], { cwd: join(dir, "web"), env: { ...process.env, RUNNER_TEMP: join(dir, "temp") } });
    const hay = (f: string) => { try { return !!readFileSync(join(dir, "web", f)); } catch { return false; } };
    assert.deepEqual(["correo.html", "capturas/panel.png", "despues/otra.txt", "otra.txt"].map(hay), [true, true, false, false]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("actualizaciones: solo se une lo que se probó, y solo si sale del propio repositorio", () => {
  const unir = YAML.parse(readFileSync("plantillas/actualizaciones.yml", "utf-8")).jobs.unir;
  assert.match(unir.if, /head_repository\.full_name == github\.repository/);
  const paso = unir.steps.find((s: any) => s.id === "unir");
  assert.equal(paso.env.PROBADO, "${{ github.event.workflow_run.head_sha }}");
  assert.match(paso.run, /-f sha="\$PROBADO"/);
});

// Seguridad (25-12): lo guardado directamente en «main» no sale en internet hasta que el Guardián lo mira.
test("publicado.yml: copia main en «publicado» sin el panel ni los flujos, y espera si queda algo del panel sin revisar", () => {
  const r = repositorio();
  const run = YAML.parse(readFileSync("plantillas/publicado.yml", "utf-8")).jobs.copiar.steps.find((s: any) => /Copiar main/.test(s.name ?? "")).run as string;
  const copiar = () => {
    r.git("fetch", "-q", "--prune", "origin");
    execFileSync("bash", ["-e", "-c", run], { cwd: join(r.dir, "despues"), env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", RUNNER_TEMP: r.dir, GITHUB_STEP_SUMMARY: join(r.dir, "resumen") }, stdio: ["ignore", "ignore", "pipe"] });
    r.git("fetch", "-q", "origin");
  };
  try {
    mkdirSync(join(r.dir, "despues/.github/workflows"), { recursive: true });
    r.guardar(".github/workflows/x.yml", "x\n", "Flujo");
    r.guardar(".pages.yml", "content: []\n", "Panel");
    r.subir("main", "main:contenido");
    copiar(); // la primera vez crea la rama
    assert.equal(r.git("ls-tree", "-r", "--name-only", "origin/publicado"), "a.json");
    const primera = r.git("rev-parse", "origin/publicado");
    copiar(); // sin nada nuevo, no hace otra copia
    assert.equal(r.git("rev-parse", "origin/publicado"), primera);
    // el panel guarda en «main» sin pasar por «contenido», y Marcos sube algo detrás: no sale ninguno
    r.guardar("a.json", "sin revisar\n", "Update a.json (via Pages CMS)");
    r.guardar("codigo.js", "x\n", "Cambio de Marcos");
    r.subir("main");
    copiar();
    assert.equal(r.ver("publicado", "a.json"), "uno");
    // el Guardián lo da por bueno: pasa a «contenido», lanza este flujo, y sale
    r.paso("publicar", (s) => /Pasar a contenido lo guardado/.test(s.name ?? ""));
    assert.match(readFileSync(join(r.dir, "gh"), "utf-8"), /workflow run publicar\.yml --ref main/);
    copiar();
    assert.equal(r.ver("publicado", "a.json"), "sin revisar");
    assert.equal(r.ver("publicado", "codigo.js"), "x");
    // uno que rompe: el Guardián lo quita de «main», y no ha llegado a salir
    r.git("checkout", "-q", "-B", "main", "origin/main");
    r.guardar("a.json", "roto\n", "Update a.json (via Pages CMS)");
    r.subir("main");
    copiar();
    const { base } = r.mirar();
    r.paso("publicar", (s) => /Quitar de main/.test(s.name ?? ""), { BASE: base });
    copiar();
    assert.equal(r.ver("publicado", "a.json"), "sin revisar");
    assert.ok(!r.git("log", "--format=%H", "-S", "roto", "origin/publicado"), "nunca ha estado en lo publicado");
    // lo que alguien cambie en «publicado» lo pisa la copia siguiente
    r.git("checkout", "-q", "-B", "publicado", "origin/publicado");
    r.guardar("a.json", "colado\n", "Update a.json (via Pages CMS)");
    r.subir("publicado");
    copiar();
    assert.equal(r.ver("publicado", "a.json"), "sin revisar");
  } finally {
    r.fin();
  }
});
