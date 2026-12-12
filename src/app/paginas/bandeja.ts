// Pantalla «Pendiente» (idea 2 de la ronda 4): lo que necesita a Marcos en todas sus webs.
import { pendientes, type Pendiente } from "../bandeja.js";
import { estadoWeb } from "../estado.js";
import { leerWebs } from "../registro.js";
import { haceCuanto, html, pagina, punto, vacio, type Tono } from "../vista.js";

const GRUPOS: [Pendiente["urgencia"], string, Tono][] = [
  [1, "Ahora", "mal"],
  [2, "La web no está del todo protegida", "aviso"],
  [3, "Se puede mejorar", "acento"],
];

export async function bandeja(): Promise<string> {
  const estados = await Promise.all(leerWebs().filter((w) => w.tipo !== "ajena").map((w) => estadoWeb(w)));
  const ps = pendientes(estados);
  return pagina({
    titulo: "Pendiente",
    seccion: "pendiente",
    cuerpo: html`
      <div class="banda"><div class="encabezado">
        <div><h1>Pendiente</h1><p class="subtitulo">Lo que necesita que hagas algo, en todas tus webs. Lo más urgente, arriba.</p></div>
        <form method="post" action="/actualizar"><button class="boton" type="submit">Actualizar</button></form>
      </div></div>
      ${ps.length ? "" : vacio("Nada pendiente", "Todas tus webs están protegidas y al día, y ningún cambio del cliente espera arreglo.")}
      ${GRUPOS.map(([u, titulo, tono]) => {
        const grupo = ps.filter((p) => p.urgencia === u);
        return grupo.length
          ? html`<h2 class="grupo-titulo">${titulo}</h2><ul class="fallos">${grupo.map(
              (p) => html`<li class="fallo">${punto(tono)}<div class="fallo-frase"><strong>${p.web.nombre}:</strong> ${p.que}${p.fecha ? html` <span class="nota">(${haceCuanto(p.fecha)})</span>` : ""}</div><div class="fallo-solucion"><strong>Qué hacer:</strong> ${p.hacer}. <a href="${p.enlace}">Ir</a></div></li>`,
            )}</ul>`
          : "";
      })}`,
  });
}
