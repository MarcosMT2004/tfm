/**
 * Idea 8 (ronda 3): cuando algo se sale de la pantalla, decir QUÉ regla del CSS tiene la culpa y
 * qué línea lo arregla. Solo se propone: la web no se toca.
 *
 * Cómo (sin IA, a base de probar): en la página ya abierta se prueba cada arreglo de una línea en el
 * elemento que se sale y en sus padres (hasta 4 niveles). El primero con el que deja de salirse es la
 * propuesta. Luego se busca en las hojas de estilo la regla que da el valor que había (por ejemplo
 * «.titulo { white-space: nowrap }»); si no hay ninguna, es que falta una regla, no que sobre.
 * Es «localizar el fallo probando», como hace LocaliCSS (2026) con los cambios de tamaño de pantalla,
 * pero con los fallos que provoca el contenido.
 *
 * MEDIR (detector.ts) marca cada elemento que se sale con data-torpe-culpable="0", "1"… Se manda al navegador como texto.
 */
export const localizar = (n: number) => String.raw`(() => {
  const el = document.querySelector('[data-torpe-culpable="${n}"]');
  if (!el) return "";
  const ancho = document.documentElement.clientWidth;
  // lo mismo que mide MEDIR: el borde derecho del texto (o de la caja, si es una foto)
  const derecha = () => {
    let d = el.getBoundingClientRect().right;
    const r = document.createRange();
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      r.selectNodeContents(n);
      d = Math.max(d, r.getBoundingClientRect().right);
    }
    return d;
  };
  const conClase = (e) => e.tagName.toLowerCase() + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : "");
  // sin clase («em», «span»), con su padre delante («h2.titulo em»): así se encuentra en el CSS
  const nombre = (e) => (conClase(e).includes(".") || !e.parentElement || e.parentElement === document.body ? "" : conClase(e.parentElement) + " ") + conClase(e);
  // los arreglos de una línea que se prueban, de más suave a más fuerte
  const ARREGLOS = [["white-space", "normal"], ["overflow-wrap", "anywhere"], ["min-width", "0"], ["max-width", "100%"], ["width", "auto"]];
  // reglas de todas las hojas de estilo, también las que van dentro de @media
  const reglas = [];
  const juntar = (lista, hoja) => { for (const r of lista) { if (r.selectorText) reglas.push([r, hoja]); else if (r.cssRules) juntar(r.cssRules, hoja); } };
  for (const hoja of document.styleSheets) { try { juntar(hoja.cssRules, hoja); } catch (e) {} }
  let e = el;
  for (let nivel = 0; e && e !== document.body && nivel < 4; e = e.parentElement, nivel++) {
    for (const [prop, valor] of ARREGLOS) {
      const antes = e.style.getPropertyValue(prop), prioridad = e.style.getPropertyPriority(prop);
      e.style.setProperty(prop, valor, "important");
      const arregla = derecha() <= ancho + 1;
      e.style.removeProperty(prop);
      if (antes) e.style.setProperty(prop, antes, prioridad);
      if (!arregla) continue;
      // la última regla que encaja y pone esa propiedad (no se calcula la especificidad: basta para señalarla)
      let culpa = "";
      for (const [r, hoja] of reglas) {
        let encaja = false;
        try { encaja = e.matches(r.selectorText); } catch (x) {}
        const v = r.style.getPropertyValue(prop);
        if (encaja && v) culpa = "«" + r.selectorText + " { " + prop + ": " + v + " }» de " + ((hoja.href || "").split("/").pop() || "la propia página");
      }
      const arreglo = "«" + prop + ": " + valor + ";» en " + nombre(e);
      return culpa ? "lo provoca " + culpa + "; con " + arreglo + " deja de salirse" : "ninguna regla lo evita; con " + arreglo + " deja de salirse";
    }
  }
  return "";
})()`;
