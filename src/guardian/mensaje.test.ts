import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDelDetector, escribirMensaje } from "./mensaje.js";

test("una foto que sale muy recortada es un aviso leve que dice qué foto y cuánto se pierde", () => {
  const p = { tipo: "foto-recortada", firma: "foto-recortada: inicio en movil (/img/cartel.jpg)", detalle: "/img/cartel.jpg · se corta el 68 % de la foto · index.html" };
  const a = avisosDelDetector([p], "", [{ etiqueta: "Foto de portada" } as any]);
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
  const a = avisosDelDetector(ps, "", [{ etiqueta: "Portada" } as any]);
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
