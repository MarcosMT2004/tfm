// Despistes al escribir: lo que no rompe nada y por eso nadie avisa (medida en webs nuevas, 22-12). npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDeDespistes, avisosDeEnlacesPerdidos, avisosDeEntradas, avisosDeMarcasALaVista, enlazaA } from "./despistes.js";

const texto = (despues: any, antes: any = "Abrimos todos los días del año, también los festivos.", type = "text") => avisosDeDespistes([{ etiqueta: "Inicio › Texto", antes, despues, def: { name: "texto", type } as any }], "");
const avisa = (re: RegExp, despues: any, antes?: any, type?: string) => {
  const a = texto(despues, antes, type);
  assert.equal(a.length, 1, `«${String(despues).slice(0, 60)}» tendría que dar un aviso y da ${a.length}`);
  assert.match(a[0].que, re);
  assert.equal(!!a[0].grave, false);
};
/** Lo mismo, pero no lo deja publicar. */
const frena = (re: RegExp, despues: any, antes?: any, type?: string) => {
  const a = texto(despues, antes, type);
  assert.equal(a.length, 1, String(despues).slice(0, 60));
  assert.match(a[0].que, re);
  assert.equal(a[0].grave, true, `«${String(despues).slice(0, 60)}» tendría que frenar`);
};
const calla = (despues: any, antes?: any, type?: string) => assert.deepEqual(texto(despues, antes, type), [], String(despues));

test("texto de relleno o de prueba", () => {
  frena(/relleno/, "Lorem ipsum dolor sit amet, consectetur.");
  frena(/relleno/, "Texto de ejemplo. Escribe aquí tu texto.");
  avisa(/prueba/, "prueba");
  frena(/prueba/, "asdf asdf");
  calla("Por ejemplo, el texto de la placa sigue pendiente desde 1930.");
  calla("La prueba del vino es los jueves");
  // ya estaba publicado: no es de este cambio
  assert.deepEqual(avisosDeDespistes([{ etiqueta: "x", antes: undefined, despues: "Lorem ipsum dolor sit amet" }], "titulo: Lorem ipsum dolor sit amet"), []);
});

test("notas para uno mismo", () => {
  frena(/nota/, "Abrimos. XXXX PONER AQUÍ EL HORARIO XXXX");
  frena(/nota/, "Abrimos los lunes. PONER AQUÍ EL HORARIO"); // la tilde no puede cortar la búsqueda (23-12)
  frena(/nota/, "Abrimos todos los días (falta: preguntar a Ana)");
  avisa(/nota/, "We open every day. TODO: opening hours");
  avisa(/nota/, "Bienvenidos a [Nombre del bar], el mejor sitio.");
  calla("XXX aniversario, con TODO incluido");
  calla("Mira [nombre](https://x.es) y [carta](/carta/)");
  calla("LO TENEMOS TODO: vino, queso y pan");
  calla("Llama (pendiente de cita previa)");
  calla("Tallas de la S a la XXXXL");
});

test("la respuesta de una IA pegada entera", () => {
  frena(/inteligencia artificial/, "¡Claro! Aquí tienes una versión mejorada del texto:\n\nAbrimos todos los días.");
  frena(/inteligencia artificial/, "Here's a more polished version of your text:\n\nWe open every day.");
  frena(/inteligencia artificial/, "Abrimos todos los días.\n\n¿Quieres que lo adapte a un tono más cercano?");
  calla("¡Claro que sí! Aquí tienes tu sitio para celebrar lo que quieras.");
  calla("¿Quieres que te llamemos? Déjanos tu teléfono.");
  calla("Let me know if you'd like a quote for your garden.");
});

test("letras rotas al pegar", () => {
  frena(/estropead/, "MÃ¡s informaciÃ³n en la pÃ¡gina.");
  frena(/estropead/, "Itâ€™s open today.");
  frena(/estropead/, "Informaci\uFFFDn");
  calla("AÇÃO E TRADIÇÃO: «São João», IRMÃ» y MANHÃ”");
});

test("pegado dos veces", () => {
  avisa(/dos veces/, "La tasca de siempreLa tasca de siempre", "La tasca de siempre", "string");
  avisa(/dos veces/, "Aloha\nAloha", "Aloha", "string");
  const p = "Abrimos todos los días del año, también los festivos por la tarde.";
  avisa(/dos veces/, `${p}\n\n${p}`, p);
  avisa(/dos veces/, `Hola a todos.\n\n${p}\n\n${p}\n\nAdiós.`, `Hola a todos.\n\n${p}\n\nAdiós.`);
  calla("Bora Bora", "Tahití", "string");
  calla("Bora Bora, paso a paso", "Tahití", "string");
});

