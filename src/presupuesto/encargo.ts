// «Hoja de encargo» (ronda 14, función 3). Lo que se acuerda antes de empezar, en palabras normales y para firmar los
// dos: qué se hace, cuánto cuesta, en cuánto tiempo, qué pone el cliente y de quién es la web. Sale de los mismos
// datos que el presupuesto. No sustituye a un abogado, y la pantalla lo dice.
import { esc } from "../app/vista.js";
import { incluido, plazos, totalDe, type WebNueva } from "./nueva.js";
import { cabecera, colorBueno, dia, euros } from "./presupuesto.js";

// el presupuesto habla de tú; esto lo firman los dos y se escribe «el cliente»
const deEl = (t: string) => t.replace("tus colores, tus fotos y tus textos", "sus colores, sus fotos y sus textos").replace("cambies tú", "el cliente cambie");
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export function htmlDelEncargo(d: WebNueva): string {
  const c = totalDe(d), [primero, segundo] = plazos(c.total, d.aCuenta), color = colorBueno(d.color);
  const cliente = d.cliente ? esc(d.cliente) : "el cliente", yo = d.marca ? esc(d.marca) : "quien hace la web";
  const pagos = !primero ? "Se paga al entregarla." : !segundo ? "Se paga al empezar." : `Se paga en dos veces: ${euros(primero)} al empezar y ${euros(segundo)} al entregarla, antes de publicarla.`;
  const puntos: [string, string][] = [
    ["Qué se hace", `Una web nueva (${esc(d.tipo.nombre.toLowerCase())}) con esto: ${incluido(d).map((x) => esc(deEl(x.charAt(0).toLowerCase() + x.slice(1)))).join("; ")}.${d.extras.length ? ` Además: ${d.extras.map((x) => esc(x.nombre.charAt(0).toLowerCase() + x.nombre.slice(1))).join("; ")}.` : ""} Lo que no está aquí se presupuesta aparte.`],
    ["Cuánto cuesta", `${euros(c.total)}${d.iva ? `, con el IVA (${d.iva} %) incluido` : ". No incluye IVA"}. ${pagos} Si la factura lleva retención de IRPF, el cliente ingresa esa parte en Hacienda en vez de pagársela a ${yo}.`],
    ["Cuándo está", `${d.semanas ? `En ${plural(d.semanas, "semana", "semanas")}` : "En el plazo que acordemos por escrito"}, contando desde que llegan el primer pago y todo el material. Si falta algo por mandar, el plazo espera.`],
    ["Qué pone el cliente", "Los textos, las fotos, los precios y los datos del negocio, y responde de que se pueden usar: que las fotos son suyas y que quien sale en ellas ha dado permiso."],
    ["Cambios", `${d.rondas ? `Hay ${plural(d.rondas, "ronda", "rondas")} de cambios sobre el diseño antes de publicarla` : "Los cambios sobre el diseño se acuerdan antes de publicarla"}. Los errores se arreglan siempre sin coste. Lo que se pida después se presupuesta antes de hacerlo.`],
    ["De quién es la web", "Del cliente, en cuanto está pagada entera: el diseño, los textos y las fotos, en exclusiva, para cualquier país y por todo el tiempo que permite la ley. El dominio va a su nombre desde el primer día. Los programas de terceros que usa siguen con su licencia."],
    ["Después de publicarla", d.cuota ? `${euros(Math.round(d.cuota * 100))} al mes por la revisión de cada cambio, la vigilancia, las copias y un cambio pequeño al mes. Cualquiera de los dos lo puede dejar avisando con 30 días, y el cliente se lleva una copia de su web.` : "No hay cuota ni permanencia. El cliente se lleva una copia de su web cuando la pida."],
    ["Si se para", "Si pasan 60 días sin respuesta, el encargo queda en pausa y se acuerda una fecha nueva. Si el cliente lo deja, paga lo que ya esté hecho; si lo deja quien hace la web, devuelve lo cobrado por lo que falte."],
    ["Enseñarla", `${yo.charAt(0).toUpperCase() + yo.slice(1)} puede enseñar la web como ejemplo de su trabajo. Si el cliente prefiere que no, basta con decirlo.`],
  ];
  return `${cabecera(color, `Hoja de encargo${d.cliente ? ` de ${cliente}` : ""}`)}
<style>
.encargo { padding-top: 7mm; } .encargo ol { list-style: none; margin: 0; padding: 0; counter-reset: p; }
.encargo li { display: grid; grid-template-columns: 42mm 1fr; gap: 8mm; padding: 2.7mm 0; border-top: 1px solid #dde1e6; break-inside: avoid; } .encargo li:first-child { border: 0; }
.encargo h2 { font-size: 11.5pt; margin: 0; color: ${color}; } .encargo li p { margin: 0; font-size: 9.8pt; line-height: 1.42; }
.portada.corta { padding: 9mm 16mm 7mm; } .portada.corta h1 { font-size: 27pt; margin: 4mm 0 2mm; }
.firmas { display: grid; grid-template-columns: 1fr 1fr; gap: 14mm; margin-top: 6mm; break-inside: avoid; } .firmas div { padding-top: 2mm; border-top: 1px solid #1b1d21; margin-top: 17mm; } .firmas small { display: block; color: #444a54; font-size: 9pt; }
</style>
<section class="portada corta"><p>${d.marca ? `${yo} · ` : ""}${dia(new Date(d.fecha))}</p><h1>Hoja de encargo${d.cliente ? `<br>${cliente}` : ""}</h1><p>Lo que hemos hablado, por escrito, para que los dos sepamos a qué atenernos.</p></section>
<main class="encargo"><ol>${puntos.map(([t, x]) => `<li><h2>${t}</h2><p>${x}</p></li>`).join("")}</ol>
<div class="firmas"><div>${d.marca ? yo : "Quien hace la web"}<small>Nombre, NIF y fecha</small></div><div>${d.cliente ? cliente : "El cliente"}<small>Nombre, NIF y fecha</small></div></div>
</main></body></html>`;
}
