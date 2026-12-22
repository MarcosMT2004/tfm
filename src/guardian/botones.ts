// Botones para el cliente en su propio panel (ronda 7, idea 1). Pages CMS deja poner en .pages.yml unas
// «actions»: botones en el menú del panel que lanzan un flujo de GitHub. Los puede pulsar cualquiera que
// esté invitado al panel, sin cuenta de GitHub. Se ponen dos, los que resuelven un apuro sin llamar a Marcos.
// Documentación: https://pagescms.org/docs/configuration/actions/
import YAML from "yaml";

const COMENTARIO = "# Botones del menú para arreglar un apuro sin ayuda (los pone el Guardián)\n";
const BOTONES = `  - name: deshacer
    label: Deshacer mi último cambio
    icon: Undo02
    workflow: deshacer.yml
    cancelable: false
    confirm:
      title: ¿Deshacer tu último cambio?
      message: Lo último que guardaste vuelve a estar como antes. Tarda unos 5 minutos en verse en la web. Si pulsas otra vez, se deshace también el anterior.
      button: Sí, deshacer
  - name: revisar
    label: Volver a revisar mi web
    icon: CheckmarkCircle02
    workflow: guardian.yml
    cancelable: false
    confirm:
      title: ¿Volver a revisar tu web?
      message: Se comprueba otra vez lo último que has guardado. Si está bien, se publica solo en unos 5 minutos. Si algo falla, tu web se queda como está ahora.
      button: Sí, revisar
`;

/**
 * El .pages.yml con los botones, o undefined si no hay nada que cambiar. Se trabaja sobre el texto, no
 * sobre los datos, para no perder los comentarios ni el orden del panel de cada web.
 */
export function conBotones(panel: string): string | undefined {
  const actuales = YAML.parse(panel)?.actions;
  if (actuales === undefined) return `${panel.replace(/\n*$/, "\n")}\n${COMENTARIO}actions:\n${BOTONES}`;
  // la web ya tiene botones propios: los nuevos van delante, con su misma sangría
  const sangria = panel.match(/^actions:[ \t]*\r?\n([ \t]*)- /m)?.[1];
  if (!Array.isArray(actuales) || sangria === undefined || actuales.some((a) => a?.workflow === "deshacer.yml")) return undefined;
  return panel.replace(/^actions:[ \t]*\r?\n/m, (linea) => linea + BOTONES.replace(/^ {2}/gm, sangria));
}
