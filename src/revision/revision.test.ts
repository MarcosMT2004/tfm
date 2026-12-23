// Pruebas de la revisión semanal (ronda 13). Sin internet: con datos escritos aquí y webs de mentira en este ordenador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { createServer as servidorTls } from "node:tls";
import { comparar, evaluar, tocaRevisar, type Mirado, type PaginaMirada, type Revision } from "./evaluar.js";
import { informeRevision } from "./informe.js";
import { aceptaTlsViejo, limpiarError, mirar } from "./mirar.js";

const pagina = (p: Partial<PaginaMirada> = {}): PaginaMirada => ({ ruta: "/", titulo: "Bar Olmo", descripcion: "Tapas en Toledo", canonica: true, noindex: false, conNif: false, desborda: [], rotos: [], consola: [], animaciones: 0, accesibilidad: {}, texto: "Tapas", ...p });
const CABECERAS = { "strict-transport-security": "max-age=1", "content-security-policy": "default-src 'self'; frame-ancestors 'none'", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "permissions-policy": "camera=()" };
const mirado = (m: Partial<Mirado> = {}): Mirado => ({
  url: "https://bar.es/",
  fecha: "2026-12-14T08:00:00Z",
  vigilancia: { paginas: 1, avisos: [], mirado: { enlaces: 4, formularios: 1, candado: 60 } },
  cabeceras: CABECERAS,
  publicadas: [],
  privadasMiradas: 11,
  tlsViejo: false,
  aHttps: true,
  www: true,
  sitemap: true,
  robotsCierra: false,
  paginas: [pagina()],
  ...m,
});
const claves = (m: Partial<Mirado>, antes?: Revision) => evaluar(mirado(m), antes).hallazgos.map((h) => h.clave);

test("evaluar: una web sana no da ningún aviso y dice lo que está bien", () => {
  const r = evaluar(mirado());
  assert.deepEqual(r.hallazgos, []);
  assert.ok(r.bien.length >= 6);
});

test("evaluar: encuentra lo mismo que apuntaban los informes a mano", () => {
  assert.deepEqual(claves({ tlsViejo: true }), ["tls-viejo"]);
  assert.deepEqual(claves({ paginas: [pagina({ ruta: "/legal", conNif: true })] }), ["nif:/legal"]);
  assert.deepEqual(claves({ paginas: [pagina({ ruta: "/legal", conNif: true, noindex: true })] }), []);
  assert.deepEqual(claves({ paginas: [pagina({ ruta: "/mapa", animaciones: 11 })] }), ["animacion:/mapa"]);
  assert.deepEqual(claves({ publicadas: ["/.git/config"] }), ["privado:/.git/config"]);
  assert.deepEqual(claves({ securityCaduca: "2026-12-20T00:00:00Z" }), ["security-txt"]);
  assert.deepEqual(claves({ cabeceras: {} }), ["cabeceras"]);
  assert.deepEqual(claves({ robotsCierra: true }), ["robots"]);
});

test("evaluar: el mismo error de consola en cinco páginas es un aviso, no cinco", () => {
  const consola = ["Refused to load https://bar.es/cdn-cgi/challenge-platform/x.js: Content Security Policy"];
  const r = evaluar(mirado({ paginas: ["/", "/a", "/b"].map((ruta) => pagina({ ruta, titulo: ruta, consola })) }));
  assert.equal(r.hallazgos.length, 1);
  assert.match(r.hallazgos[0].arreglo, /JavaScript Detections/);
});

test("evaluar: lo que no se ha podido mirar se dice, no se da por bueno", () => {
  const r = evaluar(mirado({ tlsViejo: undefined }));
  assert.equal(r.hallazgos.length, 0);
  assert.ok(r.sinMirar.some((x) => /TLS/.test(x)));
  assert.ok(!r.bien.some((x) => /TLS/.test(x)));
});

test("evaluar: si la portada no se abre, solo dice eso", () => {
  const r = evaluar(mirado({ paginas: [], cabeceras: {}, sitemap: false, vigilancia: { paginas: 0, avisos: [{ grave: true, que: "la portada no responde: nadie puede ver la web" }] } }));
  assert.equal(r.hallazgos.length, 1);
  assert.deepEqual(r.bien, []);
});

test("comparar: qué es nuevo, qué sigue y qué se ha arreglado, aunque cambien los días", () => {
  const antes = evaluar(mirado({ tlsViejo: true, vigilancia: { paginas: 1, avisos: [{ grave: true, que: "el candado (certificado de seguridad) caduca en 13 días" }] } }));
  const ahora = evaluar(mirado({ paginas: [pagina({ animaciones: 2 })], vigilancia: { paginas: 1, avisos: [{ grave: true, que: "el candado (certificado de seguridad) caducó hace 1 día" }] } }), antes);
  const c = comparar(antes, ahora);
  assert.deepEqual(c.nuevos.map((h) => h.clave), ["animacion:/"]);
  assert.equal(c.siguen.length, 1);
  assert.deepEqual(c.arreglados.map((h) => h.clave), ["tls-viejo"]);
});

