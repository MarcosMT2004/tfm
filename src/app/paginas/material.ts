// Pantalla «Lo que falta del cliente» (ronda 13, función 3). Se guarda en datos/material.json, que no se sube: lleva
// nombres de clientes. La app no manda nada: copia el mensaje y Marcos lo pega donde hable con cada uno.
import { guardarJson, leerJson } from "../guardar.js";
import { join } from "node:path";
import { cambiarCosa, diasEsperando, faltan, LISTAS, mensaje, nuevoEncargo, porOrden, type Encargo } from "../../material/material.js";
import { DIBUJOS_ESTADO, ICONOS_MENU } from "../iconos.js";
import { bloque, crudo, cuantos, html, inicial, mayuscula, vacio, type Html } from "../vista.js";
import { clienteLlamado } from "./clientes.js";
import { leerTarifas } from "../../presupuesto/nueva.js";
import { pantalla } from "./comun.js";

const ARCHIVO = () => process.env.MATERIAL ?? join("datos", "material.json");
const leer = (): Encargo[] => leerJson(ARCHIVO(), []);
const guardar = (es: Encargo[]) => {
  guardarJson(ARCHIVO(), es);
};
const RUTA = "/herramientas/material";

const espera = (e: Encargo) => {
  const dias = diasEsperando(e);
  if (!faltan(e).length) return "Lo tienes todo";
  if (dias === undefined) return "Todavía no se lo has pedido";
  return dias === 0 ? "Pedido hoy" : `Pedido hace ${cuantos(dias, "día", "días")}`;
};

function tarjeta(e: Encargo): Html {
  const llegado = e.cosas.length - faltan(e).length;
  const texto = mensaje(e);
  return html`<section class="bloque material" id="${e.id}"><header>${inicial(e.nombre)}<div><h2>${e.nombre}</h2><p>${espera(e)}</p></div><b class="material-cuenta">${llegado}<small> de ${e.cosas.length}</small></b></header>
    <i class="material-barra" style="--v:${Math.round((llegado / Math.max(1, e.cosas.length)) * 100)}%"></i>
    <div class="material-cuerpo">
      <form method="post" action="${RUTA}/${e.id}/cosa"><ul class="material-cosas">${e.cosas.map((c, i) => html`<li><button type="submit" name="i" value="${i}" aria-pressed="${c.llego ? "true" : "false"}"><i aria-hidden="true"></i><span>${c.que}</span></button></li>`)}</ul>
        <div class="material-otra"><input type="text" name="otra" maxlength="120" placeholder="Pedir otra cosa" aria-label="Pedir otra cosa a ${e.nombre}"><button class="boton" type="submit" name="i" value="otra">Añadir</button></div></form>
      <form method="post" action="${RUTA}/${e.id}/pedido" data-copia><textarea readonly rows="${Math.min(15, texto.split("\n").length + 4)}" aria-label="Mensaje para ${e.nombre}">${texto}</textarea>
        <button class="boton boton-principal" type="submit">Copiar el mensaje</button></form>
    </div>
    <details><summary>Quitar de la lista</summary><form method="post" action="${RUTA}/${e.id}/quitar"><p>Se borra lo apuntado de ${e.nombre}. Su web no se toca.</p><button class="boton boton-peligro" type="submit">Quitar</button></form></details>
  </section>`;
}

export function paginaMaterial(cliente = ""): string {
  const es = porOrden(leer());
  const pendientes = es.filter((e) => faltan(e).length);
  // la web que se le presupuestó sale ya elegida
  const p = clienteLlamado(cliente)?.presupuesto, tipo = p?.pantalla === "nueva" ? leerTarifas().tipos[Number(p.valores.tipo)]?.nombre : undefined;
  const nuevo = html`<form class="formulario material-nuevo" method="post" action="${RUTA}"><div class="campo"><label for="nombre">Cliente</label><input type="text" id="nombre" name="nombre" required maxlength="60" placeholder="Bar Pepe" value="${cliente}" list="clientes" autocomplete="off"></div><div class="campo"><label for="tipo">Qué web es</label><select id="tipo" name="tipo">${Object.keys(LISTAS).map((t) => html`<option${crudo(t === tipo ? " selected" : "")}>${t}</option>`)}</select></div><button class="boton${crudo(es.length ? "" : " boton-principal")}" type="submit">Añadir</button></form>`;
  return pantalla(
    "Lo que falta del cliente",
    "Marca lo que te va llegando. El mensaje se escribe solo, con lo que todavía falta.",
    html`${
      es.length
        ? bloque(pendientes.length ? "marca" : "bien", pendientes.length ? ICONOS_MENU.herramientas : `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.bien}</svg>`, pendientes.length ? `${mayuscula(cuantos(pendientes.reduce((n, e) => n + faltan(e).length, 0), "cosa por llegar", "cosas por llegar"))}` : "Lo tienes todo", pendientes.length ? `${mayuscula(cuantos(pendientes.length, "cliente", "clientes"))} por contestar. Primero, quien lleva más tiempo.` : "Nadie te debe nada.")
        : ""
    }${nuevo}${es.length ? es.map(tarjeta) : vacio("Nadie te debe nada todavía", "Añade un cliente y sale la lista de lo que hay que pedirle según su web, con el mensaje ya escrito.", undefined, "nada-pendiente")}`,
  );
}

export function anadirMaterial(v: Record<string, string>): string {
  const es = leer(), nombre = (v.nombre ?? "").trim().slice(0, 60);
  if (!nombre) return RUTA;
  const e = nuevoEncargo(nombre, v.tipo, es.map((x) => x.id));
  guardar([...es, e]);
  return `${RUTA}#${e.id}`;
}

export function cambiarMaterial(id: string, que: string, v: Record<string, string>): string {
  const es = leer(), hoy = new Date().toISOString(), otra = v.otra?.trim().slice(0, 120);
  guardar(
    es.flatMap((e) => {
      if (e.id !== id) return [e];
      if (que === "quitar") return [];
      if (que === "pedido") return [faltan(e).length ? { ...e, ...(e.pedido ? { avisado: hoy } : { pedido: hoy }) } : e];
      if (v.i === "otra") return [otra ? { ...e, cosas: [...e.cosas, { que: otra }] } : e];
      return [cambiarCosa(e, Number(v.i), hoy)];
    }),
  );
  return que === "quitar" ? RUTA : `${RUTA}#${id}`;
}
