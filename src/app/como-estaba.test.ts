// 24-12: el cliente guarda algo que se frena y luego lo deja como estaba (a mano o con «Deshacer»). El Guardián no
// encuentra nada que publicar («sin-cambios»), pero la app seguía días en rojo con «Último cambio frenado».
import assert from "node:assert/strict";
import { test } from "node:test";
import { estadoDelUltimoCambio } from "../vigilar/movil.js";
import { pendientes } from "./bandeja.js";
import { fraseDeLaWeb, frenadosAhora, loUltimo, novedades } from "./estado.js";

const paso = (id: number, estado: string) => ({ id, url: "", fecha: `2026-12-24T0${id}:00:00Z`, rama: "contenido", titulo: "Update x (via Pages CMS)", autor: "", estado }) as any;
const web = (pasos: any[]) => ({ web: { id: "w", nombre: "W", tipo: "cliente", repo: "a/b" }, repo: { guardianInstalado: true, ramaContenido: true, ramaPrincipal: "contenido" }, pasos, reglas: 0, instalar: false, alDia: true }) as any;

test("un cambio frenado que el cliente deja como estaba ya no es una cosa por arreglar", () => {
  const e = web([paso(3, "sin-cambios"), paso(2, "frenado"), paso(1, "publicado")]);
  assert.equal(loUltimo(e.pasos), undefined);
  assert.deepEqual(pendientes([e]), []);
  assert.deepEqual(frenadosAhora([e]), []);
  assert.equal(novedades([e]).frenados, 0);
  const f = fraseDeLaWeb(e, true);
  assert.equal(f.frase, "Guardián activo");
  assert.match(f.detalle, /como estaba/);
  assert.equal(estadoDelUltimoCambio(e.pasos).tono, "bien");
});

test("si vuelve a frenarse, o todavía no lo ha arreglado, sigue saliendo", () => {
  for (const pasos of [[paso(2, "frenado")], [paso(3, "agrupado"), paso(2, "frenado")], [paso(3, "en-curso"), paso(2, "frenado")], [paso(4, "frenado"), paso(3, "sin-cambios"), paso(2, "frenado")]]) {
    assert.equal(loUltimo(pasos)?.estado, "frenado");
    assert.equal(frenadosAhora([web(pasos)]).length, 1);
    assert.equal(estadoDelUltimoCambio(pasos).tono, "mal");
  }
});
