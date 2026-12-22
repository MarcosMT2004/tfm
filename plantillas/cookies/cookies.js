// Aviso de cookies sin nada de fuera. Lo que necesita permiso no se carga hasta que el visitante acepta.
//
// 1. En la página, antes de </body>:   <script src="/cookies.js" data-politica="/cookies.html"></script>
// 2. Lo que necesita permiso se escribe así, y el navegador no lo carga hasta que se acepta:
//      <script type="text/plain" data-permiso src="https://www.googletagmanager.com/…"></script>
//      <iframe data-permiso data-src="https://www.youtube.com/embed/…" title="Vídeo"></iframe>
// 3. En el pie, un enlace para cambiar de idea:   <a href="#cookies">Cookies</a>
(() => {
  const CLAVE = "permiso-cookies";
  const DOS_ANOS = 730 * 24 * 60 * 60 * 1000; // la AEPD aconseja volver a preguntar a los 24 meses como mucho
  const politica = document.currentScript.dataset.politica || "/cookies.html";

  const leer = () => {
    try {
      const p = JSON.parse(localStorage.getItem(CLAVE));
      return p && Date.now() - p.cuando < DOS_ANOS ? p.acepta : undefined;
    } catch {
      return undefined; // navegador que no deja guardar: se pregunta cada vez y no se carga nada
    }
  };
  const guardar = (acepta) => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ acepta, cuando: Date.now() }));
    } catch {}
  };

  const cargar = () => {
    for (const x of document.querySelectorAll("iframe[data-permiso][data-src]")) {
      x.src = x.dataset.src;
      x.hidden = false;
      x.removeAttribute("data-src");
    }
    for (const viejo of document.querySelectorAll('script[type="text/plain"][data-permiso]')) {
      const nuevo = document.createElement("script"); // un script solo se ejecuta si se crea de nuevo
      for (const a of viejo.attributes) if (a.name !== "type" && a.name !== "data-permiso") nuevo.setAttribute(a.name, a.value);
      nuevo.async = false; // en el orden en que están escritos
      nuevo.text = viejo.text;
      viejo.replaceWith(nuevo);
    }
  };

  const preguntar = () => {
    if (document.getElementById("aviso-cookies")) return;
    const antes = leer();
    const caja = document.createElement("section");
    caja.id = "aviso-cookies";
    caja.setAttribute("aria-label", "Cookies");
    caja.innerHTML = `<style>
#aviso-cookies { position: fixed; z-index: 2147483000; left: 16px; right: 16px; bottom: 16px; max-width: 460px; padding: 20px; border-radius: 12px; background: #fff; color: #1b1d21; box-shadow: 0 8px 40px #0004; font: 16px/1.45 inherit; font-family: inherit; }
#aviso-cookies p { margin: 0 0 14px; color: inherit; } #aviso-cookies a { color: inherit; text-decoration: underline; }
#aviso-cookies div { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
#aviso-cookies button { min-height: 46px; border: 0; border-radius: 8px; background: #1b1d21; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
#aviso-cookies button:focus-visible { outline: 3px solid #4c8dff; outline-offset: 2px; }
</style><p>Usamos cookies de otras empresas para lo que cuenta la <a>política de cookies</a>. Tú decides si se guardan.</p><div><button type="button">Rechazar</button><button type="button">Aceptar</button></div>`;
    caja.querySelector("a").href = politica;
    const [no, vale] = caja.querySelectorAll("button"); // los dos iguales: rechazar no puede costar más que aceptar
    const elegir = (acepta) => {
      guardar(acepta);
      caja.remove();
      if (acepta) cargar();
      else if (antes) location.reload(); // lo que ya se había cargado solo se quita empezando de nuevo
    };
    no.onclick = () => elegir(false);
    vale.onclick = () => elegir(true);
    document.body.append(caja);
  };

  addEventListener("click", (e) => {
    if (!e.target.closest?.('a[href="#cookies"]')) return;
    e.preventDefault();
    preguntar();
  });
  const empezar = () => {
    for (const x of document.querySelectorAll("iframe[data-permiso][data-src]")) x.hidden = true;
    const acepta = leer();
    if (acepta) cargar();
    else if (acepta === undefined) preguntar();
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", empezar);
  else empezar();
})();
