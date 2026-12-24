// Ronda 30 (24-12): la app leída por alguien que la acaba de comprar y no sabe de webs. Lo que no entendía o le
// frenaba: la propuesta con 18 líneas técnicas, cinco datos para el correo, los ajustes en medio de la instalación.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";
import { razonClara } from "./explicar.js";
import { explicarElegidas } from "./reglas-por-tipo.js";
import { DATOS_CORREO, DATOS_CORREO_OTROS, pasosPuesta } from "./puesta-en-marcha.js";
import { listaPuesta } from "./paginas/guardian.js";
import { markdown } from "./vista.js";
import type { Regla } from "../cliente-torpe/reglas.js";

const regla = (campo: string, clave: Regla["clave"], valor: unknown, porque: string): Regla => ({ campo, defRuta: { entrada: 0, nombres: campo.split(".").slice(1) }, clave, valor, porque, origen: "prueba" }) as Regla;
const reglas = [
  regla("portada.titulo", "required", true, "si se deja vacío, texto-tecnico: «undefined» en index.html"),
  regla("portada.texto", "required", true, "si se deja vacío, la publicación se cae"),
  regla("portada.foto", "maxsize", "20MB", "con una foto de 27 MB, la web no se puede subir al alojamiento"),
];

test("razonClara: el porqué de una regla no enseña el nombre interno del fallo", () => {
  assert.equal(razonClara(reglas[0].porque), "si se deja vacío, en la página aparece «undefined» o «None»");
  assert.equal(razonClara(reglas[1].porque), reglas[1].porque, "lo que ya se entiende no se toca");
});

test("La propuesta de las reglas dice primero qué evitan, juntas, y el campo a campo va plegado", () => {
  const texto = explicarElegidas(reglas, [0, 1, 2]).join("\n");
  const [arriba, dentro] = texto.split("<details>");
  assert.match(arriba, /\*\*Que no se quede vacío\*\* \(2 campos\)/);
  assert.match(arriba, /\*\*Que las fotos no pesen demasiado\*\* \(1 campo\)/);
  assert.doesNotMatch(arriba, /Titulo/);
  assert.match(dentro, /\*\*Titulo\*\*: Obligatorio/);
  assert.doesNotMatch(texto, /texto-tecnico/);
  // y se dibuja plegado en la app
  assert.match(String(markdown(texto)), /<details><summary>Campo a campo<\/summary>[^]*<li><strong>Titulo<\/strong>[^]*<\/ul>\n<\/details>/);
});

const pasos = pasosPuesta({ id: "x", repo: "a/b", revisada: true, reglas: 0, instalado: true, ramaContenido: true, ramaPrincipal: "contenido", cambios: 1 });

test("El correo: tres datos con Gmail; el servidor y la copia, solo si hacen falta", () => {
  assert.deepEqual(DATOS_CORREO.map(([n]) => n), ["CORREO_USUARIO", "CORREO_CLAVE", "CORREO_CLIENTE"]);
  assert.deepEqual(DATOS_CORREO_OTROS.map(([n]) => n), ["CORREO_SERVIDOR", "CORREO_COPIA"]);
  assert.match(pasos.find((p) => p.id === "correo")!.boton!.url, /\/settings\/secrets\/actions\/new$/);
  const h = String(listaPuesta(pasos));
  for (const [n] of [...DATOS_CORREO, ...DATOS_CORREO_OTROS]) assert.match(h, new RegExp(`data-copiar="${n}"`), "el nombre se copia, no se teclea");
});

test("El correo: los flujos aceptan que falten el servidor y la copia", () => {
  for (const archivo of ["guardian.yml", "informe-mes.yml"]) {
    const texto = readFileSync(`plantillas/${archivo}`, "utf-8");
    const paso = Object.values(parse(texto).jobs as Record<string, any>).flatMap((j) => j.steps ?? []).find((s: any) => /send-mail/.test(s.uses ?? ""));
    assert.equal(paso.with.server_address, "${{ secrets.CORREO_SERVIDOR || 'smtp.gmail.com' }}");
    assert.equal(paso.with.reply_to, "${{ secrets.CORREO_COPIA || secrets.CORREO_USUARIO }}");
    assert.match(String(paso.with.bcc), /CORREO_COPIA \|\| secrets\.CORREO_USUARIO/);
    assert.doesNotMatch(texto, /CORREO_SERVIDOR != ''/, "lo que dice si hay correo es la cuenta que envía");
  }
});

test("El correo: con un Guardián anterior, que necesita más datos, se dice que hay que actualizarlo antes", () => {
  const texto = (alDia?: boolean) => pasosPuesta({ id: "x", repo: "a/b", revisada: true, reglas: 0, instalado: true, ramaContenido: true, ramaPrincipal: "contenido", cambios: 1, alDia }).find((p) => p.id === "correo")!.texto;
  assert.match(texto(false), /^Antes, actualiza el Guardián/);
  for (const alDia of [true, undefined]) assert.match(texto(alDia), /^Son tres datos/);
});
