// App del Guardián: un panel web para manejar el Cliente Torpe y el Guardián sin terminal.
//
//   npm run app            → http://localhost:4321
//   PUERTO=5000 npm run app
//
// Servidor con node:http, sin frameworks: las direcciones están en rutas.ts y cada una tiene una función que
// devuelve el HTML de la página. Aquí está lo común: quién puede entrar, leer los formularios y mandar la respuesta.
// Solo escucha en el propio ordenador (127.0.0.1 y ::1, que es lo mismo en IPv6): todavía no hay usuarios ni contraseñas.
import { existsSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cifrarLoDeAntes } from "./cifrar.js";
import { estadoWeb, explicarErrorGitHub } from "./estado.js";
import { edadDeLoServido, falloDeGitHub, modoSinInternet, problemasDeLaVigilancia } from "./github.js";
import { encenderFotos } from "./miniatura.js";
import { leerWebs } from "./registro.js";
import { enLaApp, type Respuesta, RUTAS } from "./rutas.js";
import { avisos, tarea } from "./tareas.js";
import { lineaReiniciar, vigilarCodigo } from "./version.js";
import { fallo, html, lineaEdad, lineaSinInternet, pagina } from "./vista.js";
import { revisarSiToca } from "./paginas/revision.js";

// el guion de la prueba con usuarios no va en la copia que se da a otra persona
const usuarios = existsSync("src/usuarios/prueba.ts") ? await import("./paginas/usuarios.js") : undefined;