test("evaluar: los enlaces de fuera, sin el teléfono del cliente; y si no contesta ninguno, es la conexión", () => {
  const roto = (url: string, porque: string) => ({ grave: false, que: `un enlace a otra web ya no funciona: ${url} (${porque})` });
  const uno = evaluar(mirado({ vigilancia: { paginas: 1, avisos: [roto("https://wa.me/34600112233?text=Hola", "da error 404"), roto("https://wa.me/34600112233?text=Adios", "da error 404")] } }));
  assert.equal(uno.hallazgos.length, 1);
  assert.ok(!JSON.stringify(uno).includes("600112233"));
  const avisos = ["a", "b", "c", "d"].map((x) => roto(`https://${x}.es/`, "no responde"));
  const caida = evaluar(mirado({ vigilancia: { paginas: 1, avisos } }), uno);
  assert.deepEqual(caida.hallazgos, []);
  assert.equal(caida.sinMirar.length, 1);
  assert.deepEqual(comparar(uno, caida).arreglados, []);
});

test("comparar: no da por arreglado lo que esta vez no se ha podido mirar", () => {
  const antes = evaluar(mirado({ tlsViejo: true }));
  const c = comparar(antes, evaluar(mirado({ tlsViejo: undefined }), antes));
  assert.deepEqual(c.arreglados, []);
});

test("evaluar: accesibilidad y correo, cada cosa una vez", () => {
  const conFallo = ["/", "/a", "/b"].map((ruta) => pagina({ ruta, titulo: ruta, accesibilidad: { "color-contrast": 3 } }));
  const r = evaluar(mirado({ paginas: conFallo, correo: { mx: true, spf: true, dmarc: "none", dnssec: undefined } }));
  assert.deepEqual(r.hallazgos.map((h) => h.clave), ["dmarc", "acceso:color-contrast"]);
  assert.match(r.hallazgos[1].que, /todas las páginas/);
  assert.deepEqual(claves({ correo: { mx: false, spf: false, dmarc: "reject", dnssec: true } }), [], "sin correo propio, el SPF no hace falta");
});

test("erratas que se ven la primera vez, sin confundir los nombres propios", () => {
  const texto = "Exposición en La Mncha\nCastilla La Mancha\nVivo en la Mancha, en Ruidera\nnos percibimos .\nVivo con Marta y con María";
  const r = evaluar(mirado({ paginas: [pagina({ texto })] }));
  assert.deepEqual(r.hallazgos.map((h) => h.clave), ["falta:Mncha", "espacio:percibimos ."]);
  assert.match(r.hallazgos[0].que, /«Mancha»/);
});

const LARGO = "Las obras de esta serie nacen de la memoria familiar y del paisaje de la huerta en primavera";
test("faltas: solo en lo escrito desde la última revisión, y sigue avisando hasta que se corrige", () => {
  const una = evaluar(mirado({ paginas: [pagina({ texto: LARGO })] }));
  assert.deepEqual(una.hallazgos, []);
  const dos = evaluar(mirado({ paginas: [pagina({ texto: `Nacimento\n${LARGO}` })] }), una);
  assert.match(dos.hallazgos[0].que, /«Nacimento».*«Nacimiento»/);
  const tres = evaluar(mirado({ paginas: [pagina({ texto: `Nacimento\n${LARGO}` })] }), dos);
  assert.equal(comparar(dos, tres).siguen.length, 1);
  const cuatro = evaluar(mirado({ paginas: [pagina({ texto: `Nacimiento\n${LARGO}` })] }), tres);
  assert.equal(comparar(tres, cuatro).arreglados.length, 1);
});

test("tocaRevisar: a los siete días de la última, y nunca si no se ha hecho ninguna", () => {
  const ahora = Date.parse("2026-12-22T08:00:00Z");
  assert.equal(tocaRevisar([], ahora), false);
  assert.equal(tocaRevisar(["2026-12-14T08:00:00Z"], ahora), true);
  assert.equal(tocaRevisar(["2026-12-14T08:00:00Z", "2026-12-20T08:00:00Z"], ahora), false);
});

