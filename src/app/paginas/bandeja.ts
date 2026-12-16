// Pantalla «Pendiente» (idea 2 de la ronda 4): lo que necesita a Marcos en todas sus webs.
import { pendientes, type Pendiente } from "../bandeja.js";
import { estadoWeb } from "../estado.js";
import { avisoMinutos, minutosDelMes } from "../minutos.js";
import { problemasDeLaVigilancia } from "../github.js";
import { leerWebs } from "../registro.js";
import { cuando, html, mayuscula, pagina, punto, vacio, type Tono } from "../vista.js";

const GRUPOS: [Pendiente["urgencia"], string, Tono][] = [
  [1, "Ahora", "mal"],
  [2, "La web no está del todo protegida", "aviso"],
  [3, "Se puede mejorar", "acento"],
];

export async function bandeja(): Promise<string> {
  const estados = await Promise.all(leerWebs().filter((w) => w.tipo !== "ajena").map((w) => estadoWeb(w)));
  const ps = pendientes(estados);
  // ronda 5, mejora 4: los minutos de GitHub Actions, que se acaban para todas las webs a la vez
  const minutos = await minutosDelMes(estados.flatMap((e) => (e.web.repo ? [e.web.repo] : []))).catch(() => undefined);
  const aviso = minutos && avisoMinutos(minutos.total);
  // ronda 6, mejora 1: vigilar al vigilante (la vigilancia diaria y el token, para todas las webs)
  const vigilante = await problemasDeLaVigilancia().catch(() => []);
  return pagina({
    titulo: "Pendiente",
    seccion: "pendiente",
    cuerpo: html`
      <div class="banda"><div class="encabezado">
        <div><h1>Pendiente</h1><p class="subtitulo">Lo que necesita que hagas algo, en todas tus webs. Lo más urgente, arriba.</p></div>
        <form method="post" action="/actualizar"><button class="boton" type="submit">Actualizar</button></form>
      </div></div>
      ${aviso ? html`<h2 class="grupo-titulo">GitHub</h2><ul class="fallos"><li class="fallo">${punto("aviso")}<div class="fallo-frase">${aviso}. Si se acaban, el Guardián deja de revisar hasta el mes que viene.</div><div class="fallo-solucion"><strong>Qué hacer:</strong> no lances comprobaciones sin necesidad y mira qué gasta más. <a href="/cifras#minutos">Ver</a></div></li></ul>` : ""}
      ${vigilante.length ? html`<h2 class="grupo-titulo">El Guardián</h2><ul class="fallos">${vigilante.map((p) => html`<li class="fallo">${punto(p.urgencia === 1 ? "mal" : "aviso")}<div class="fallo-frase">${p.que}${p.fecha ? html` <span class="nota">(${cuando(p.fecha)})</span>` : ""}</div><div class="fallo-solucion"><strong>Qué hacer:</strong> ${mayuscula(p.hacer)}. <a href="${p.enlace}">Ir</a></div></li>`)}</ul>` : ""}
      ${ps.length || aviso || vigilante.length ? "" : vacio("Nada pendiente", "Todas tus webs están protegidas y al día, y ningún cambio del cliente espera arreglo.", undefined, "nada-pendiente")}
      ${GRUPOS.map(([u, titulo, tono]) => {
        const grupo = ps.filter((p) => p.urgencia === u);
        return grupo.length
          ? html`<h2 class="grupo-titulo">${titulo}</h2><ul class="fallos">${grupo.map(
              (p) => html`<li class="fallo">${punto(tono)}<div class="fallo-frase"><strong>${p.web.nombre}:</strong> ${p.que}${p.fecha ? html` <span class="nota">(${cuando(p.fecha)})</span>` : ""}</div><div class="fallo-solucion"><strong>Qué hacer:</strong> ${mayuscula(p.hacer)}. <a href="${p.enlace}">Ir<span class="solo-lector"> a ${p.web.nombre}: ${p.que}</span></a></div></li>`,
            )}</ul>`
          : "";
      })}`,
  });
}
