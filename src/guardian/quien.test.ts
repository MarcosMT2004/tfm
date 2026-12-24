import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { conNombre } from "./quien.js";

test("conNombre: el nombre de quien lleva la web, si se sabe", () => {
  assert.equal(conNombre("avisa a quien te lleva la web", "Estudio Sol"), "avisa a Estudio Sol");
  assert.equal(conNombre("Quien te lleva la web puede ponerle un título", " Ana "), "Ana puede ponerle un título");
  assert.equal(conNombre("avisa a quien te lleva la web"), "avisa a quien te lleva la web");
  assert.equal(conNombre("avisa a quien te lleva la web", " "), "avisa a quien te lleva la web");
  assert.equal(conNombre("quien te lleva la web", "Sol $& Mar"), "Sol $& Mar");
});

test("ningún texto que lea el cliente lleva escrito «Marcos» (fuera de los comentarios)", () => {
  for (const f of readdirSync("src/guardian").filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))) {
    const con = readFileSync(`src/guardian/${f}`, "utf-8").split("\n").filter((l) => /["'`][^"'`]*\bMarcos\b/.test(l.replace(/(^|\s)(\/\/|\/?\*).*$/, "")));
    assert.deepEqual(con, [], f);
  }
});
