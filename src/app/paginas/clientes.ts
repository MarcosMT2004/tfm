// Pantalla «Clientes y cobros» (ronda 14, función 2). Se guarda en datos/clientes.json, que no se sube. Sin teléfonos ni
// correos: solo el nombre, en qué punto está, las fechas y el dinero. Lo que toca hoy sale también en Pendiente.
import { guardarJson, leerJson } from "../guardar.js";
import { join } from "node:path";
import { cuentasDe, cuotasCobradas, cuotasPendientes, EN_MARCHA, eur, FASES, loQueToca, MAQUETA, NOMBRE_MES, nuevoCliente, pasarA, PERDIDO, POR_HABLAR, PRESUPUESTO, proximaRenovacion, PUBLICADA, yaSeCobra, type Cliente } from "../../clientes/clientes.js";
import { leerNumero } from "../../presupuesto/presupuesto.js";
import { leerTarifas } from "../../presupuesto/nueva.js";
import { DIBUJOS_ESTADO, ICONOS_MENU } from "../iconos.js";
import { bloque, crudo, cuantos, html, inicial, mayuscula, vacio, type Html } from "../vista.js";
import { pantalla } from "./comun.js";

const RUTA = "/herramientas/clientes";
const ARCHIVO = () => process.env.CLIENTES ?? join("datos", "clientes.json");
export const leerClientes = (): Cliente[] => leerJson(ARCHIVO(), []);
const guardar = (cs: Cliente[]) => {
  guardarJson(ARCHIVO(), cs);
};
const igual = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
export const clienteLlamado = (nombre = ""): Cliente | undefined => (nombre.trim() ? leerClientes().find((c) => igual(c.nombre) === igual(nombre)) : undefined);
/** El día de hoy donde está Marcos, no en Greenwich: a las doce y media de la noche no es lo mismo. */
export const hoyAqui = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
const dia = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "long", ...(d.slice(0, 4) === hoyAqui().slice(0, 4) ? {} : { year: "numeric" }), timeZone: "UTC" });
const esDia = (d: string | undefined) => (/^\d{4}-\d{2}-\d{2}$/.test(d ?? "") && !Number.isNaN(Date.parse(d!)) ? d : undefined);
const centimos = (t: string | undefined) => Math.round((leerNumero(t) ?? 0) * 100);

/** En los presupuestos: al descargarlo, el cliente queda apuntado con su precio. Se puede quitar la marca. */
export const casillaApuntar = html`<label class="casilla apuntar"><input type="checkbox" name="apuntar" value="si" checked><span>Apuntarlo en Clientes y cobros<small>Con el precio, para seguirlo y cobrarlo. Solo en este ordenador.</small></span></label>`;

/** Guarda el presupuesto en su cliente (o lo crea) y lo pasa a «Presupuesto enviado» si aún no había llegado ahí. */
export function apuntarPresupuesto(nombre: string | undefined, p: Omit<NonNullable<Cliente["presupuesto"]>, "fecha">) {
  const quien = (nombre ?? "").trim().slice(0, 60), hoy = hoyAqui();
  if (!quien) return;
  const cs = leerClientes(), ya = clienteLlamado(quien);
  const { marca: _m, color: _c, cliente: _n, hoja: _h, apuntar: _a, web: _w, ...valores } = p.valores;
  const c = { ...(ya ?? nuevoCliente(quien, cs.map((x) => x.id), hoy)), presupuesto: { ...p, valores, fecha: hoy } };
  const alDia = c.fase < PRESUPUESTO || c.fase === PERDIDO ? pasarA(c, PRESUPUESTO, hoy) : c;
  guardar(ya ? cs.map((x) => (x.id === ya.id ? alDia : x)) : [...cs, alDia]);
}

/** Lo que toca hoy con los clientes, para Pendiente: cada cosa se marca desde su propia fila. */
export const pendientesDeClientes = () =>
  loQueToca(leerClientes(), hoyAqui()).map((t) => ({ urgencia: 3 as const, tono: "acento" as const, de: t.fecha < hoyAqui() ? `${t.nombre} · desde el ${dia(t.fecha)}` : t.nombre, que: t.que, hacer: t.hacer, enlace: `${RUTA}#${t.id}`, ...(t.accion ? { accion: { texto: t.accion.texto, ruta: `${RUTA}/${t.id}/${t.accion.ruta}?desde=pendiente` } } : {}) }));

