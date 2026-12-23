import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDelDetector, escribirMensaje } from "./mensaje.js";

test("una foto que sale muy recortada es un aviso leve que dice qué foto y cuánto se pierde", () => {
  const p = { tipo: "foto-recortada", firma: "foto-recortada: inicio en movil (/img/cartel.jpg)", detalle: "/img/cartel.jpg · se corta el 68 % de la foto · index.html" };
  const a = avisosDelDetector([p], "", [{ etiqueta: "Foto de portada", despues: "/img/cartel.jpg" } as any]);
  assert.equal(a.length, 1);
  assert.equal(a[0].grave, false);
  assert.match(a[0].que, /la foto cartel sale/);
  assert.match(a[0].que, /68 %/);
  assert.match(a[0].hacer, /apaisada|horizontal|recort/);
});

test("la misma foto recortada en móvil y ordenador es un solo aviso, con el nombre que subió el cliente y el peor recorte", () => {
  const ps = [
    { tipo: "foto-recortada", firma: "foto-recortada: x en movil (/a/vertical-qH9erTsm-640w.jpeg)", detalle: "/a/vertical-qH9erTsm-640w.jpeg · se corta el 62 % de la foto · index.html" },
    { tipo: "foto-recortada", firma: "foto-recortada: x en ordenador (/a/vertical-qH9erTsm-960w.jpeg)", detalle: "/a/vertical-qH9erTsm-960w.jpeg · se corta el 63 % de la foto · index.html" },
  ];
  const a = avisosDelDetector(ps, "", [{ etiqueta: "Portada", despues: "/img/vertical.jpeg" } as any]);
  // una portada que enseña una foto distinta cada vez: si el cambio no la nombra ni sube fotos, no es suya
  assert.deepEqual(avisosDelDetector(ps, "", [{ etiqueta: "Título", despues: "Hola" } as any]), []);
  assert.equal(avisosDelDetector(ps, "", [{ etiqueta: "Título", despues: "Hola" } as any], [], ["img/vertical.jpeg"]).length, 1);
  assert.equal(a.length, 1);
  assert.match(a[0].que, /la foto vertical sale/);
  assert.match(a[0].que, /63 %/);
});

test("si ya se avisa de que la foto nueva tiene otra forma, no se repite el aviso de recorte del mismo campo", () => {
  const forma = { grave: false, donde: "Portada › Foto", que: "la foto nueva es vertical y la que había era apaisada: …", hacer: "…" };
  const recorte = { grave: false, donde: "Portada › Foto", que: "la foto vertical sale muy recortada: no se ve el 63 % de la foto", hacer: "…" };
  const m = escribirMensaje({ nombreWeb: "w", cambios: [], entradasNuevas: [], entradasBorradas: [], fotosNuevas: [], fotosBorradas: [], avisos: [forma, recorte], problemas: [], log: "" });
  assert.equal(m.avisos.length, 1);
});

// Astro 7 usa Zod 4, que escribe los errores de otra forma que Zod 3 (comprobado en node_modules/zod/v4/locales/en.js)
test("errores de Astro 7 (Zod 4) traducidos a palabras normales", () => {
  const log = [
    "[InvalidContentEntryDataError] noticias → hola data does not match collection schema.",
    "",
    "  title**: **title: Invalid input: expected string, received undefined",
    "  summary**: **summary: Too big: expected string to have <=160 characters",
    "  tags**: **tags: Too small: expected array to have >=1 items",
    "  order**: **order: Too small: expected number to be >=1",
    "  status**: **status: Invalid option: expected one of \"open\"|\"closed\"",
    "  url**: **url: Invalid URL",
    "  email**: **email: Invalid email address",
    "",
    "  Hint:",
  ].join("\n");
  const textos = avisosDelDetector([{ tipo: "frenado", firma: "frenado", detalle: "" }], log, []).map((a) => `${a.donde}: ${a.que}`);
  assert.deepEqual(textos, [
    "title: es obligatorio y está vacío",
    "summary: es demasiado largo (máximo 160 letras)",
    "tags: necesita al menos 1 elementos",
    "order: tiene que ser 1 o más",
    "status: no es una de las opciones permitidas",
    "url: no es una dirección web válida (tiene que empezar por https://)",
    "email: no es un correo electrónico válido",
  ]);
});

test("en el correo, «Qué hacer:» empieza en mayúscula", () => {
  const a = { grave: true, donde: "Inicio › Título", que: "se sale de la pantalla", hacer: "acórtalo" };
  const m = escribirMensaje({ nombreWeb: "w", cambios: [], entradasNuevas: [], entradasBorradas: [], fotosNuevas: [], fotosBorradas: [], avisos: [a], problemas: [], log: "" });
  assert.match(m.texto, /\*\*Qué hacer:\*\* Acórtalo\./);
});

test("errores de Astro 7: «mínimo 1 letra» es que está vacío o solo tiene espacios (trim().min(1))", () => {
  const log = "[InvalidContentEntryDataError] secoes → a data does not match collection schema.\n\n  titulo**: **titulo: Too small: expected string to have >=1 characters\n\n  Hint:";
  const [a] = avisosDelDetector([{ tipo: "frenado", firma: "frenado", detalle: "" }], log, []);
  assert.equal(a.que, "está vacío o solo tiene espacios, y no puede quedarse así");
});

test("escribirMensaje: una entrada renombrada sale como «Cambiado de nombre», no como nueva y borrada", () => {
  const m = escribirMensaje({ nombreWeb: "Web", cambios: [], entradasNuevas: ["paginas/alrededores.md"], entradasBorradas: ["paginas/entorno.md"], renombradas: [{ de: "paginas/entorno.md", a: "paginas/alrededores.md" }], fotosNuevas: [], fotosBorradas: [], avisos: [], problemas: [], log: "" });
  assert.match(m.texto, /Has cambiado el nombre: entorno → alrededores/);
  assert.doesNotMatch(m.texto, /Nuevo:|Borrado:/);
});
