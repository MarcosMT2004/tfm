// «Cómo quieres que trabaje» (24-12): los ajustes del Guardián en una web, dentro de su pestaña. Lo que se lee y se
// escribe está en ../ajustes.ts; como todo, se prepara una propuesta y se acepta después.
import { aplicarAjustes, camposDe, COLOR_DE_FABRICA, FLUJO, GRUPOS_DELICADOS, INFORME, leerAjustes } from "../ajustes.js";
import { estadoWeb } from "../estado.js";
import { abrirPullRequest, leerArchivo } from "../github.js";
import type { Web } from "../registro.js";
import { aVerla, crudo, cuantos, html, type Html } from "../vista.js";
import { ficha, noSePudoProponer } from "./ficha.js";

async function leer(repo: string, fresco: boolean) {
  const [config, flujo, informe, panel] = await Promise.all([".guardian.json", FLUJO, INFORME, ".pages.yml"].map((a) => leerArchivo(repo, a, "main", fresco)));
  return config && flujo ? { config, flujo, informe, panel } : undefined;
}

const casilla = (nombre: string, puesta: boolean, titulo: string, nota: string) =>
  html`<label class="casilla"><input type="checkbox" name="${nombre}" value="si"${crudo(puesta ? " checked" : "")}><span>${titulo}<small>${nota}</small></span></label>`;

/** El formulario, o nada si no se han podido leer los archivos de la web. `plegado`: mientras falten pasos, no se pone en medio. */
export async function formularioAjustes(w: Web, plegado = false): Promise<Html> {
  const hoy = w.repo && (await leer(w.repo, false).catch(() => undefined));
  if (!hoy) return html``;
  const a = leerAjustes(hoy.config, hoy.flujo, hoy.informe);
  const campos = (palabras: string[]) => (hoy.panel ? camposDe(hoy.panel, palabras) : 0);
  const formulario = html`<form class="ajustes" method="post" action="/web/${w.id}/ajustes">
      <fieldset><legend>Enséñamelo antes de publicarlo</legend>
        <p class="nota">Estos cambios no rompen nada, pero esperan a que les des el visto bueno.</p>
        ${GRUPOS_DELICADOS.map((g) => {
          const n = campos(g.palabras);
          return casilla(`d-${g.id}`, a.grupos.includes(g.id), g.titulo, g.id === "borrar" ? "Una noticia, un producto, una ficha…" : n ? `${cuantos(n, "campo", "campos")} de su panel` : "Su panel no tiene ningún campo así");
        })}
        <div class="campo"><label for="otras">Otros campos</label><input type="text" id="otras" name="otras" value="${a.otras.join(", ")}" autocomplete="off" placeholder="menú del día, aforo"><div class="ayuda">Una palabra del nombre del campo. Separa varias con comas.</div></div>
      </fieldset>
      <fieldset><legend>A quién se escribe</legend>
        <p class="nota">Si un cambio se frena, el cliente recibe siempre un correo con lo que tiene que hacer.</p>
        ${casilla("avisos", a.avisos, "Avisar al cliente también de lo pequeño", "Cuando se publica, pero hay algo que mejorar, o cuando espera tu visto bueno.")}
        ${a.informe === undefined ? "" : casilla("informe", a.informe, "Mandarle el informe del mes", "El día 1. Sin marcar, te llega solo a ti.")}
        <div class="campo"><label for="nombre">Quién firma los correos y el informe</label><input type="text" id="nombre" name="nombre" value="${a.marca.nombre ?? ""}" maxlength="60" autocomplete="off" placeholder="Tu nombre o el de tu estudio"></div>
        <div class="campo"><label for="color">Color de tu marca</label><input type="color" id="color" name="color" value="${/^#[0-9a-f]{6}$/i.test(a.marca.color ?? "") ? a.marca.color! : COLOR_DE_FABRICA}"></div>
      </fieldset>
      <fieldset><legend>Lo que no puede desaparecer de la web</legend>
        <div class="campo"><label for="frases">Un texto por línea</label><textarea id="frases" name="frases" rows="4" placeholder="Reservar mesa">${a.frases.join("\n")}</textarea><div class="ayuda">Si un cambio lo quita, el Guardián avisa.</div></div>
      </fieldset>
      <div class="acciones"><button class="boton boton-principal" type="submit">Guardar los ajustes</button></div>
    </form>`;
  return plegado
    ? html`<details class="plegado" id="ajustes"><summary>Cómo quieres que trabaje <span class="nota">Opcional: ya viene listo para funcionar</span></summary>${formulario}</details>`
    : html`<h2 id="ajustes">Cómo quieres que trabaje</h2>${formulario}`;
}

export async function guardarAjustes(w: Web, v: Record<string, string>): Promise<string | { redirigir: string }> {
  try {
    const hoy = w.repo && (await leer(w.repo, true));
    if (!hoy) throw new Error("Esta web todavía no tiene el Guardián puesto.");
    const archivos = aplicarAjustes(hoy, v);
    if (!archivos.size) throw new Error("No has cambiado nada: la web ya tiene estos ajustes.");
    const a = leerAjustes(archivos.get(".guardian.json") ?? hoy.config, archivos.get(FLUJO) ?? hoy.flujo, archivos.get(INFORME) ?? hoy.informe);
    const antes = [...GRUPOS_DELICADOS.filter((g) => a.grupos.includes(g.id)).map((g) => g.titulo), ...a.otras];
    return aVerla(w, await abrirPullRequest(w.repo!, {
      rama: "guardian-ajustes",
      titulo: "Ajustes del Guardián",
      cuerpo: [
        "Así trabajará en esta web:", "",
        `- **Espera tu visto bueno**: ${antes.length ? antes.join(", ").toLowerCase() : "nada, todo lo que está bien se publica solo"}`,
        `- **Correo al cliente**: ${a.avisos ? "si se frena y también de lo pequeño" : "solo si se frena"}`,
        ...(a.informe === undefined ? [] : [`- **Informe del mes**: ${a.informe ? "se le manda al cliente" : "te llega a ti"}`]),
        `- **Firma**: ${a.marca.nombre ?? "sin nombre"}`,
        `- **No puede desaparecer**: ${a.frases.length ? a.frases.map((f) => `«${f}»`).join(", ") : "nada apuntado"}`,
      ].join("\n"),
      archivos: new Map([...archivos].map(([r, t]) => [r, Buffer.from(t)])),
    }));
  } catch (err: any) {
    return ficha(await estadoWeb(w, false), "instalar", noSePudoProponer(err, "No se han guardado los ajustes", [`/web/${w.id}/instalar#ajustes`, "Volver"]), `Ajustes · ${w.nombre}`);
  }
}