/** La herramienta que ayuda en cada punto, con el nombre ya puesto. */
const AYUDA: Record<number, [ruta: string, texto: string][]> = {
  [POR_HABLAR]: [["maqueta", "Hacerle la maqueta"]],
  [MAQUETA]: [["nueva", "Hacerle el presupuesto"]],
  [PRESUPUESTO]: [["nueva?hoja=encargo", "Sacar la hoja de encargo"]],
  [EN_MARCHA]: [["material", "Pedirle el material"], ["maqueta", "Hacer su web"]],
  [PUBLICADA]: [["resenas", "Cartel para pedir reseñas"]],
};

/** Un cliente. Abierto si le toca algo hoy; si no, una línea con lo justo, para que la lista se lea de un vistazo. */
function tarjeta(c: Cliente, hoy: string, abierta: boolean): Html {
  const a = (que: string) => `${RUTA}/${c.id}/${que}`;
  const { deben } = cuentasDe([c], hoy), meses = cuotasPendientes(c, hoy), renueva = proximaRenovacion(c, hoy);
  const tarde = !!c.siguiente && c.siguiente.fecha <= hoy;
  const ultima = c.cuota?.pagadas.at(-1);
  const p = c.presupuesto;
  const conNombre = (r: string) => `/herramientas/${r}${r.includes("?") ? "&" : "?"}${new URLSearchParams({ cliente: c.nombre }).toString()}`;
  // la hoja de encargo es para webs nuevas; un arreglo va solo con su presupuesto
  const ayudas = (AYUDA[c.fase] ?? []).filter(([r]) => !(/encargo|maqueta/.test(r) && p && p.pantalla !== "nueva"));
  return html`<details class="bloque cliente${c.fase === PERDIDO ? " cliente-fuera" : ""}" id="${c.id}"${crudo(abierta ? " open" : "")}>
    <summary>${inicial(c.nombre)}<h2>${c.nombre}</h2><span class="cliente-resumen">${FASES[c.fase]}${c.fase !== PERDIDO && c.siguiente ? ` · ${c.siguiente.que}, el ${dia(c.siguiente.fecha)}` : ""}</span>${deben ? html`<b class="cliente-debe">${eur(deben)}<small> por cobrar</small></b>` : ""}</summary>
    <form method="post" action="${a("fase")}"><ol class="camino" aria-label="En qué punto está ${c.nombre}">${FASES.slice(0, PERDIDO).map((f, i) => html`<li${crudo(i < c.fase && c.fase !== PERDIDO ? ' class="pasado"' : "")}><button type="submit" name="fase" value="${i}"${crudo(i === c.fase ? ' aria-current="step"' : "")}><i aria-hidden="true"></i>${f}</button></li>`)}</ol></form>
    ${
      c.fase === PERDIDO
        ? html`<p class="nota">No ha salido. Si vuelve, pulsa en qué punto está.</p>`
        : html`<div class="cliente-cuerpo">
      <div><h3>Qué toca</h3>
        ${c.siguiente ? html`<div class="cliente-toca${tarde ? " ya" : ""}"><p><strong>${c.siguiente.que}</strong><span>${tarde ? (c.siguiente.fecha === hoy ? "Hoy" : `Era para el ${dia(c.siguiente.fecha)}`) : mayuscula(`el ${dia(c.siguiente.fecha)}`)}</span></p><form method="post" action="${a("hecho")}"><button class="boton${tarde ? " boton-principal" : ""}" type="submit">Hecho</button></form></div>` : html`<p class="nota">Nada apuntado.</p>`}
        <details><summary>${c.siguiente ? "Cambiarlo" : "Apuntar algo"}</summary><form class="cliente-linea" method="post" action="${a("siguiente")}"><input type="text" name="que" required maxlength="120" value="${c.siguiente?.que ?? ""}" placeholder="Llamarle" aria-label="Qué toca con ${c.nombre}"><input type="date" name="fecha" required value="${c.siguiente?.fecha ?? hoy}" aria-label="Qué día"><button class="boton" type="submit">Guardar</button></form></details>
        <p class="cliente-ayuda">${ayudas.map(([r, t]) => html`<a class="boton" href="${conNombre(r)}">${t}</a>`)}</p>
      </div>
      <div><h3>Dinero</h3>
        ${p ? html`<p class="cliente-presupuesto">Presupuesto de <strong>${eur(p.centimos)}</strong>${p.cuota ? ` y ${eur(p.cuota)} al mes` : ""}, del ${dia(p.fecha)}. <a href="${conNombre(p.pantalla)}">Verlo</a></p>` : ""}
        ${
          c.pagos.length
            ? html`<ul class="pagos-cliente">${c.pagos.map((p, i) => html`<li${crudo(p.pagado ? ' class="pagado"' : "")}><span>${p.que}<small>${p.pagado ? `Pagado el ${dia(p.pagado)}` : p.vence ? "Ya se puede cobrar" : "Todavía no toca"}</small></span><b>${eur(p.centimos)}</b>${!p.pagado && !p.vence ? html`<form method="post" action="${a(`cobrar/${i}`)}"><button class="boton" type="submit">Ya está lista: cobrarlo</button></form>` : ""}<form method="post" action="${a(`pago/${i}`)}"><button class="boton" type="submit" aria-label="${p.pagado ? "Deshacer el pago" : "Marcar como pagado"}: ${p.que}, ${c.nombre}">${p.pagado ? "Deshacer" : "Pagado"}</button></form></li>`)}</ul>`
            : c.fase >= PRESUPUESTO
              ? html`<form class="cliente-linea" method="post" action="${a("trato")}"><label>Precio (€)<input type="text" inputmode="decimal" name="precio" required maxlength="9" value="${p ? eur(p.centimos).replace(" €", "") : ""}"></label><label>Al empezar (%)<input type="text" inputmode="decimal" name="aCuenta" value="${p?.aCuenta ?? leerTarifas().aCuenta}" maxlength="3"></label><button class="boton boton-principal" type="submit">Ha dicho que sí</button></form>`
              : html`<p class="nota">Cuando tenga el presupuesto, aquí apuntas el precio.</p>`
        }
        ${c.cuota ? html`<div class="cuota-cliente"><p><strong>${eur(c.cuota.centimos)} al mes</strong><small>${meses.length ? `${meses.length === 1 ? `Falta ${NOMBRE_MES(meses[0])}` : `Faltan ${meses.length} meses, desde ${NOMBRE_MES(meses[0])}`}` : "Al día"}</small></p>${meses.length ? html`<form method="post" action="${a("cuotas")}"><button class="boton" type="submit">Pagado</button></form>` : ultima ? html`<form method="post" action="${a("cuotas-no")}"><button class="boton boton-texto" type="submit">Deshacer ${NOMBRE_MES(ultima).split(" ")[0]}</button></form>` : ""}</div>` : ""}
        ${renueva ? html`<p class="cliente-dominio">El dominio se renueva el ${dia(renueva)}. Se avisa 30 días antes.</p>` : ""}
        <details><summary>Cuota y dominio</summary><form class="cliente-linea" method="post" action="${a("fijo")}"><label>Cuota (€ al mes)<input type="text" inputmode="decimal" name="cuota" maxlength="8" value="${c.cuota ? String(c.cuota.centimos / 100).replace(".", ",") : ""}" placeholder="sin cuota"></label><label>Desde<input type="month" name="desde" value="${c.cuota?.desde ?? hoy.slice(0, 7)}"></label><label>Dominio: se renueva el<input type="date" name="renueva" value="${c.renueva ?? ""}"></label><button class="boton" type="submit">Guardar</button></form></details>
      </div>
    </div>`
    }
    <details class="cliente-quitar"><summary>${c.fase === PERDIDO ? "Quitarlo de la lista" : "No ha salido, o quitarlo"}</summary><div>${c.fase === PERDIDO ? "" : html`<form method="post" action="${a("fase")}"><button class="boton" type="submit" name="fase" value="${PERDIDO}">No ha salido</button></form>`}<form method="post" action="${a("quitar")}"><button class="boton boton-peligro" type="submit">Quitarlo y borrar lo apuntado</button></form></div></details>
  </details>`;
}

