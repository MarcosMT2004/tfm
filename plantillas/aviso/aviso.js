// Aviso con fechas («Cerrado del 1 al 15 de agosto»). Lee aviso.json, que el cliente escribe en su panel, y lo
// enseña abajo de la página solo entre los dos días elegidos. No hay que acordarse de quitarlo.
// Sin cookies ni servicios de fuera. Lo puso el Guardián.
(function () {
  var COLOR = "#1f2937"; // color de la web (se elige al instalarlo)
  var script = document.currentScript;

  function hoy() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }

  function pintar(a) {
    var texto = String((a && a.texto) || "").trim();
    var dia = hoy();
    // las fechas son «2026-08-01»: se comparan como textos; las dos cuentan (el último día también se ve)
    if (!texto || (a.desde && dia < String(a.desde).slice(0, 10)) || (a.hasta && dia > String(a.hasta).slice(0, 10))) return;
    try {
      if (sessionStorage.getItem("aviso-cerrado") === texto) return;
    } catch (e) {}

    // texto blanco o negro, el que mejor se lea sobre el color
    var c = [1, 3, 5].map(function (i) { return parseInt(COLOR.substr(i, 2), 16); });
    var claro = (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 150;
    var letra = claro ? "#111" : "#fff";

    var caja = document.createElement("div");
    caja.setAttribute("role", "region");
    caja.setAttribute("aria-label", "Aviso");
    caja.id = "aviso-web";
    caja.style.cssText = "position:fixed;z-index:9999;left:16px;right:16px;bottom:16px;max-width:560px;margin:0 auto;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:14px 8px 14px 18px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.28);font:500 16px/1.45 system-ui,sans-serif;background:" + COLOR + ";color:" + letra;
    var p = document.createElement("p");
    p.style.cssText = "margin:0;flex:1;min-width:0;overflow-wrap:anywhere;color:inherit;font:inherit";
    p.textContent = texto; // como texto: si alguien pega código, no se ejecuta
    if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(a.enlace || "")) {
      var v = document.createElement("a");
      v.href = a.enlace;
      v.textContent = "Ver más";
      v.style.cssText = "color:inherit;font:inherit;text-decoration:underline;white-space:nowrap";
      p.appendChild(document.createTextNode(" "));
      p.appendChild(v);
    }
    var x = document.createElement("button");
    x.type = "button";
    x.setAttribute("aria-label", "Cerrar el aviso");
    x.textContent = "\u00d7";
    x.style.cssText = "flex:none;width:44px;height:44px;padding:0;border:0;background:none;color:inherit;font:400 26px/1 system-ui,sans-serif;cursor:pointer";
    x.onclick = function () {
      caja.remove();
      try {
        sessionStorage.setItem("aviso-cerrado", texto);
      } catch (e) {}
    };
    caja.appendChild(p);
    caja.appendChild(x);
    document.body.appendChild(caja);
  }

  // aviso.json está siempre junto a este archivo. Si falta o está mal, no sale nada y la web sigue igual.
  fetch(script.src.replace(/aviso\.js.*$/, "aviso.json"), { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (a) { if (a) pintar(a); })
    .catch(function () {});
})();
