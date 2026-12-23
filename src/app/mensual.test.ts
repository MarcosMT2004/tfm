// Pruebas de la idea 5 (npm test): informe mensual para el cliente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cifrasDelMes, informeMensual } from "./mensual.js";
import type { Paso } from "./github.js";

const paso = (fecha: string, estado: Paso["estado"], extra: Partial<Paso> = {}): Paso => ({ id: 1, url: "u", fecha, rama: "contenido", titulo: "Update datos/inicio.json (via Pages CMS)", autor: "cliente", estado, ...extra });

test("informeMensual: cuenta los cambios del mes, los frenados y por qué, en palabras normales", () => {
  const pasos = [
    paso("2026-12-03T10:00:00Z", "publicado"),
    paso("2026-12-05T10:00:00Z", "publicado-con-avisos", { resultado: { avisos: [{ grave: false, donde: "Foto subida «casa.jpg»", que: "lleva dentro la ubicación GPS", hacer: "" }] } as any }),
    paso("2026-12-09T10:00:00Z", "frenado", { resultado: { avisos: [{ grave: true, donde: "Pintura › Título", que: "se sale de la pantalla en el móvil", hacer: "" }] } as any }),
    paso("2026-11-28T10:00:00Z", "publicado"), // otro mes
    paso("2026-12-10T10:00:00Z", "sincronizado", { rama: "main" }), // cambio de Marcos, no del cliente
  ];
  const t = informeMensual("Víctor Corts", "2026-12", pasos);
  assert.match(t, /# Tu web en diciembre de 2026/);
  assert.match(t, /\*\*3\*\* cambios/);
  assert.match(t, /2 se publicaron/);
  assert.match(t, /1 se frenó/);
  assert.match(t, /Pintura › Título: se sale de la pantalla en el móvil/);
  assert.match(t, /ubicación GPS/);
  assert.doesNotMatch(t, /noviembre/);
});

test("informeMensual: un mes sin cambios también se dice", () => {
  assert.match(informeMensual("Ajat", "2026-10", []), /No has hecho cambios este mes/);
});

test("informeMensual: lo que se cambió, lo que se frenó y lo que se arregló después (mejora 5)", () => {
  const res = (veredicto: string, cambios: { campo: string; antes: string; despues: string }[], avisos: any[] = []) => ({ veredicto, cambios, avisos }) as any;
  const pasos = [
    paso("2026-12-02T09:00:00Z", "publicado", { resultado: res("publicado", [{ campo: "Portada › Horario", antes: "9 a 14", despues: "9 a 15" }]) }),
    paso("2026-12-09T10:00:00Z", "frenado", { resultado: res("frenado", [{ campo: "Pintura › Series (nº 2) › Año", antes: "2025", despues: "2025.5" }], [{ grave: true, donde: "Pintura › Series (nº 2) › Año", que: "tiene que ser un número entero", hacer: "" }]) }),
    paso("2026-12-09T10:20:00Z", "publicado", { resultado: res("publicado", [{ campo: "Pintura › Series (nº 2) › Año", antes: "2025.5", despues: "2025" }]) }),
    paso("2026-12-15T10:00:00Z", "frenado", { resultado: res("frenado", [{ campo: "Contacto › Teléfono", antes: "x", despues: "" }], [{ grave: true, donde: "Contacto › Teléfono", que: "es obligatorio y está vacío", hacer: "" }]) }),
  ];
  const t = informeMensual("Víctor Corts", "2026-12", pasos);
  assert.match(t, /## Lo que se publicó/);
  assert.match(t, /Portada › Horario/);
  assert.match(t, /Pintura › Series \(nº 2\) › Año.*se corrigió el 09\/12/);
  // el del teléfono sigue frenado: no está arreglado
  assert.match(t, /Contacto › Teléfono: es obligatorio y está vacío.*sin arreglar/);
  // lo arreglado se dice en su línea, no se repite en otro apartado
  assert.equal(t.match(/Series \(nº 2\) › Año: tiene que ser/g)?.length, 1);
  assert.deepEqual(cifrasDelMes("2026-12", pasos).map((c) => c.n), [2, 2, 1]);
  // la frase para vender el mantenimiento
  assert.match(t, /2 veces que la web se habría roto/);
});

test("informeMensual: con un solo cambio se escribe en singular", () => {
  const t = informeMensual("Ajat", "2026-12", [paso("2026-12-03T10:00:00Z", "publicado")]);
  assert.match(t, /\*\*1\*\* cambio desde el panel: 1 se publicó y 0 se frenaron/);
  assert.deepEqual(cifrasDelMes("2026-12", [paso("2026-12-03T10:00:00Z", "publicado")]), [{ n: 1, que: "cambio publicado" }, { n: 0, que: "frenados antes de romper la web" }]);
  assert.deepEqual(cifrasDelMes("2026-10", []), []);
});