export function paginaClientes(): string {
  const hoy = hoyAqui(), todos = leerClientes(), toca = loQueToca(todos, hoy), cuentas = cuentasDe(todos, hoy);
  // primero con quien toca algo ya; después, por cercanía; los que no han salido, al final
  const orden = (c: Cliente) => (c.fase === PERDIDO ? "z" : (toca.find((t) => t.id === c.id)?.fecha ?? c.siguiente?.fecha ?? "y"));
  const cs = [...todos].sort((a, b) => orden(a).localeCompare(orden(b)));
  const nuevo = html`<form class="formulario cliente-nuevo" method="post" action="${RUTA}"><div class="campo"><label for="nombre">Nuevo cliente</label><input type="text" id="nombre" name="nombre" required maxlength="60" placeholder="Bar Pepe" autocomplete="off"></div><button class="boton${crudo(todos.length ? "" : " boton-principal")}" type="submit">Añadir</button></form>`;
  return pantalla(
    "Clientes y cobros",
    "En qué punto está cada uno, qué toca hacer y qué te deben. Lo de hoy sale también en Pendiente.",
    html`${
      todos.length
        ? bloque(toca.length ? "marca" : "bien", toca.length ? ICONOS_MENU.pendiente : `<svg viewBox="0 0 16 16" fill="currentColor">${DIBUJOS_ESTADO.bien}</svg>`, toca.length ? `${mayuscula(cuantos(toca.length, "cosa", "cosas"))} para hoy` : "Hoy no toca nada", toca.length ? `${toca[0].nombre}: ${toca[0].que.charAt(0).toLowerCase()}${toca[0].que.slice(1)}.` : "Cuando toque algo, sale aquí y en Pendiente.", [[eur(cuentas.deben), "te deben"], [eur(cuentas.alMes), "cada mes"], [eur(cuentas.cobrado), `cobrado en ${hoy.slice(0, 4)}`]])
        : ""
    }${nuevo}${cs.length ? cs.map((c) => tarjeta(c, hoy, cs.length < 3 || toca.some((t) => t.id === c.id))) : vacio("Todavía no hay nadie", "Apunta el primer negocio con el que quieras hablar. La app te va recordando el siguiente paso, hasta que cobres.", undefined, "nada-pendiente")}
    <p class="nota nota-clientes">Solo están en este ordenador: puedes <a href="/token#otro-ordenador">llevarlas a otro</a>. Son cuentas para ti, no facturas: si te retienen IRPF, a tu banco llega menos de lo que pone aquí. Para facturar hace falta un programa adaptado a Veri*Factu.</p>`,
  );
}

