// Pruebas del estudio de cambios reales (ampliación 1). npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { leerMensaje, resultadoPublicacion, clasificarArchivos, recuperacion, resumir, type Registro } from "./clasificar.js";

test("mensaje: lee la acción y la ruta de los cuatro mensajes de Pages CMS", () => {
  assert.deepEqual(leerMensaje("Update content/posts/hola.md (via Pages CMS)"), { accion: "modificar", rutas: ["content/posts/hola.md"] });
  assert.deepEqual(leerMensaje("Create src/data/obra.json (via Pages CMS)"), { accion: "crear", rutas: ["src/data/obra.json"] });
  assert.deepEqual(leerMensaje("Delete public/foto.jpg (via Pages CMS)\n\nalgo más"), { accion: "borrar", rutas: ["public/foto.jpg"] });
  assert.deepEqual(leerMensaje("Rename a.md to b.md (via Pages CMS)"), { accion: "renombrar", rutas: ["a.md", "b.md"] });
});

test("mensaje: lo que no es un cambio de Pages CMS no cuenta", () => {
  assert.equal(leerMensaje("Connect Pages CMS (#18)"), null);
  assert.equal(leerMensaje("Arreglo el CSS"), null);
});

test("mensaje: cambiar la configuración del panel (.pages.yml) lo hace el programador, no el cliente", () => {
  assert.equal(leerMensaje("Update .pages.yml (via Pages CMS)"), null);
});

test("publicación: sin nada guardado no hay dato", () => {
  assert.deepEqual(resultadoPublicacion([], []), { estado: "sin-dato", plataformas: [] });
});

test("publicación: Netlify y Vercel con éxito cuentan como publicado", () => {
  const r = resultadoPublicacion(
    [{ context: "netlify/mi-web/deploy-preview", state: "success" }, { context: "Vercel", state: "success" }],
    [],
  );
  assert.deepEqual(r, { estado: "publicado", plataformas: ["netlify", "vercel"] });
});

test("publicación: un fallo en cualquier paso cuenta como fallo, aunque otro saliera bien", () => {
  const r = resultadoPublicacion(
    [{ context: "Cloudflare Pages", state: "failure" }],
    [{ app: "github-actions", name: "build", conclusion: "success" }],
  );
  assert.equal(r.estado, "fallo");
  assert.deepEqual(r.plataformas, ["cloudflare", "github-actions"]);
});

test("publicación: cancelado u omitido no es fallo; en marcha es pendiente", () => {
  assert.equal(resultadoPublicacion([], [{ app: "github-actions", name: "deploy", conclusion: "cancelled" }]).estado, "sin-dato");
  assert.equal(resultadoPublicacion([], [{ app: "github-actions", name: "deploy", conclusion: null }]).estado, "pendiente");
  assert.equal(resultadoPublicacion([], [{ app: "github-actions", name: "pages build and deployment", conclusion: "failure" }]).plataformas[0], "github-pages");
});

test("archivos: separa contenido de fotos y apunta formato y tamaño de las fotos", () => {
  const r = clasificarArchivos([
    { filename: "content/obras/a.md", status: "modified", additions: 3, deletions: 1 },
    { filename: "public/img/IMG_1234.HEIC", status: "added", additions: 0, deletions: 0 },
  ], { "public/img/IMG_1234.HEIC": 4_200_000 });
  assert.equal(r.tipo, "mixto");
  assert.deepEqual(r.fotos, [{ formato: "heic", bytes: 4_200_000 }]);
  assert.deepEqual(r.contenido, ["md"]);
});

test("archivos: solo texto es «contenido»; solo fotos es «foto»", () => {
  assert.equal(clasificarArchivos([{ filename: "data/inicio.json", status: "modified", additions: 1, deletions: 1 }]).tipo, "contenido");
  assert.equal(clasificarArchivos([{ filename: "img/a.webp", status: "added", additions: 0, deletions: 0 }]).tipo, "foto");
});

const base = { repo: "x/y", accion: "modificar" as const, tipo: "contenido" as const, fotos: [], contenido: ["md"], plataformas: [] };

test("recuperación: tras un fallo, busca el siguiente cambio publicado, quién lo hizo y cuánto tardó", () => {
  const regs: Registro[] = [
    { ...base, sha: "1", fecha: "2026-01-01T10:00:00Z", panel: true, estado: "fallo" },
    { ...base, sha: "2", fecha: "2026-01-01T10:05:00Z", panel: true, estado: "fallo" },
    { ...base, sha: "3", fecha: "2026-01-01T12:00:00Z", panel: false, estado: "publicado" },
  ];
  assert.deepEqual(recuperacion(regs, 0), { arreglado: true, porPanel: false, minutos: 120, intentos: 2 });
});

test("recuperación: si nunca vuelve a publicarse, queda sin arreglar", () => {
  const regs: Registro[] = [{ ...base, sha: "1", fecha: "2026-01-01T10:00:00Z", panel: true, estado: "fallo" }];
  assert.deepEqual(recuperacion(regs, 0), { arreglado: false, porPanel: false, minutos: null, intentos: 1 });
});

