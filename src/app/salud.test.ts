// Pruebas del informe del mes, parte de «salud de la web»: enlaces a otras webs que ya no funcionan y
// cuándo caducan el certificado (el candado) y el dominio. npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { comprobarEnlaces, dominioDe, enlacesDeFuera, fechaDeRdap, noDejaMirar, saludDeLaWeb, seccionSalud } from "./salud.js";

test("enlacesDeFuera: solo los que van a otras webs, sin repetir, sin correo ni teléfono", () => {
  const html = `<a href="/contacto">c</a><a href="https://instagram.com/x">i</a><a href="https://mi-web.es/obras">propia</a>
    <a href='https://instagram.com/x'>otra vez</a><a href="mailto:a@b.c">m</a><a href="tel:600">t</a><a href="http://viejo.example/pagina">v</a>`;
  assert.deepEqual(enlacesDeFuera(html, "https://mi-web.es/"), ["https://instagram.com/x", "http://viejo.example/pagina"]);
});

test("comprobarEnlaces: dice cuáles dan error (404) o no responden, y deja los que van bien", async () => {
  const s = createServer((req, res) => {
    res.statusCode = req.url === "/bien" ? 200 : req.url === "/solo-get" && req.method === "HEAD" ? 405 : req.url === "/solo-get" ? 200 : 404;
    res.end();
  }).listen(0, "127.0.0.1");
  await new Promise((ok) => s.once("listening", ok));
  const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  try {
    const rotos = await comprobarEnlaces([`${base}/bien`, `${base}/no-esta`, `${base}/solo-get`, "http://127.0.0.1:1/cerrado"]);
    assert.deepEqual(rotos.map((r) => r.url), [`${base}/no-esta`, "http://127.0.0.1:1/cerrado"]);
    assert.match(rotos[0].porque, /404/);
    assert.match(rotos[1].porque, /no responde/);
  } finally {
    s.close();
  }
});

test("fechaDeRdap: saca la fecha de caducidad del dominio de la respuesta RDAP (y nada si no la trae)", () => {
  const rdap = { events: [{ eventAction: "registration", eventDate: "2020-01-02T00:00:00Z" }, { eventAction: "expiration", eventDate: "2027-01-02T00:00:00Z" }] };
  assert.equal(fechaDeRdap(rdap)?.toISOString(), "2027-01-02T00:00:00.000Z");
  assert.equal(fechaDeRdap({}), undefined);
});

test("seccionSalud: avisa si el candado o el dominio caducan en menos de un mes, y lista los enlaces rotos", () => {
  const hoy = new Date("2026-12-13T00:00:00Z");
  const t = seccionSalud({ hoy, certificado: new Date("2026-12-20T00:00:00Z"), dominio: new Date("2027-06-01T00:00:00Z"), rotos: [{ url: "https://viejo.example/p", porque: "da error 404" }], mirados: 7 });
  assert.match(t, /## Salud de la web/);
  assert.match(t, /candado.*caduca en 7 días/);
  assert.match(t, /dominio.*1 de junio de 2027/);
  assert.match(t, /1 de 7 enlaces a otras webs/);
  assert.match(t, /viejo\.example\/p.*404/);
  const bien = seccionSalud({ hoy, certificado: new Date("2027-03-01T00:00:00Z"), rotos: [], mirados: 5 });
  assert.match(bien, /Los 5 enlaces a otras webs funcionan/);
  assert.doesNotMatch(bien, /⚠️/);
});

test("seccionSalud: lo ya caducado se dice en pasado, y sin dominio la web deja de verse (no es el candado)", () => {
  const hoy = new Date("2026-12-13T00:00:00Z");
  const t = seccionSalud({ hoy, certificado: new Date("2026-12-08T00:00:00Z"), dominio: new Date("2026-12-14T00:00:00Z"), rotos: [], mirados: 1 });
  assert.match(t, /candado.*caducó hace 5 días/);
  assert.match(t, /dominio.*caduca en 1 día \(.*la web dejará de verse/);
  assert.match(t, /El enlace a otra web funciona/);
});

test("dominioDe: lo que se registra, también con terminaciones de dos partes", () => {
  assert.equal(dominioDe("www.bar.com"), "bar.com");
  assert.equal(dominioDe("carta.bar.es"), "bar.es");
  assert.equal(dominioDe("www.bar.com.es"), "bar.com.es");
  assert.equal(dominioDe("shop.pub.co.uk"), "pub.co.uk");
});

test("enlacesDeFuera: la propia web con «www» no es otra web", () => {
  assert.deepEqual(enlacesDeFuera('<a href="https://www.mi-web.es/obras">propia</a>', "https://mi-web.es/"), []);
});

test("salud de la web: Instagram o LinkedIn contestan 429, 403 o 999 a un programa; eso no es un enlace roto", async () => {
  for (const codigo of [401, 403, 429, 999]) assert.ok(noDejaMirar({ porque: `da error ${codigo}` }));
  assert.ok(!noDejaMirar({ porque: "da error 404" }));
  const s = createServer((req, res) => {
    const puerto = (s.address() as AddressInfo).port;
    if (req.url === "/") return void res.end(`<a href="http://localhost:${puerto}/instagram">i</a><a href="http://localhost:${puerto}/viejo">v</a>`);
    res.statusCode = req.url === "/instagram" ? 429 : 404;
    res.end();
  }).listen(0);
  await new Promise((ok) => s.once("listening", ok));
  try {
    const t = await saludDeLaWeb(`http://127.0.0.1:${(s.address() as AddressInfo).port}/`);
    assert.doesNotMatch(t, /instagram/);
    assert.match(t, /viejo \(da error 404\)/);
  } finally {
    s.close();
  }
});

test("seccionSalud: con un solo enlace, en singular", () => {
  const t = seccionSalud({ hoy: new Date(), rotos: [{ url: "https://viejo.example/p", porque: "da error 404" }], mirados: 1 });
  assert.match(t, /El único enlace a otra web ya no funciona/);
});