test("informe: con el formato de las notas de Marcos y sin datos personales", () => {
  const antes = evaluar(mirado({ tlsViejo: true }));
  const md = informeRevision("2026-12-21", [{ nombre: "Bar Olmo", ahora: evaluar(mirado({ tlsViejo: true, paginas: [pagina({ animaciones: 1 })] }), antes), antes, callados: [] }]);
  for (const x of ["# Revisión 2026-12-21", "## Bar Olmo (bar.es)", "### Qué está bien", "### Qué falla y cómo arreglarlo", "**Nuevo.**", "Sigue abierto"]) assert.ok(md.includes(x), x);
});

const escuchar = (s: Server | ReturnType<typeof servidorTls>) => new Promise<number>((ok) => s.listen(0, "127.0.0.1", () => ok((s.address() as any).port)));

test("aceptaTlsViejo: distingue un servidor que acepta TLS 1.0 de otro que no", async () => {
  // sin certificado (cifrado anónimo): vale para probar la versión y no hay que guardar ninguna clave en el repositorio
  const viejo = servidorTls({ minVersion: "TLSv1", maxVersion: "TLSv1.1", ciphers: "AECDH-AES256-SHA@SECLEVEL=0", ecdhCurve: "auto" });
  const nuevo = servidorTls({ minVersion: "TLSv1.2", ciphers: "ALL:@SECLEVEL=0" });
  viejo.on("tlsClientError", () => {});
  nuevo.on("tlsClientError", () => {});
  try {
    assert.equal(await aceptaTlsViejo("127.0.0.1", await escuchar(viejo)), true);
    assert.equal(await aceptaTlsViejo("127.0.0.1", await escuchar(nuevo)), false);
    assert.equal(await aceptaTlsViejo("127.0.0.1", 1), undefined, "si no contesta, no se sabe");
  } finally {
    viejo.close();
    nuevo.close();
  }
});

test("limpiarError: el mismo error se escribe igual todas las semanas", () => {
  const error = (h: string) => `Refused to execute inline script because it violates "script-src 'self'". Either a hash ('sha256-${h}=') or a nonce is required`;
  assert.equal(limpiarError(error("aB1"), ""), limpiarError(error("zZ9/+"), ""));
  assert.match(limpiarError(error("aB1"), `<script>a.src='/cdn-cgi/challenge-platform/x.js'</script>`), /Cloudflare/);
});

test("mirar: encuentra en una web de mentira lo que se ha metido mal a propósito, y solo lee", async () => {
  const doc = (cabeza: string, cuerpo: string) => `<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width"><title>${cabeza}</title><meta name="description" content="d"></head><body>${cuerpo}</body></html>`;
  const PAGINAS: Record<string, string> = {
    "/": doc("Inicio", `<style>@keyframes l{to{opacity:.2}} b{animation:l 1s infinite}</style><b>late</b><img src="/falta.png" alt=""><a href="/legal">Legal</a>`),
    "/legal": doc("Aviso legal", `<p>NIF <b>12345678Z</b></p><h2>Da<br>tos</h2><a href="/"></a><div style="width:700px">ancha</div>`),
    "/sitemap.xml": "",
    "/.git/config": "[core]\nbare = false",
    "/.env": doc("Inicio", "esta web contesta con su portada a lo que no existe"),
  };
  const pedidas: string[] = [];
  const s = createServer((req, res) => {
    pedidas.push(req.method!);
    const p = PAGINAS[req.url!];
    const tipo = req.url === "/.git/config" ? "application/octet-stream" : req.url === "/sitemap.xml" ? "application/xml" : "text/html; charset=utf-8";
    res.writeHead(p === undefined ? 404 : 200, { "Content-Type": tipo }).end(p ?? "no");
  });
  const base = `http://127.0.0.1:${await escuchar(s)}`;
  PAGINAS["/sitemap.xml"] = `<urlset><url><loc>${base}/</loc></url><url><loc>${base}/legal</loc></url></urlset>`;
  try {
    const m = await mirar({ nombre: "Mentira", url: `${base}/` });
    assert.deepEqual(m.publicadas, ["/.git/config"], "la portada servida en /.env no es un archivo publicado");
    const de = (r: string) => m.paginas.find((p) => p.ruta === r)!;
    assert.equal(de("/").animaciones, 1);
    assert.deepEqual(de("/").rotos, ["/falta.png"]);
    assert.equal(de("/legal").conNif, true);
    assert.match(de("/legal").texto, /^NIF +\nDa\ntos\nancha$/, "un renglón por caja, sin partir por las negritas");
    assert.deepEqual(de("/legal").desborda, ["móvil"]);
    assert.ok(!JSON.stringify(m).includes("12345678"), "el NIF no se guarda");
    assert.ok(de("/legal").accesibilidad["link-name"]);
    assert.ok(pedidas.every((x) => x === "GET" || x === "HEAD"));
  } finally {
    s.close();
  }
});
