// Pruebas de la mejora 5 de la ronda 6 (2026-12-16): cambios delicados con el visto bueno de Marcos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cambiosDelicados } from "./delicados.js";

const cambio = (etiqueta: string, ruta: (string | number)[], antes: unknown, despues: unknown) => ({ archivo: "datos/carta.json", formato: "json" as const, ruta, etiqueta, antes, despues });
const dif = (cambios: ReturnType<typeof cambio>[], entradasBorradas: string[] = [], renombradas: { de: string; a: string }[] = []) => ({ cambios, entradasBorradas, renombradas });

test("cambiosDelicados: un precio o un teléfono que cambia (por la etiqueta del panel o el nombre del campo)", () => {
  const d = dif([cambio("Carta › Platos (nº 2) › Precio", ["platos", 1, "precio"], "12 €", "15 €"), cambio("Contacto › Teléfono", ["telefono"], "600 000 000", "611 111 111"), cambio("Carta › Platos (nº 2) › Nombre", ["platos", 1, "nombre"], "Paella", "Paella valenciana")]);
  assert.deepEqual(cambiosDelicados(d, ["precio", "TELEFONO"]), ["Carta › Platos (nº 2) › Precio: de «12 €» a «15 €»", "Contacto › Teléfono: de «600 000 000» a «611 111 111»"]);
});

test("cambiosDelicados: borrar una página entera (salvo si solo se ha cambiado de nombre)", () => {
  assert.deepEqual(cambiosDelicados(dif([], ["contenido/servicios/bodas.md"]), ["borrar-paginas"]), ["Se borra la página «contenido/servicios/bodas.md»"]);
  assert.deepEqual(cambiosDelicados(dif([], ["a.md"], [{ de: "a.md", b: "b.md" } as any]), ["borrar-paginas"]), [], "renombrada, no borrada");
});

test("cambiosDelicados: sin lista, nada es delicado (todo se publica como siempre)", () => {
  assert.deepEqual(cambiosDelicados(dif([cambio("Carta › Precio", ["precio"], "1", "2")], ["x.md"]), undefined), []);
  assert.deepEqual(cambiosDelicados(dif([cambio("Carta › Precio", ["precio"], "1", "2")]), []), []);
});