const ESTATICO = join(dirname(fileURLToPath(import.meta.url)), "estatico");
// Si se baja código nuevo con la app abierta, se avisa de que hay que reiniciarla (version.ts).
const codigoCambiado = vigilarCodigo(join(dirname(fileURLToPath(import.meta.url)), ".."));
const TIPOS: Record<string, string> = { css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", woff2: "font/woff2", svg: "image/svg+xml" };
/** Lo que se descarga. Lo demás va como un archivo cualquiera. */
const DESCARGAS: Record<string, string> = { pdf: "application/pdf", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };

class FormularioGrande extends Error {}

/** Lee un formulario enviado (application/x-www-form-urlencoded), con un límite de tamaño. */
function formulario(req: IncomingMessage, maximo: number): Promise<Record<string, string>> {
  return new Promise((ok, mal) => {
    let cuerpo = "";
    let grande = false;
    req.setEncoding("utf-8");
    req.on("data", (c: string) => {
      // lo que sobra se lee y se tira: si se cortara la conexión, el navegador no enseñaría el motivo
      if (grande) return;
      cuerpo += c;
      if (cuerpo.length > maximo) {
        grande = true;
        cuerpo = "";
      }
    });
    req.on("end", () => (grande ? mal(new FormularioGrande("Formulario demasiado grande")) : ok(Object.fromEntries(new URLSearchParams(cuerpo)))));
    req.on("error", mal);
  });
}

/** Progreso en directo de una tarea (Server-Sent Events). */
function directo(id: string, res: ServerResponse) {
  const t = tarea(id);
  if (!t) return void res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", Connection: "keep-alive" });
  const enviar = (evento: string, dato: string) => res.write(`event: ${evento}\ndata: ${dato.replace(/\n/g, " ")}\n\n`);
  if (t.estado !== "en-curso") return void (enviar("fin", t.estado), res.end());
  const linea = (l: string) => enviar("linea", l);
  const fin = (e: string) => {
    enviar("fin", e);
    res.end();
  };
  avisos.on(`linea:${id}`, linea);
  avisos.once(`fin:${id}`, fin);
  res.on("close", () => {
    avisos.off(`linea:${id}`, linea);
    avisos.off(`fin:${id}`, fin);
  });
}

function noEncontrado(): string {
  // con su cabecera, como las demás pantallas (y un h1, para quien navega con lector de pantalla)
  return pagina({
    titulo: "No encontrado",
    cuerpo: html`<div class="banda"><div class="encabezado"><div><h1>Esta página no existe</h1><p class="subtitulo">Puede que la web se haya quitado o que la dirección esté mal escrita.</p></div></div></div>
      <p><a class="boton boton-principal" href="/">Volver a Mis webs</a></p>`,
  });
}

/** El nombre de lo que se descarga: con tildes va en «filename*», que es como lo entienden los navegadores. */
export const adjunto = (nombre: string) => `attachment; filename="${nombre.normalize("NFD").replace(/[^\x20-\x7e]/g, "")}"; filename*=UTF-8''${encodeURIComponent(nombre)}`;

/** Lo que el navegador no debe dejar hacer con las pantallas: meterlas en otra web o ejecutar un script que no sea de la app. */
const PROTECCION = { "Content-Security-Policy": "script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'", "X-Content-Type-Options": "nosniff" };

/** La pantalla de la que viene un clic, solo la ruta: nunca otra web. */
const deDonde = (r = "") => (URL.canParse(r) ? new URL(r).pathname.replace(/^\/+/, "/") + new URL(r).search : "/");

/** Manda lo que ha contestado una ruta: otra dirección, un archivo, una foto, datos o la página. */
function responder(res: ServerResponse, r: Exclude<Respuesta, string | undefined>) {
  const mandar = (tipo: string, datos: Buffer | string | undefined, mas: Record<string, string> = {}, estado = 200) => void res.writeHead(estado, { "Content-Type": tipo, ...mas }).end(datos);
  if ("redirigir" in r) return void res.writeHead(303, { Location: r.redirigir }).end();
  if ("archivo" in r) return mandar(DESCARGAS[r.archivo.nombre.split(".").pop()!] ?? "application/octet-stream", r.archivo.datos, { "Content-Disposition": adjunto(r.archivo.nombre), "Cache-Control": "no-store" });
  if ("png" in r) return mandar("image/png", r.png, { "Cache-Control": "max-age=86400" });
  if ("jpg" in r) return mandar("image/jpeg", r.jpg, { "Cache-Control": "no-cache" });
  if ("json" in r) return mandar("application/json; charset=utf-8", JSON.stringify(r.json), { "Cache-Control": "no-store" }, r.estado);
  const linea = modoSinInternet() ? lineaSinInternet() : lineaEdad(edadDeLoServido(), falloDeGitHub() && explicarErrorGitHub(falloDeGitHub(), ""));
  mandar("text/html; charset=utf-8", r.html?.replace("<!--edad-->", (codigoCambiado() ? lineaReiniciar() : "") + linea), {}, r.estado);
}

export function crearServidor() {
  return createServer(async (req, res) => {
    try {
      // La app solo tiene un nombre: este ordenador. Una web puede apuntar su propio nombre a 127.0.0.1 y leerla
      // («DNS rebinding»), pero entonces la petición llega con el nombre de esa web y aquí se queda.
      if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? "")) return void res.writeHead(403).end();
      for (const [k, v] of Object.entries(PROTECCION)) res.setHeader(k, v);
      const url = new URL(`http://localhost${enLaApp(req.url ?? "/")}`);
      // Un botón de la app solo vale pulsado desde la app: otra página abierta en el navegador no puede mandarle nada
      if (req.method === "POST" && req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) return void res.writeHead(403).end();
      // Mientras alguien hace la prueba con usuarios, sus clics no proponen ni apuntan nada de verdad
      if (req.method === "POST" && usuarios?.pruebaEnMarcha() && !usuarios.valeEnPrueba(url.pathname)) return void res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(usuarios.paginaBloqueada(deDonde(req.headers.referer)));
      // … ni pedirle fotos o datos para saber qué webs lleva: desde fuera solo se puede abrir una pantalla con un enlace.
      // (Las fotos de una vista previa sí se dan: va en un marco cerrado, que para el navegador es «otra página».)
      const deVistaPrevia = req.headers["sec-fetch-dest"] === "image" && url.pathname.startsWith("/herramientas/");
      if (!deVistaPrevia && /^(cross-site|same-site)$/.test(String(req.headers["sec-fetch-site"])) && req.headers["sec-fetch-mode"] !== "navigate") return void res.writeHead(403).end();
      const est = url.pathname.match(/^\/estatico\/((?:fuentes\/)?[\w-]+\.(css|js|woff2|svg))$/);
      if (est) {
        // pulido 12-12: antes, un archivo que no existe tiraba la app entera (fallaba tras escribir la cabecera)
        if (!existsSync(join(ESTATICO, est[1]))) return void res.writeHead(404).end();
        res.writeHead(200, { "Content-Type": TIPOS[est[2]], "Cache-Control": est[2] === "woff2" ? "max-age=31536000" : "no-cache" });
        return void res.end(readFileSync(join(ESTATICO, est[1])));
      }
      // «/web/victorcorts/» es lo mismo que «/web/victorcorts»: se quita la barra del final
      if (url.pathname.length > 1 && url.pathname.endsWith("/")) return void res.writeHead(301, { Location: enLaApp(url.pathname.replace(/\/+$/, "")) + url.search }).end();
      const sse = url.pathname.match(/^\/tarea\/([\w-]+)\/directo$/);
      if (sse) return directo(sse[1], res);
      for (const ruta of RUTAS) {
        const m = req.method === ruta.metodo && url.pathname.match(ruta.patron);
        if (!m) continue;
        const v = ruta.metodo === "GET" ? Object.fromEntries(url.searchParams) : await formulario(req, ruta.maximo);
        const r = await ruta.contestar({ p: m.groups ?? {}, v, url, req });
        if (r) return responder(res, typeof r === "string" ? { html: r } : r);
        break;
      }
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }).end(noEncontrado());
    } catch (e: any) {
      if (e instanceof FormularioGrande) return void res.writeHead(413, { "Content-Type": "text/html; charset=utf-8" }).end(pagina({ titulo: "Demasiado grande", cuerpo: fallo("Es demasiado grande", "La app no admite un archivo o un texto de ese tamaño. No se ha cambiado nada.", ["/", "Volver a Mis webs"]) }));
      console.error(e);
      if (res.headersSent) return void res.end(); // ya se había empezado a responder: se corta, pero la app sigue viva
      res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" }).end(pagina({ titulo: "Error", cuerpo: fallo("Algo ha fallado", "La pantalla no se ha podido abrir. Tus webs no se han tocado.", ["/", "Volver a Mis webs"], e?.stack ?? String(e)) }));
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  cifrarLoDeAntes();
  // Si ya hay otra copia de la app abierta, se usa el puerto siguiente en vez de fallar.
  const primero = Number(process.env.PUERTO ?? 4321);
  let puerto = primero;
  const servidor = crearServidor();
  servidor.on("error", (e: NodeJS.ErrnoException) => {
    if (e.code !== "EADDRINUSE" || puerto >= primero + 10) throw e;
    console.log(`El puerto ${puerto} ya está ocupado (seguramente, otra copia de la app abierta). Pruebo con el ${puerto + 1}.`);
    servidor.listen(++puerto, "127.0.0.1");
  });
  servidor.on("listening", () => {
    console.log(`Guardián · app en http://localhost:${puerto}`);
    // En Windows, «localhost» prueba antes por IPv6 (::1): si ahí no contesta nadie, cada conexión pierde 0,2 s.
    // Si el ordenador no tiene IPv6, no pasa nada: se queda solo con 127.0.0.1.
    crearServidor().on("error", () => {}).listen(puerto, "::1");
    // se va leyendo GitHub ya, para que la primera pantalla no tenga que esperarlo
    revisarSiToca();
    setInterval(revisarSiToca, 6 * 3_600_000).unref(); // la app se queda abierta días enteros
    void Promise.allSettled([...leerWebs().map((w) => estadoWeb(w)), problemasDeLaVigilancia()]);
  });
  encenderFotos();
  servidor.listen(puerto, "127.0.0.1");
}