export function anadirCliente(v: Record<string, string>): string {
  const cs = leerClientes(), nombre = (v.nombre ?? "").trim().slice(0, 60);
  if (!nombre) return RUTA;
  const c = nuevoCliente(nombre, cs.map((x) => x.id), hoyAqui());
  guardar([...cs, c]);
  return `${RUTA}#${c.id}`;
}

export function cambiarCliente(id: string, que: string, v: Record<string, string>, desde = ""): string {
  const hoy = hoyAqui();
  const cambiar = (c: Cliente): Cliente[] => {
    const [accion, n] = que.split("/");
    switch (accion) {
      case "quitar": return [];
      case "hecho": return [{ ...c, siguiente: undefined }];
      case "siguiente": {
        const fecha = esDia(v.fecha), texto = v.que?.trim().slice(0, 120);
        return [texto && fecha ? { ...c, siguiente: { que: texto, fecha } } : c];
      }
      case "fase": {
        const f = Number(v.fase);
        return [FASES[f] && f !== c.fase ? pasarA(c, f, hoy) : c];
      }
      case "trato": {
        const con = pasarA(c, EN_MARCHA, hoy, { centimos: centimos(v.precio), aCuenta: Math.min(100, leerNumero(v.aCuenta) ?? 0) });
        return [!con.pagos.length ? c : c.fase === PUBLICADA ? pasarA(con, PUBLICADA, hoy) : con];
      }
      case "pago": return [{ ...c, pagos: c.pagos.map((p, i) => (i !== Number(n) ? p : { ...p, pagado: p.pagado ? undefined : hoy })) }];
      case "cobrar": return [yaSeCobra(c, Number(n), hoy)];
      case "cuotas": {
        if (!c.cuota) return [c];
        const cuota = { ...c.cuota, pagadas: [...c.cuota.pagadas, ...cuotasPendientes(c, hoy)].sort() };
        return [{ ...c, cuota, cobradas: cuotasCobradas({ ...c, cuota }) }];
      }
      case "cuotas-no": {
        if (!c.cuota) return [c];
        const { [c.cuota.pagadas.at(-1) ?? ""]: _quitada, ...cobradas } = cuotasCobradas(c);
        return [{ ...c, cuota: { ...c.cuota, pagadas: c.cuota.pagadas.slice(0, -1) }, cobradas }];
      }
      case "fijo": {
        const cuota = centimos(v.cuota), mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(v.desde ?? "") ? v.desde : hoy.slice(0, 7);
        const cobradas = cuotasCobradas(c); // con el precio de antes, por si ahora cambia
        return [{ ...c, cobradas, cuota: cuota ? { centimos: cuota, desde: mes, pagadas: Object.keys(cobradas).sort() } : undefined, renueva: esDia(v.renueva) }];
      }
    }
    return [c];
  };
  guardar(leerClientes().flatMap((c) => (c.id === id ? cambiar(c) : [c])));
  return desde === "pendiente" ? "/pendiente" : que === "quitar" ? RUTA : `${RUTA}#${id}`;
}
