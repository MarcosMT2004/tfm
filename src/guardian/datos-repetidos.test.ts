// Pruebas de «el mismo dato en toda la web» (ronda 8, función 2). Teléfonos y correos inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDeDatosRepetidos, cambiarDatoEn, datosCambiados } from "./datos-repetidos.js";

const cambio = (antes: any, despues: any, archivo = "contacto.json", etiqueta = "Contacto › Teléfono") => ({ etiqueta, archivo, ruta: ["telefono"], antes, despues });

test("datosCambiados: empareja el dato viejo con el nuevo, esté como esté escrito", () => {
  assert.deepEqual(datosCambiados(cambio("Llámanos al 600 11 22 33 o al +34 600112233", "Llámanos al 611-222-333")), [{ tipo: "teléfono", viejo: "600112233", nuevo: "611222333" }]);
  assert.deepEqual(datosCambiados(cambio("hola@tienda.es", "Info@Tienda.es")), [{ tipo: "correo", viejo: "hola@tienda.es", nuevo: "info@tienda.es" }]);
  assert.deepEqual(datosCambiados(cambio("https://www.instagram.com/tienda/", "https://instagram.com/tienda.nueva")), [{ tipo: "perfil de Instagram", viejo: "instagram.com/tienda", nuevo: "instagram.com/tienda.nueva" }]);
});

test("datosCambiados: nada si no cambia ningún dato, si solo se añade o si no se sabe cuál sustituye a cuál", () => {
  assert.deepEqual(datosCambiados(cambio("Tel. 600112233", "Teléfono: 600 112 233")), []);
  assert.deepEqual(datosCambiados(cambio("Sin teléfono", "600112233")), []);
  assert.deepEqual(datosCambiados(cambio("600112233 y 600112244", "611222333 y 611222444")), []);
});

test("aviso: dice en qué otros campos del panel sigue el teléfono viejo y propone el arreglo", () => {
  const { avisos, arreglos } = avisosDeDatosRepetidos({
    cambios: [cambio("600 11 22 33", "611 22 23 33")],
    campos: [
      { archivo: "contacto.json", etiqueta: "Contacto › Teléfono", ruta: ["telefono"], valor: "611 22 23 33" },
      { archivo: "pie.json", etiqueta: "Pie › Texto", ruta: ["texto"], valor: "Llama al 600112233" },
    ],
    paginas: new Map([["index.html", "<footer>Llama al 600112233</footer>"]]),
  });
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].grave, false);
  assert.match(avisos[0].que, /teléfono viejo \(600 11 22 33\) sigue en «Pie › Texto»/);
  assert.deepEqual(arreglos, [{ archivo: "pie.json", etiqueta: "Pie › Texto", ruta: ["texto"], antes: "Llama al 600112233", propuesto: "Llama al 611 22 23 33", dato: "el teléfono nuevo (611 22 23 33)" }]);
});

test("aviso: si está escrito en el código (el botón de llamar o los datos para Google), se lo dice a Marcos", () => {
  const { avisos } = avisosDeDatosRepetidos({
    cambios: [cambio("600112233", "611222333")],
    campos: [{ archivo: "contacto.json", etiqueta: "Contacto › Teléfono", ruta: ["telefono"], valor: "611222333" }],
    paginas: new Map([["index.html", `<a href="tel:+34600112233">Llamar</a><script type="application/ld+json">{"telephone":"+34 600 11 22 33"}</script>`], ["otra.html", "<p>611222333</p>"]]),
  });
  assert.equal(avisos.length, 1);
  assert.match(avisos[0].que, /botón de llamar.*datos que lee Google.*index\.html|index\.html.*botón de llamar.*datos que lee Google/);
  assert.match(avisos[0].hacer, /quien te lleva la web/);
});

test("aviso: ninguno si el dato viejo ya no está en ningún sitio, ni por números parecidos", () => {
  const { avisos } = avisosDeDatosRepetidos({
    cambios: [cambio("600112233", "611222333")],
    campos: [],
    paginas: new Map([["index.html", `<p>Ref. 1600112233</p><img src="/img/6001122334.jpg"><p>611222333</p>`]]),
  });
  assert.deepEqual(avisos, []);
});

test("cambiarDatoEn: cambia solo ese dato, y los enlaces para llamar siguen sin espacios", () => {
  assert.equal(cambiarDatoEn("Tel. 600 112 233 y 600112244", { tipo: "teléfono", viejo: "600112233", nuevo: "611222333" }, "611 222 333"), "Tel. 611 222 333 y 600112244");
  assert.equal(cambiarDatoEn("tel:+34600112233", { tipo: "teléfono", viejo: "600112233", nuevo: "611222333" }, "611 222 333"), "tel:+34611222333");
  assert.equal(cambiarDatoEn("https://wa.me/34600112233", { tipo: "teléfono", viejo: "600112233", nuevo: "611222333" }, "611 222 333"), "https://wa.me/34611222333");
  assert.equal(cambiarDatoEn("Escribe a HOLA@tienda.es", { tipo: "correo", viejo: "hola@tienda.es", nuevo: "info@tienda.es" }, "info@tienda.es"), "Escribe a info@tienda.es");
});

test("horario: si la web cambia de horas y los datos para Google siguen con las de antes, avisa", () => {
  const google = `<script type="application/ld+json">{"@type":"Store","openingHoursSpecification":{"opens":"09:00","closes":"14:00"}}</script>`;
  const e = { cambios: [{ etiqueta: "Contacto › Horario", archivo: "c.json", ruta: ["h"], antes: "De 9:00 a 14:00", despues: "De 10:00 a 15:00" }], campos: [], paginas: new Map([["index.html", google]]) };
  assert.match(avisosDeDatosRepetidos(e).avisos[0].que, /Google .*9:00/);
  assert.deepEqual(avisosDeDatosRepetidos({ ...e, paginas: new Map([["index.html", google.replace("09:00", "10:00").replace("14:00", "15:00")]]) }).avisos, []);
});