test("texto cortado a medias", () => {
  const largo = "Abrimos todos los días del año, también los festivos. Los domingos hay arroz con bogavante.";
  avisa(/cortado/, "Abrimos todos los días del año, también los fest", largo);
  avisa(/cortado/, `${largo} Este año habrá talleres para niños y`, largo);
  calla("Abrimos todos los días del año, también los festivos.", largo);
  calla(`${largo} Te esperamos, el equipo de siempre`, largo);
});

test("enlaces que solo funcionan en su ordenador", () => {
  avisa(/ordenador/, "Mira la carta en C:\\Users\\Ana\\carta.pdf");
  frena(/ordenador/, "[carta](http://localhost:4321/carta/)");
  frena(/ordenador/, "file:///Users/ana/carta.pdf");
  calla("Escríbenos a C: Mayor, 3");
});

test("un año imposible en una fecha", () => {
  avisa(/2062/, "2062-05-03", "2026-05-03", "date");
  avisa(/2062/, new Date("2062-05-03"), new Date("2026-05-03"), "date");
  avisa(/0206/, "0206-05-03", "2026-05-03", "date");
  calla("1998-05-03", "2026-05-03", "date");
  calla("2028-05-03", "2026-05-03", "date");
  avisa(/1926/, "1926-05-03", "2024-05-03", "date"); // el año existe, pero antes era de hace nada (23-12)
  calla("1926-05-03", "1931-05-03", "date");
});

test("marcas de Markdown que se leen tal cual: solo si salen en la página", () => {
  const c = [{ etiqueta: "Inicio › Título", antes: "La tasca", despues: "**La tasca**" }];
  assert.match(avisosDeMarcasALaVista(c, "Hola **La tasca** Contacto")[0].que, /\*\*La tasca\*\*/);
  assert.deepEqual(avisosDeMarcasALaVista(c, "Hola La tasca Contacto"), []);
  assert.equal(avisosDeMarcasALaVista([{ etiqueta: "x", antes: "", despues: "## La carta" }], "Hola ## La carta").length, 1);
  assert.equal(avisosDeMarcasALaVista([{ etiqueta: "x", antes: "", despues: "Ver [la carta](/carta/)" }], "Ver [la carta](/carta/)").length, 1);
  assert.deepEqual(avisosDeMarcasALaVista([{ etiqueta: "x", antes: "", despues: "Menú* (*laborables)" }], "Menú* (*laborables)"), []);
});