test("resumen: cuenta webs, cambios, fallos sobre los que tienen dato y formatos de foto", () => {
  const regs: Registro[] = [
    { ...base, sha: "1", fecha: "2026-01-01T10:00:00Z", panel: true, estado: "publicado", plataformas: ["netlify"] },
    { ...base, sha: "2", fecha: "2026-01-02T10:00:00Z", panel: true, estado: "fallo", plataformas: ["netlify"] },
    { ...base, sha: "3", fecha: "2026-01-02T11:00:00Z", panel: false, estado: "publicado", plataformas: ["netlify"] },
    { ...base, repo: "z/w", sha: "4", fecha: "2026-01-03T10:00:00Z", panel: true, estado: "sin-dato", tipo: "foto", fotos: [{ formato: "jpg", bytes: 9_000_000 }], contenido: [] },
  ];
  const r = resumir(regs);
  assert.equal(r.webs, 2);
  assert.equal(r.cambiosPanel, 3);
  assert.equal(r.conDato, 2);
  assert.equal(r.fallos, 1);
  assert.equal(r.porcentajeFallos, 50);
  assert.equal(r.websConAlgunFallo, 1);
  assert.deepEqual(r.fotosPorFormato, { jpg: 1 });
  assert.equal(r.fotosDeMasDe5MB, 1);
  assert.equal(r.arreglos.porProgramador, 1);
  assert.equal(r.arreglos.medianaMinutos, 60);
});

import { meses, dias, esperaPorLimite } from "./recoger.js";

test("búsqueda: parte el periodo en meses (cada búsqueda de GitHub da como mucho 1000)", () => {
  assert.deepEqual(meses("2026-10", "2026-12"), ["2026-10-01..2026-10-31", "2026-11-01..2026-11-30", "2026-12-01..2026-12-31"]);
  assert.deepEqual(meses("2025-12", "2026-01"), ["2025-12-01..2025-12-31", "2026-01-01..2026-01-31"]);
});

test("límite de GitHub: espera hasta el reinicio si quedan pocas consultas, y nada si quedan muchas", () => {
  const ahora = 1_000_000;
  assert.equal(esperaPorLimite({ restantes: 500, reinicio: 2000 }, ahora), 0);
  assert.equal(esperaPorLimite({ restantes: 3, reinicio: 1100 }, ahora), 101_000);
});

test("búsqueda por días: un rango por día, para repartir la muestra por todo el año", () => {
  assert.deepEqual(dias("2026-02"), Array.from({ length: 28 }, (_, i) => `2026-02-${String(i + 1).padStart(2, "0")}`));
  assert.equal(dias("2024-02").length, 29);
});

test("resumen: los cambios que solo se añaden para ver cómo se arregló un fallo no cuentan en la muestra", () => {
  const regs: Registro[] = [
    { ...base, sha: "1", fecha: "2026-01-01T10:00:00Z", panel: true, estado: "fallo" },
    { repo: "x/y", sha: "2", fecha: "2026-01-01T11:00:00Z", panel: true, extra: true, estado: "fallo", plataformas: [] },
    { repo: "x/y", sha: "3", fecha: "2026-01-01T12:00:00Z", panel: false, extra: true, estado: "publicado", plataformas: [] },
  ];
  const r = resumir(regs);
  assert.equal(r.cambiosPanel, 1);
  assert.equal(r.conDato, 1);
  assert.equal(r.fallos, 1);
  assert.equal(r.arreglos.medianaMinutos, 120);
});

import { ventanasDespues } from "./recoger.js";

test("después de un fallo: ventanas de 7 días hacia delante (GitHub da primero los cambios más nuevos)", () => {
  assert.deepEqual(ventanasDespues("2026-01-01T10:00:00Z", 2), [
    { desde: "2026-01-01T10:00:00.000Z", hasta: "2026-01-08T10:00:00.000Z" },
    { desde: "2026-01-08T10:00:00.000Z", hasta: "2026-01-15T10:00:00.000Z" },
  ]);
});

test("publicación: con soloPublicar, una comprobación que no publica (lint, lighthouse) no cuenta", () => {
  const ck = [
    { app: "github-actions", name: "lighthouse", conclusion: "failure" },
    { app: "github-actions", name: "build-and-deploy", conclusion: "success" },
  ];
  assert.equal(resultadoPublicacion([], ck).estado, "fallo");
  assert.equal(resultadoPublicacion([], ck, true).estado, "publicado");
  assert.equal(resultadoPublicacion([{ context: "Vercel", state: "failure" }], [], true).estado, "fallo");
});

test("resumen: distingue el cambio que rompe una web que iba bien del que llega con la web ya rota", () => {
  const regs: Registro[] = [
    { ...base, sha: "1", fecha: "2026-01-01T10:00:00Z", panel: true, estado: "fallo", antes: "publicado" },
    { ...base, sha: "2", fecha: "2026-01-02T10:00:00Z", panel: true, estado: "fallo", antes: "fallo" },
    { ...base, sha: "3", fecha: "2026-01-03T10:00:00Z", panel: true, estado: "fallo", antes: "sin-dato" },
  ];
  const r = resumir(regs);
  assert.equal(r.fallos, 3);
  assert.equal(r.rompen, 1);
  assert.equal(r.llegaYaRota, 1);
});

test("resumir: la tasa de «rompe» se calcula sobre los cambios hechos con la web funcionando", () => {
  const r = (sha: string, estado: any, antes: any): Registro => ({ repo: "a/b", sha, fecha: `2026-01-0${sha}T10:00:00Z`, panel: true, estado, antes, plataformas: [] });
  const regs = [r("1", "publicado", "publicado"), r("2", "fallo", "publicado"), r("3", "fallo", "fallo"), r("4", "publicado", "fallo"), r("5", "publicado", "sin-dato")];
  const t = resumir(regs).tasaRompe;
  // con la web bien antes: los cambios 1 y 2; de ellos rompe 1 → 50 %
  assert.deepEqual(t, { conWebBien: 2, rompen: 1, porcentaje: 50 });
});