test("enlaces a páginas de la web que no existen", () => {
  const cambio = (despues: string) => [{ etiqueta: "Inicio › Texto", antes: "Hola", despues }];
  const html = (href: string) => new Map([["index.html", `<a href="/carta/">Carta</a> <a href="${href}">Mira</a>`], ["carta/index.html", ""]]);
  const existe = (r: string) => ["", "carta"].includes(r);
  const ver = (href: string, texto = `[Mira](${href})`) => avisosDeEnlacesPerdidos(cambio(texto), html(href), existe);
  assert.match(ver("/no-existe/")[0].que, /no-existe/);
  assert.match(ver("www.ejemplo.es/reservas")[0].hacer, /https:\/\//);
  assert.deepEqual(ver("/carta/"), []);
  assert.deepEqual(ver("/"), []);
  assert.deepEqual(ver("https://otra.es/x"), []);
  assert.deepEqual(ver("#contacto"), []);
  assert.deepEqual(ver("mailto:a@b.es"), []);
  // el enlace no lo ha puesto este cambio
  assert.deepEqual(ver("/no-existe/", "Hola a todos"), []);
  // una web en una subcarpeta (usuario.github.io/taller/): sus enlaces la llevan delante
  const sub = (href: string) => avisosDeEnlacesPerdidos(cambio(`[x](${href})`), new Map([["index.html", `<a href="/taller/carta/">C</a><a href="/taller/carta/#vinos">V</a><a href="/taller/">I</a><a href="${href}">x</a>`]]), existe);
  assert.equal(sub("/no-existe/").length, 1);
  assert.equal(sub("/taller/no-existe/").length, 1);
  assert.equal(sub("/carta/").length, 1); // sin la subcarpeta tampoco abre
  assert.deepEqual([...sub("/taller/carta/"), ...sub("/taller/"), ...sub("/")], []);
  // si ningún enlace de la web se encuentra (vive en una subcarpeta), no se sabe: se calla
  assert.deepEqual(avisosDeEnlacesPerdidos(cambio("[x](/blog/no/)"), new Map([["index.html", '<a href="/blog/a/">A</a><a href="/blog/no/">x</a>']]), () => false), []);
});

test("una página borrada que otra sigue enlazando", () => {
  const html = new Map([["index.html", '<a href="/carta/">Carta</a><a href="/taller/">Taller</a><a href="/nunca/">x</a>']]);
  const a = avisosDeEnlacesPerdidos([], html, (r) => r === "carta", new Set(["carta", "taller"]));
  assert.equal(a.length, 1); // «/nunca/» ya estaba rota antes
  assert.match(a[0].donde + a[0].que, /taller.*todavía la enlaza/);
  // en una subcarpeta, un enlace que ya se dejaba «/blog» no quiere decir que la página haya desaparecido (24-12)
  const sub = new Map([["index.html", '<a href="/blog/carta/">Carta</a><a href="/blog/taller/">Taller</a><a href="/taller/">x</a>']]);
  assert.deepEqual(avisosDeEnlacesPerdidos([], sub, (r) => ["carta", "taller"].includes(r), new Set(["carta", "taller"])), []);
});

const campos = [{ name: "title", label: "Título", type: "string" }, { name: "date", type: "date" }, { name: "body", label: "Texto", type: "rich-text" }] as any[];
const texto100 = (t: string) => `${t}. `.repeat(12);
const hermanas = [1, 2, 3].map((n) => ({ nombre: `noticia-${n}`, datos: { title: `Noticia ${n}`, date: `2026-0${n}-01`, body: texto100(`Cosas del mes ${n}`) } }));
const entrada = (datos: any, h: { nombre: string; datos: any }[] = hermanas) => avisosDeEntradas([{ etiqueta: "Noticias «nueva»", campos, datos, hermanas: h }]);

test("entrada repetida cuando la original tampoco se ha publicado: se avisa una vez (mes simulado del 23-12)", () => {
  const datos = { title: "Cenas de empresa", date: "2026-11-26", body: texto100("Menús para grupos") };
  const una = { nombre: "cenas", datos }, otra = { nombre: "cenas-copia", datos };
  const dos = [{ etiqueta: "cenas", campos, datos, hermanas, nuevas: [] }, { etiqueta: "cenas-copia", campos, datos: otra.datos, hermanas, nuevas: [una] }];
  assert.deepEqual(avisosDeEntradas(dos).map((a) => [a.donde, /igual que «cenas»/.test(a.que)]), [["cenas-copia", true]]);
});

test("entrada nueva repetida, con el texto de otra o a medias", () => {
  assert.match(entrada({ ...hermanas[1].datos })[0].que, /igual que «noticia-2»/);
  assert.match(entrada({ ...hermanas[1].datos, date: "2026-09-01" })[0].que, /igual que «noticia-2»/);
  assert.match(entrada({ ...hermanas[1].datos, title: "Otra cosa" })[0].que, /mismo texto que «noticia-2»/);
  // «Noticia 2 (copia)»: el nombre que le pone quien duplica, con un texto corto (24-12)
  assert.match(entrada({ title: "Noticia 2 (copia)", date: "2026-09-01", body: "Corto." })[0].que, /copia de «noticia-2»/);
  assert.deepEqual(entrada({ title: "Primera copia", date: "2026-09-01", body: "Corto." }), []);
  assert.match(entrada({ title: "Otra cosa", date: "2026-09-01", body: "" })[0].que, /«Texto».*en blanco/);
  assert.deepEqual(entrada({ title: "Otra cosa", date: "2026-09-01", body: texto100("Algo nuevo") }), []);
  // si las demás ya repiten el mismo texto, es la costumbre de esa web
  const iguales = hermanas.map((h) => ({ ...h, datos: { ...h.datos, body: texto100("Lo de siempre") } }));
  assert.deepEqual(entrada({ title: "Otra cosa", date: "2026-09-01", body: texto100("Lo de siempre") }, iguales), []);
  // si alguna otra también lo deja en blanco, es que se puede
  assert.deepEqual(entrada({ title: "Otra cosa", date: "2026-09-01", body: "" }, [...hermanas, { nombre: "x", datos: { title: "x", body: "" } }]), []);
});

test("listas: vaciada entera o con un elemento en blanco", () => {
  const def = [{ name: "platos", label: "Platos", type: "object", list: true, fields: [{ name: "nombre", type: "string" }, { name: "precio", type: "number" }] }] as any[];
  const lista = (platos: any, antes: any = [{ nombre: "Arroz", precio: 12 }, { nombre: "Flan", precio: 4 }]) => avisosDeEntradas([{ etiqueta: "Carta", campos: def, datos: { platos }, antes: { platos: antes }, hermanas: [] }]);
  assert.match(lista(undefined)[0].que, /vacía.*tenía 2/);
  assert.match(lista([])[0].que, /vacía/);
  assert.match(lista([{ nombre: "Arroz", precio: 12 }, { nombre: "Flan", precio: 4 }, { nombre: "", precio: 0 }])[0].que, /en blanco/);
  assert.equal(lista([{ nombre: "Arroz", precio: 12 }, { nombre: "Flan", precio: 4 }, { nombre: "" }])[0].donde, "Carta › Platos (nº 3)");
  assert.deepEqual(lista([{ nombre: "Arroz", precio: 12 }]), []);
  assert.deepEqual(lista([{ nombre: "Arroz" }, { nombre: "" }], [{ nombre: "Arroz" }, { nombre: "" }]), []);
});

// ---- webs nuevas, segunda ronda (23-12) ----
test("un borrador, un mensaje de WhatsApp o una contraseña no se publican", () => {
  frena(/borrador/, "BORRADOR, NO PUBLICAR. Abrimos todos los días.");
  frena(/borrador/, "Draft, do not publish. We open every day.");
  frena(/WhatsApp/, "[12/12/26, 18:45:02] Ana: Abrimos todos los días.");
  frena(/WhatsApp/, "12/12/26, 18:45 - Ana: Abrimos todos los días.");
  frena(/contraseña/, "Usuario: admin Contraseña: Verano2026!");
  calla("Del borrador al cuadro: así se pinta un mural");
  calla("Sábado 12/12/26, 18:45. Guía: Ana.");
  calla("La contraseña del wifi está en la barra.");
});

test("interrogaciones donde había tildes o apóstrofos", () => {
  avisa(/tilde/, "Abrimos el s?bado por la ma?ana.");
  avisa(/tilde/, "We?re open on Saturday.");
  calla("¿Dudas?Escríbenos. ¿Vienes con niños? Avisa");
  calla("Mira https://ejemplo.es/carta?dia=lunes y [esto](/carta?dia=martes)");
});

test("en el título ha caído un enlace o un párrafo entero", () => {
  const titulo = (despues: string, antes = "La tasca") => avisosDeDespistes([{ etiqueta: "Inicio › Título", antes, despues, def: { name: "SITE_TITLE", type: "string" } as any }], "");
  assert.match(titulo("https://www.instagram.com/p/C1a2/")[0].que, /título/);
  assert.match(titulo("Abrimos todos los días del año. ".repeat(8))[0].que, /muy largo/);
  assert.deepEqual(titulo("La tasca de siempre, ahora también con terraza y música en directo"), []);
});

test("un elemento de una lista añadido dos veces", () => {
  const campos = [{ name: "vinos", label: "Vinos", type: "object", list: true, fields: [{ name: "nombre", type: "string" }] }] as any;
  const ver = (antes: string[], ahora: string[]) => avisosDeEntradas([{ etiqueta: "Carta", campos, datos: { vinos: ahora.map((nombre) => ({ nombre })) }, antes: { vinos: antes.map((nombre) => ({ nombre })) }, hermanas: [] }]);
  assert.match(ver(["Tinto", "Blanco"], ["Tinto", "Blanco", "Blanco"])[0].que, /repetido/);
  assert.deepEqual(ver(["Tinto", "Tinto"], ["Tinto", "Tinto", "Tinto"]), [], "ya había repetidos: es así a propósito");
  assert.deepEqual(ver(["Tinto"], ["Tinto", "Blanco"]), []);
});

test("enlazaA: la página de una etiqueta enlaza a la entrada que se ha borrado", () => {
  assert.equal(enlazaA('<a href="/posts/tarta/">Tarta</a>', "tags/dulce/index.html", ["/posts/tarta/"]), true);
  assert.equal(enlazaA('<a href="/taller/posts/tarta">Tarta</a>', "tags/dulce/index.html", ["/posts/tarta/"]), true, "web en subcarpeta");
  assert.equal(enlazaA('<a href="/posts/otra-tarta/">x</a>', "tags/dulce/index.html", ["/posts/tarta/", "/"]), false);
});

test("frases normales que se parecen a un despiste: no se frenan (revisión del 23-12)", () => {
  calla("Aquí tienes nuestra propuesta de menú para grupos: tres platos y postre.");
  calla("Aquí va una propuesta para el fin de semana: ruta por la sierra.");
  calla("Perfecto para una propuesta de matrimonio: cena, velas y música.");
  calla("Here's our version of the classic: tomato and basil.");
  calla("La familia nos pidió no publicar su nombre");
  calla("Tallas de la XXXS a la XXXXS");
  calla("Usuario: invitado / Clave: wifi2026. Wifi gratis para clientes.");
  avisa(/inteligencia artificial/, "Mesa de roble macizo. ¿Quieres que la adapte a tu casa?"); // dudosa: se avisa, pero se publica
  frena(/borrador/, "NO PUBLICAR TODAVÍA. Abrimos en mayo.");
});

test("lo que se queda al copiar de un correo o sin terminar (vistos en la medida del 23-12)", () => {
  frena(/precio sin poner/, "La entrada cuesta XX €.");
  frena(/precio sin poner/, "Tickets cost $XX.");
  calla("El siglo XX en 30 fotos: entrada, 5 €");
  avisa(/foto/, "Un local con encanto. Aquí va una foto del local.");
  avisa(/foto/, "Photo of the team goes here.");
  frena(/móvil/, "Abrimos en julio.\n\nEnviado desde mi iPhone");
  frena(/móvil/, "We open in July.\n\nSent from my iPhone");
  calla("Un encargo enviado desde mi iPhone llega a la tienda en un minuto");
  frena(/correo/, "El mar, 1 dic 2026 a las 10:12, Ana escribió:\n\nAbrimos en julio.");
  frena(/correo/, "On Tue, Dec 1, 2026 at 10:12 AM Anna wrote:\n\nWe open in July.");
  calla("El 1 de diciembre de 1936 Miguel escribió:\n\n«Volveré al pueblo».");
  avisa(/saltos de línea/, "Lunes: cerrado\\nMartes: de 10 a 14");
  calla("Usa `a\\nB` para saltar de línea");
  frena(/tecla/, "aaaaaaaa", "Vinos");
  calla("Mmmmm", "Vinos");
  avisa(/Word/, "Hola <!--[if gte mso 9]> Normal 0 21");
  avisa(/documento de Google/, "https://docs.google.com/document/d/1AbC/edit?usp=drivesdk", "https://ejemplo.es/");
  calla("https://docs.google.com/document/d/e/2PACX/pub", "https://ejemplo.es/");
  calla("https://docs.google.com/document/d/1AbC/edit?usp=sharing", "https://ejemplo.es/");
  avisa(/nota/, "Fecha de apertura: TBD");
  calla("Pon tu clave así:\n\n```\nclave = xxxxxx\n```");
  frena(/contraseña/, "El wifi es gratis.\n\nUsuario: admin Contraseña: Verano2026!");
});

test("letras escritas en código que se leen en la web", () => {
  const c = [{ etiqueta: "Inicio › Título", antes: "Café", despues: "Ma&ntilde;ana, caf&eacute; gratis" }];
  assert.match(avisosDeMarcasALaVista(c, "Hola Ma&ntilde;ana, caf&eacute; gratis")[0].que, /&ntilde;/);
  assert.deepEqual(avisosDeMarcasALaVista(c, "Hola Mañana, café gratis"), [], "la web las convierte: se lee bien");
});

test("las marcas de formato que ya estaban, o las de un ejemplo de código, no se dicen (24-12)", () => {
  const c = (antes: string, despues: string) => [{ etiqueta: "Entrada › Texto", antes, despues }] as any;
  const web = "# for j in range(9): suma";
  assert.deepEqual(avisosDeMarcasALaVista(c("#  for j in  range(9):  suma", "#  for j in  range(9):  suma\nY más."), web), [], "estaba, con dos espacios");
  assert.deepEqual(avisosDeMarcasALaVista(c("", "Mira:\n```py\n# for j in range(9): suma\n```"), web), []);
  assert.equal(avisosDeMarcasALaVista(c("", "# for j in range(9): suma"), web).length, 1);
});
