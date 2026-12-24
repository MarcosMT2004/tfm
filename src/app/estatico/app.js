// Lo único que corre en el navegador: el progreso en directo de una tarea, los botones y las animaciones.
// Se carga en la cabecera, antes de pintar, para que el logo y el paso entre pantallas empiecen a tiempo.
const QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;

// La entrada del logo se ve una vez por sesión, no en cada pantalla.
if (!sessionStorage.getItem("entrada")) {
  sessionStorage.setItem("entrada", "1");
  document.documentElement.classList.add("entrada");
  setTimeout(() => document.documentElement.classList.remove("entrada"), 1300);
}

// Al ir de la lista a la ficha de una web (o volver), su nombre viaja hasta el título.
const nombreEnLista = (url) => document.querySelector(`:is(.web, .tarjeta-enlace)[href="${new URL(url).pathname}"] .web-nombre`);
function marcarNombre(url) {
  const n = url && nombreEnLista(url);
  if (!n) return;
  n.style.viewTransitionName = "titulo-web";
  setTimeout(() => (n.style.viewTransitionName = ""), 800);
}
addEventListener("pageswap", (e) => e.viewTransition && marcarNombre(e.activation?.entry?.url));
addEventListener("pagereveal", (e) => e.viewTransition && marcarNombre(window.navigation?.activation?.from?.url));

// Si una pantalla tarda en llegar (hay que leer GitHub), se nota que está cargando.
let espera;
// Pantalla de espera (22-12): al pulsar un botón que tarda, el logo en grande y qué se está haciendo. Los
// formularios pueden traer su frase (data-espera); si no, sale de a dónde se mandan.
const FRASES = [
  [/\/ramas$/, "Borrando las ramas viejas"], [/\/guardian$/, "Preparando la actualización"], [/^\/(actualizar|sin-internet)$/, "Leyendo GitHub"],
  [/\/reglas$|\/arreglo-css$|\/arreglar\//, "Preparando la propuesta"], [/\/propuesta\/\d+\/aceptar$/, "Aceptando la propuesta"], [/\/aprobar\//, "Publicando el cambio"], [/\/deshacer$/, "Deshaciendo el cambio"],
  [/\/token$/, "Comprobando el token"], [/\/borrar$/, "Borrando"], [/\/convertir$/, "Creando su web"],
];
function pantallaDeEspera(frase) {
  if (document.querySelector(".espera")) return;
  const d = document.createElement("div");
  d.className = "espera";
  d.setAttribute("role", "status");
  const logo = document.querySelector(".marca svg")?.cloneNode(true);
  if (logo) {
    // dos ecos del arco salen de él, como un radar
    const cuerpo = logo.querySelector(".cuerpo");
    for (const n of [1, 2]) { const eco = cuerpo.cloneNode(); eco.setAttribute("class", `eco eco-${n}`); logo.prepend(eco); }
    d.append(logo);
  }
  const p = document.createElement("p"), nota = document.createElement("small");
  p.textContent = frase.replace(/…$/, "") + "…";
  d.append(p, nota);
  document.body.append(d);
  document.documentElement.classList.add("con-espera");
  setTimeout(() => (nota.textContent = "Sigue en marcha. No hace falta que pulses nada."), 5000);
}
const cargando = (frase, ms = 300) => {
  clearTimeout(espera);
  espera = setTimeout(() => {
    document.documentElement.classList.add("cargando");
    document.querySelector("main")?.setAttribute("aria-busy", "true");
    if (frase) pantallaDeEspera(frase);
    else espera = setTimeout(() => pantallaDeEspera("Abriendo la pantalla"), 1500); // un enlace casi siempre es rápido
  }, ms);
};
addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || a.target || a.hasAttribute("download") || a.origin !== location.origin || a.href.split("#")[0] === location.href.split("#")[0]) return;
  cargando();
});
const descarga = (b) => !!b && ("descarga" in b.dataset || "descarga" in (b.form?.dataset ?? {})); // baja un archivo: la pantalla se queda como está
addEventListener("submit", (e) => !e.defaultPrevented && !descarga(e.submitter) && cargando(e.target.dataset.espera || (FRASES.find(([r]) => r.test(new URL(e.target.action).pathname)) ?? [, "Trabajando en ello"])[1]));

// Onda al pulsar, desde el punto exacto.
addEventListener("pointerdown", (e) => {
  const el = e.target.closest?.(".boton, .web, .tarjeta-enlace, .herramienta, .opcion");
  if (!el || QUIETO || e.button !== 0) return;
  const r = el.getBoundingClientRect();
  const radio = Math.hypot(r.width, r.height);
  const o = document.createElement("i");
  o.className = "onda";
  o.style.cssText = `width:${radio * 2}px;height:${radio * 2}px;left:${e.clientX - r.left - radio}px;top:${e.clientY - r.top - radio}px`;
  el.append(o);
  setTimeout(() => o.remove(), 650);
});

// El logo está vivo: la pupila mira hacia el ratón sin salirse del arco, parpadea de vez en cuando y,
// si no se mueve nada, mira a su alrededor. Los números son unidades del dibujo (icono.svg mide 618).
const mirar = (dx, dy) => {
  const svg = document.querySelector(".marca svg");
  if (!svg) return;
  svg.style.setProperty("--x", Math.round(dx * (dx < 0 ? 45 : 18)));
  svg.style.setProperty("--y", Math.round(dy * (dy > 0 ? 55 : 25)));
};
if (!QUIETO) {
  let quieto;
  addEventListener("pointermove", (e) => {
    const r = document.querySelector(".marca svg")?.getBoundingClientRect();
    if (!r) return;
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1, fuerza = Math.min(1, d / 60);
    mirar((dx / d) * fuerza, (dy / d) * fuerza);
    clearTimeout(quieto);
    quieto = setTimeout(curiosear, 4000);
  }, { passive: true });
  // sin ratón (o en el móvil), de vez en cuando echa un vistazo a un sitio cualquiera y vuelve
  const curiosear = () => {
    mirar(Math.random() * 2 - 1, Math.random() * 2 - 1);
    setTimeout(() => mirar(0, 0), 1400);
    quieto = setTimeout(curiosear, 5000 + Math.random() * 5000);
  };
  quieto = setTimeout(curiosear, 4000);
  const parpadear = () => {
    document.documentElement.classList.add("parpadeo");
    setTimeout(() => document.documentElement.classList.remove("parpadeo"), 140);
    setTimeout(parpadear, 3000 + Math.random() * 5000);
  };
  setTimeout(parpadear, 2500);
}

// un enlace a algo que está plegado (la ficha de un cliente) lo abre
function abrirElDelEnlace() {
  const e = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (e?.matches?.("details:not([open])")) {
    e.open = true;
    e.scrollIntoView();
  }
}
// en el móvil las pestañas no caben: se corre la tira hasta la que está abierta
document.addEventListener("DOMContentLoaded", () => {
  const abierta = document.querySelector(".pestanas [aria-current]");
  if (abierta) abierta.parentElement.scrollLeft = abierta.offsetLeft - (abierta.parentElement.clientWidth - abierta.offsetWidth) / 2;
});
window.addEventListener("hashchange", abrirElDelEnlace);
document.addEventListener("DOMContentLoaded", abrirElDelEnlace);

document.addEventListener("DOMContentLoaded", () => {
  const consola = document.querySelector("[data-tarea]");
  if (consola) {
    const id = consola.dataset.tarea;
    const pasos = document.querySelectorAll(".pasos li");
    const estado = document.querySelector("[data-estado-tarea]");
    const fuente = new EventSource(`/tarea/${id}/directo`);
    const abajo = () => consola.scrollHeight - consola.scrollTop - consola.clientHeight < 40;
    fuente.addEventListener("linea", (e) => {
      const seguir = abajo();
      const d = document.createElement("div");
      d.textContent = e.data;
      if (e.data.startsWith("== ")) {
        d.className = "titulo-paso";
        const n = [...pasos].findIndex((p) => p.dataset.titulo === e.data.slice(3));
        // los programas también escriben «== …» para sus partes: solo cuentan los títulos de los pasos
        if (n >= 0) pasos.forEach((p, i) => (p.dataset.estado = i < n ? "hecho" : i === n ? "ahora" : "pendiente"));
      }
      consola.appendChild(d);
      const ultima = document.querySelector("[data-ultima]");
      if (ultima && e.data.trim() && !e.data.startsWith("== ")) ultima.textContent = e.data.trim();
      if (seguir) consola.scrollTop = consola.scrollHeight;
    });
    fuente.addEventListener("fin", (e) => {
      fuente.close();
      // si ha salido bien y hay algo que ver, se abre solo (con «replace», «Atrás» no vuelve a la espera)
      if (e.data === "bien" && consola.dataset.alAcabar) location.replace(consola.dataset.alAcabar);
      else location.reload();
    });
  }
  // «Probar un cambio»: al elegir otro campo, se pone su valor de hoy para editarlo
  const campo = document.querySelector("select#campo");
  const valor = document.querySelector("textarea#valor");
  if (campo && valor) campo.addEventListener("change", () => (valor.value = campo.selectedOptions[0]?.dataset.valor ?? ""));
  // «Aviso con fechas»: la muestra cambia con el color y el texto que se eligen (la letra, como en aviso.js)
  const muestra = document.getElementById("muestra");
  if (muestra) {
    const color = document.querySelector("[data-muestra]");
    const texto = document.querySelector("[data-texto-muestra]");
    const pintar = () => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.value.slice(i, i + 2), 16));
      muestra.style.setProperty("--aviso-color", color.value);
      muestra.style.setProperty("--aviso-letra", (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111" : "#fff");
      muestra.querySelector("figcaption span").textContent = texto.value;
    };
    color.addEventListener("input", pintar);
    texto.addEventListener("input", pintar);
    pintar();
  }
  // las cifras grandes suben hasta su número
  if (!QUIETO)
    for (const b of document.querySelectorAll(".cifra b")) {
      const fin = Number(b.textContent);
      if (!/^\d+$/.test(b.textContent) || fin < 2) continue;
      const t0 = performance.now();
      const paso = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / 800));
        b.textContent = Math.round(fin * (1 - (1 - k) ** 3));
        if (k < 1) requestAnimationFrame(paso);
      };
      b.textContent = 0;
      requestAnimationFrame(paso);
      setTimeout(() => (b.textContent = fin), 1200); // por si la pestaña está oculta y no hay fotogramas
    }
  // al enviar un formulario, el botón enseña que está trabajando y no se puede pulsar dos veces
  // (se escucha en la página entera: los formularios que llegan al ponerse al día también cuentan)
  document.addEventListener("submit", (e) => {
    const f = e.target;
    const b = e.submitter ?? f.querySelector("button[type=submit]"); // el que se ha pulsado, si hay varios
    if (descarga(b)) return;
    if (b?.ariaBusy === "true") return e.preventDefault();
    if (b) {
      b.ariaBusy = "true";
      document.documentElement.classList.add("trabajando");
      if (f.dataset.espera) b.setAttribute("aria-label", f.dataset.espera);
    }
    if (f.getAttribute("action") === "/actualizar") sessionStorage.setItem("actualizado", "1");
  });
  if (sessionStorage.getItem("actualizado")) {
    sessionStorage.removeItem("actualizado");
    if (!document.querySelector(".error, .estado-error")) aviso("Actualizado");
  }
});

// al volver con «atrás», el navegador puede enseñar la página tal como quedó: se quitan los botones trabajando
addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  clearTimeout(espera);
  document.documentElement.classList.remove("trabajando", "cargando", "con-espera");
  document.querySelector(".espera")?.remove();
  document.querySelectorAll("[aria-busy]").forEach((b) => b.removeAttribute("aria-busy"));
});

/** Mensaje corto abajo que se va solo. */
function aviso(texto) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  document.body.append(d);
  d.textContent = texto;
  // se va a los 2,4 s, pero el tiempo se para con el ratón encima o con la pestaña oculta (si no, no da tiempo a leerlo)
  let queda = 2400, desde = Date.now(), reloj;
  const seguir = () => { desde = Date.now(); reloj = setTimeout(irse, queda); };
  const parar = () => { clearTimeout(reloj); queda = Math.max(queda - (Date.now() - desde), 600); };
  const irse = () => { if (document.hidden || d.matches(":hover")) return; d.dataset.fuera = ""; setTimeout(() => d.remove(), 300); };
  d.addEventListener("mouseenter", parar);
  d.addEventListener("mouseleave", seguir);
  document.addEventListener("visibilitychange", () => (document.hidden ? parar() : seguir()));
  seguir();
}

// Mejora 7: la app mira GitHub sola cada minuto. Si hay cambios frenados, lo dice el título de la pestaña
// («(1) Mis webs»); si ha llegado algo nuevo desde que se abrió la pantalla, un aviso ofrece verlo.
(() => {
  const titulo = document.title;
  let firma;
  let avisado = false;
  let frenadosAntes;
  async function mirar() {
    try {
      const r = await fetch("/novedades", { headers: { Accept: "application/json" } });
      if (!r.ok) return;
      const n = await r.json();
      document.title = n.frenados ? `(${n.frenados}) ${titulo}` : titulo;
      // aviso del ordenador si hay más frenados que la última vez (y el permiso está dado)
      if (frenadosAntes !== undefined && n.frenados > frenadosAntes && "Notification" in window && Notification.permission === "granted")
        new Notification("Guardián: cambio frenado", { body: "El Guardián ha frenado un cambio de un cliente. La web sigue como estaba.", icon: "/estatico/icono.svg" }).onclick = () => { focus(); location.href = "/"; };
      frenadosAntes = n.frenados;
      if (firma === undefined) firma = n.firma;
      else if (n.firma !== firma && !avisado) {
        avisado = true;
        avisoNovedad();
      }
    } catch {
      /* sin conexión: se vuelve a intentar en el siguiente minuto */
    }
  }
  function avisoNovedad() {
    const d = document.createElement("div");
    d.className = "toast toast-novedad";
    d.setAttribute("role", "status");
    d.innerHTML = '<span>Hay cambios nuevos en tus webs.</span> <button type="button" class="boton">Ver</button>';
    d.querySelector("button").addEventListener("click", () => location.reload());
    document.body.append(d);
  }
  addEventListener("puesta-al-dia", () => (firma = undefined, mirar())); // lo nuevo ya se ve: no hace falta avisar
  mirar();
  setInterval(mirar, 60 * 1000);
})();

// Ronda 5, mejora 8: los ejemplos rápidos de «Probar un cambio» rellenan el valor
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-ejemplo]");
  if (!b) return;
  const valor = document.getElementById("valor");
  if (!valor) return;
  valor.value = b.dataset.ejemplo;
  valor.focus();
});

// «Corregir el cambio»: devuelve a la casilla lo que hay publicado
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-como-estaba]");
  const casilla = b?.closest(".corregir-campo").querySelector("textarea, select");
  if (!casilla) return;
  casilla.value = b.dataset.comoEstaba;
  casilla.focus();
});

// Ronda 5, mejora 6: avisos del ordenador cuando se frena un cambio, aunque la pestaña esté detrás.
// Se pide permiso con un botón (nunca solo); /novedades se mira cada minuto (más arriba).
(() => {
  if (!("Notification" in window)) return;
  const ofrecer = () => {
    const sitio = document.querySelector("[data-avisos]");
    if (!sitio || Notification.permission !== "default") return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "boton boton-chico";
    b.textContent = "Avisarme si se frena algo";
    b.addEventListener("click", async () => {
      const r = await Notification.requestPermission();
      b.replaceWith(Object.assign(document.createElement("span"), { className: "nota", textContent: r === "granted" ? "Listo: te avisará aunque la pestaña esté detrás." : "Sin permiso: solo verás el aviso en la pestaña." }));
    });
    sitio.append(b);
  };
  addEventListener("DOMContentLoaded", ofrecer);
  addEventListener("puesta-al-dia", ofrecer);
})();

// Ronda 5, mejora 9: imprimir (o guardar en PDF) el informe del mes para el cliente
document.addEventListener("click", (e) => {
  if (e.target.closest?.("[data-imprimir]")) print();
});

// Ronda 5, mejora 12: la cabecera de la ficha se pega arriba dejando a la vista solo las pestañas
(() => {
  const ajustar = () => {
    const banda = document.querySelector(".banda:has(.pestanas)");
    const pestanas = banda?.querySelector(".pestanas");
    // en el móvil la barra del logo también se queda arriba: las pestañas van justo debajo
    const marca = document.querySelector(".marca");
    const arriba = marca && getComputedStyle(marca).position === "sticky" ? marca.offsetHeight : 0;
    if (banda && pestanas) banda.style.top = `${arriba + pestanas.offsetHeight - banda.offsetHeight}px`;
  };
  addEventListener("DOMContentLoaded", ajustar);
  addEventListener("puesta-al-dia", ajustar);
  addEventListener("resize", ajustar);
})();

// Ronda 5, mejora 15: las horas relativas («hace 4 min») siguen contando sin recargar (lo mismo que vista.ts)
setInterval(() => {
  for (const t of document.querySelectorAll("time[data-relativo]")) {
    const s = Math.round((Date.now() - Date.parse(t.dateTime)) / 1000);
    if (s >= 86400 * 7) continue; // más viejo: se queda la fecha
    const d = Math.round(s / 86400);
    t.textContent = s < 60 ? "ahora mismo" : s < 3600 ? `hace ${Math.round(s / 60)} min` : s < 86400 ? `hace ${Math.round(s / 3600)} h` : `hace ${d} ${d === 1 ? "día" : "días"}`;
  }
}, 60 * 1000);

// Vista previa que se rehace al cambiar el formulario (carta para imprimir). Cambiar de lista cambia también los
// campos, así que ahí se recarga la pantalla.
{
  let espera;
  addEventListener("input", (e) => {
    const f = e.target.closest?.("form[data-vista]");
    if (!f) return;
    if ("recarga" in e.target.dataset) return f.submit();
    clearTimeout(espera);
    espera = setTimeout(() => {
      const url = `${f.dataset.vista}?${new URLSearchParams(new FormData(f))}`;
      for (const i of document.querySelectorAll(".hoja-previa iframe")) i.contentWindow.location.replace(url); // sin llenar el botón «atrás»
    }, 350);
  });
}

// Lo que cambia solo mientras se mira (una propuesta que GitHub está probando): se vuelve a leer cada pocos segundos y
// solo se toca la pantalla si algo es distinto. Lo que la persona haya desmarcado se respeta.
{
  /** Vuelve a leer esta pantalla y, si algo es distinto, lo cambia. */
  const releer = async (sigueValiendo = () => true) => {
    const r = await fetch(location.pathname + location.search).then((x) => (x.ok ? x.text() : "")).catch(() => "");
    const pagina = new DOMParser().parseFromString(r, "text/html");
    const main = document.querySelector("main"), nuevo = pagina.querySelector("main");
    // sin las horas ni el botón de los avisos, que lo pone el navegador: no son novedades
    const sinHora = (m) => [...m.querySelectorAll("[data-avisos]")].reduce((t, x) => (x.textContent ? t.replace(x.textContent, "") : t), m.textContent).replace(/hace \d+ \w+|ahora mismo/g, "").replace(/\s+/g, " ");
    if (!nuevo || !sigueValiendo() || sinHora(nuevo) === sinHora(main)) return;
    const quitadas = [...main.querySelectorAll("input[type=checkbox]:not(:checked, :disabled)")].map((c) => c.name);
    const abiertos = [...main.querySelectorAll("details[id][open]")].map((d) => d.id);
    main.replaceChildren(...nuevo.childNodes);
    for (const id of abiertos) main.querySelector(`#${CSS.escape(id)}`)?.setAttribute("open", "");
    for (const c of main.querySelectorAll("input[type=checkbox]")) if (quitadas.includes(c.name)) c.checked = false;
    // el menú también dice cómo está cada web
    for (const q of [".menu", ".lateral-webs"]) document.querySelector(q)?.replaceChildren(...(pagina.querySelector(q)?.childNodes ?? []));
    dispatchEvent(new Event("puesta-al-dia")); // lo que se prepara al abrir una pantalla se prepara otra vez
  };
  const alDia = async () => {
    const viejo = document.querySelector("[data-al-dia]");
    if (!viejo) return;
    if (!document.hidden && !document.querySelector("[aria-busy=true]")) await releer();
    setTimeout(alDia, viejo.dataset.alDia * 1000);
  };
  // Las pantallas que dicen cómo están las webs salen al momento con lo guardado, y GitHub contesta después. Se miran
  // otra vez a los 2 segundos: si no, se podía ver «Todo en orden» con un cambio recién frenado. Si ya se está usando, no se toca.
  let usando = false;
  for (const que of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(que, () => (usando = true), { passive: true, once: true });
  if (/^\/(pendiente|web\/[\w-]+)?$/.test(location.pathname))
    setTimeout(() => !usando && !document.hidden && releer(() => !usando), 2000);
  addEventListener("DOMContentLoaded", () => setTimeout(alDia, (document.querySelector("[data-al-dia]")?.dataset.alDia ?? 0) * 1000));
}

// Un trozo de pantalla que tarda (preguntar a GitHub por cada repositorio): la pantalla sale ya y esto llega después.
addEventListener("DOMContentLoaded", async () => {
  const sitio = document.querySelector("[data-cargar]");
  if (sitio) sitio.innerHTML = await fetch(sitio.dataset.cargar).then((r) => (r.ok ? r.text() : "")).catch(() => "");
});

// Cronómetro de la prueba con usuarios: cuenta desde la hora que guardó la app, así aguanta una recarga.
setInterval(() => {
  const c = document.querySelector(".cronometro");
  if (!c) return;
  const s = Math.max(0, Math.round((Date.now() - Date.parse(c.dataset.desde)) / 1000));
  c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  c.classList.toggle("toca-pista", s >= 180);
}, 500);

// Al empezar una tarea, la persona ve la app desde la portada, en su pestaña: todas empiezan en el mismo sitio.
addEventListener("submit", (e) => e.target.matches("[data-abre-app]") && open("/", "persona"));

// «Enséñalo»: cada botón rellena el panel del bar con lo que haría un cliente
addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-poner]");
  if (!b) return;
  const f = b.closest("form");
  for (const [k, v] of Object.entries(JSON.parse(b.dataset.poner))) {
    const c = f.elements[k];
    c.classList.toggle("recien", v !== (c.defaultValue ?? [...c.options].find((o) => o.defaultSelected)?.value)); // un desplegable no tiene defaultValue
    c.value = v;
  }
  f.presentacion?.dispatchEvent(new Event("input", { bubbles: true })); // rehace la vista previa
});

// Un nombre que hay que llevar a otra página (los datos del correo): se copia al pulsarlo
addEventListener("click", async (e) => {
  const b = e.target.closest?.("[data-copiar]");
  if (!b) return;
  const dice = b.querySelector("span");
  const bien = await navigator.clipboard.writeText(b.dataset.copiar).then(() => true, () => false);
  if (!bien) getSelection().selectAllChildren(b.querySelector("code")); // sin permiso para copiar: queda marcado
  b.classList.toggle("copiado", bien);
  dice.textContent = bien ? "Copiado" : "Cópialo con Ctrl+C";
  setTimeout(() => (b.classList.remove("copiado"), (dice.textContent = "Copiar")), 1800);
});

// «Lo que falta del cliente»: copia el mensaje y luego apunta que se ha pedido hoy
addEventListener("submit", async (e) => {
  if (!("copia" in e.target.dataset) || e.target.dataset.copiado) return;
  e.preventDefault();
  const t = e.target.querySelector("textarea");
  await navigator.clipboard.writeText(t.value).catch(() => (t.select(), document.execCommand("copy")));
  e.target.dataset.copiado = "si";
  e.target.querySelector("button").textContent = "Copiado: pégalo en tu mensaje";
  setTimeout(() => e.target.submit(), 1200);
});

// «Así quedaría tu web»: las fotos se reducen aquí, en el navegador, y se mandan de una en una a la app
{
  const RUTA = "/herramientas/maqueta/foto";
  const pintar = (f) => {
    const ids = f.fotos.value.split(",").filter(Boolean);
    f.querySelector(".fotos-maqueta").replaceChildren(...ids.map((id) => {
      const li = document.createElement("li"), b = document.createElement("button"), img = new Image();
      b.type = "button";
      b.dataset.foto = id;
      b.setAttribute("aria-label", "Quitar esta foto");
      img.src = `${RUTA}/${id}.jpg`;
      img.alt = "";
      b.append(img);
      li.append(b);
      return li;
    }));
    f.fotos.dispatchEvent(new Event("input", { bubbles: true })); // rehace la vista previa
  };
  /** Una foto de móvil pesa 5 MB; para la portada sobran 1.600 píxeles de lado y para las demás, 1.000. */
  const reducir = async (archivo, lado) => {
    const foto = await createImageBitmap(archivo, { imageOrientation: "from-image" });
    const escala = Math.min(1, lado / Math.max(foto.width, foto.height));
    const c = document.createElement("canvas");
    c.width = Math.round(foto.width * escala);
    c.height = Math.round(foto.height * escala);
    c.getContext("2d").drawImage(foto, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  };
  const subir = async (f, archivos) => {
    const caja = f.querySelector(".soltar"), texto = caja.querySelector("span"), antes = texto.textContent;
    let mal = 0;
    caja.ariaBusy = "true";
    for (const [n, a] of archivos.entries()) {
      if (f.fotos.value.split(",").filter(Boolean).length >= 6) break;
      texto.textContent = `Preparando la foto ${n + 1} de ${archivos.length}…`;
      try {
        const r = await fetch(RUTA, { method: "POST", body: new URLSearchParams({ foto: await reducir(a, f.fotos.value ? 1000 : 1600) }) });
        const { id } = await r.json();
        if (!id) throw new Error();
        const ids = f.fotos.value.split(",").filter(Boolean);
        if (!ids.includes(id)) f.fotos.value = [...ids, id].join(",");
      } catch {
        mal++; // las HEIC del iPhone no las abre el navegador
      }
    }
    caja.ariaBusy = null;
    texto.textContent = mal ? `${mal === 1 ? "Una foto no se puede abrir" : `${mal} fotos no se pueden abrir`}. Prueba en JPG o PNG.` : antes;
    pintar(f);
  };
  addEventListener("change", (e) => {
    const f = e.target.closest?.("form[data-maqueta]");
    if (!f) return;
    if (e.target.type === "file") {
      subir(f, [...e.target.files]);
      e.target.value = ""; // para poder elegir otra vez la misma
    } else if (e.target.name === "sector") {
      // cada sector trae el estilo y el color que mejor le van; luego se cambian
      const { estilo, color } = e.target.selectedOptions[0].dataset;
      f.estilo.value = estilo;
      f.color.value = color;
      f.color.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-foto]");
    if (!b) return;
    const f = b.closest("form");
    f.fotos.value = f.fotos.value.split(",").filter((id) => id !== b.dataset.foto).join(",");
    pintar(f);
  });
  for (const que of ["dragover", "drop"])
    addEventListener(que, (e) => {
      const f = e.target.closest?.("form[data-maqueta]");
      if (!f) return;
      e.preventDefault();
      if (que === "drop") subir(f, [...e.dataTransfer.files].filter((a) => a.type.startsWith("image/")));
    });
}

// «Cargar un Excel»: el archivo que se suelta o se elige se manda entero a la app, que es quien lo lee
{
  const mandar = async (f, archivo) => {
    const caja = f.querySelector(".soltar"), texto = caja.querySelector("span");
    const maximo = Number(f.dataset.maximo ?? 8);
    if (archivo.size > maximo * 1048576) return void (texto.textContent = `Pesa más de ${maximo} MB. Quítale las fotos y vuelve a probar.`);
    caja.ariaBusy = "true";
    texto.textContent = archivo.name;
    f.archivo.value = await new Promise((ok) => {
      const r = new FileReader();
      r.onload = () => ok(r.result.split(",")[1] ?? "");
      r.readAsDataURL(archivo);
    });
    if (f.tabla) f.tabla.required = false;
    f.requestSubmit();
  };
  const deHoja = (e) => e.target.closest?.("form[data-hoja]");
  addEventListener("change", (e) => deHoja(e) && e.target.type === "file" && e.target.files[0] && mandar(deHoja(e), e.target.files[0]));
  for (const que of ["dragover", "drop"])
    addEventListener(que, (e) => {
      const f = deHoja(e);
      if (!f || !e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      if (que === "drop" && e.dataTransfer.files[0]) mandar(f, e.dataTransfer.files[0]);
    });
  // al marcar una fila o cambiar una columna, se vuelve a comparar sin moverse del sitio
  addEventListener("change", async (e) => {
    const f = e.target.closest?.("form[data-revisar]");
    if (!f || !e.target.matches("select, input[type=checkbox]") || /^c\d/.test(e.target.name)) return;
    const nombre = e.target.name, main = document.querySelector("main"), hoja = f.querySelector(".hoja");
    const [x, y] = [hoja?.scrollLeft ?? 0, hoja?.scrollTop ?? 0];
    main.ariaBusy = "true";
    try {
      const r = await fetch(f.action, { method: "POST", body: new URLSearchParams(new FormData(f)) });
      const nuevo = new DOMParser().parseFromString(await r.text(), "text/html").querySelector("main");
      main.replaceChildren(...nuevo.childNodes);
      main.querySelector(".hoja")?.scrollTo(x, y);
      main.querySelector(`[data-revisar] [name="${nombre}"]`)?.focus({ preventScroll: true });
    } finally {
      main.ariaBusy = null;
    }
  });
}

// Reglas del panel: la casilla de la fila marca o quita todos sus campos; con unos sí y otros no, queda a medias.
addEventListener("change", (e) => {
  const fila = e.target.closest?.(".tipos-regla > li");
  if (!fila) return;
  const todas = fila.querySelector("[data-todas]"), campos = [...fila.querySelectorAll("li input")];
  if (e.target === todas) for (const c of campos) c.checked = todas.checked;
  const si = campos.filter((c) => c.checked).length;
  todas.checked = si > 0;
  todas.indeterminate = si > 0 && si < campos.length;
  const b = fila.closest("form")?.querySelector("[data-proponer]");
  if (!b) return;
  const n = [...b.form.querySelectorAll("input[name]:checked")].reduce((s, c) => s + c.value.split(",").length, 0);
  b.textContent = n === 1 ? "Proponer la regla marcada" : n ? `Proponer las ${n} reglas marcadas` : "Marca alguna regla";
  b.disabled = !n;
});

// «Buscar y cambiar»: al escribir lo nuevo se ve cómo queda cada texto. Lo calcula la app, no el navegador, para
// que lo que se enseña sea justo lo que se propone; aquí solo se cambia el resultado y se respeta lo desmarcado.
{
  let espera, turno = 0;
  const alDia = () => {
    const b = document.querySelector('[data-buscar] [form="cambiar"]'), f = document.getElementById("cambiar");
    if (b && f) b.disabled = !f.nuevo.value.trim() || !f.querySelector("input[type=checkbox]:checked");
    for (const s of document.querySelectorAll(".encontrados")) {
      const m = s.querySelector("[data-marcar]");
      if (m) m.textContent = s.querySelector("input:checked") ? "Quitar la marca a todos" : "Marcar todos";
    }
  };
  addEventListener("input", (e) => {
    const f = e.target.closest?.("form[data-buscar]");
    if (!f || !document.getElementById("cambiar") || e.target.name === "q") return;
    clearTimeout(espera);
    const mio = ++turno;
    espera = setTimeout(async () => {
      const url = `${f.getAttribute("action")}?${new URLSearchParams(new FormData(f))}`;
      const pagina = new DOMParser().parseFromString(await (await fetch(url)).text(), "text/html");
      if (mio !== turno) return; // ya se ha escrito otra letra
      const sinMarcar = new Set([...document.querySelectorAll("#cambiar input[type=checkbox]:not(:checked, :disabled)")].map((c) => c.name));
      const puestas = new Set([...document.querySelectorAll("#cambiar input[type=checkbox]:checked")].map((c) => c.name));
      document.getElementById("resultado").replaceChildren(...pagina.getElementById("resultado").childNodes);
      for (const c of document.querySelectorAll("#cambiar input[type=checkbox]:not(:disabled)")) c.checked = puestas.has(c.name) || (c.checked && !sinMarcar.has(c.name));
      history.replaceState(history.state, "", url);
      alDia();
    }, 250);
  });
  addEventListener("change", (e) => e.target.closest?.("#cambiar") && alDia());
  addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-marcar]");
    if (!b) return;
    const todas = [...b.closest(".encontrados").querySelectorAll("input[type=checkbox]:not(:disabled)")];
    const poner = !todas.some((c) => c.checked);
    for (const c of todas) c.checked = poner;
    alDia();
  });
}

// «Herramientas»: encontrar una por lo que se quiere hacer, y las que más se usan arriba (se cuenta en este navegador)
{
  const USO = "herramientas-usadas";
  let uso = {};
  try { uso = JSON.parse(localStorage.getItem(USO)) ?? {}; } catch { /* guardado a medias: se empieza de cero */ }
  const esta = location.pathname.match(/^\/herramientas\/([\w-]+)$/)?.[1];
  if (esta && !document.referrer.endsWith(location.pathname)) localStorage.setItem(USO, JSON.stringify({ ...uso, [esta]: (uso[esta] ?? 0) + 1 }));
  const normal = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  addEventListener("DOMContentLoaded", () => {
    const caja = document.querySelector("[data-encontrar]");
    if (!caja) return;
    caja.hidden = false;
    const campo = caja.querySelector("input"), todas = [...document.querySelectorAll(".herramientas > li")];
    const mas = todas.map((li) => li.querySelector("a")).filter((a) => uso[a.pathname.split("/").pop()] > 1).sort((a, b) => uso[b.pathname.split("/").pop()] - uso[a.pathname.split("/").pop()]).slice(0, 4);
    caja.querySelector("nav").replaceChildren(...mas.map((a) => Object.assign(document.createElement("a"), { href: a.href, textContent: a.querySelector("h3").textContent })));
    campo.addEventListener("input", () => {
      const palabras = normal(campo.value).split(/\s+/).filter(Boolean);
      document.documentElement.classList.toggle("encontrando", palabras.length > 0);
      for (const li of todas) li.hidden = !palabras.every((p) => normal(li.dataset.palabras).includes(p));
      for (const s of document.querySelectorAll(".fase-herramientas")) s.hidden = !s.querySelector("li:not([hidden])");
      document.querySelector(".nada-encontrado").hidden = todas.some((li) => !li.hidden);
    });
    // Intro abre la primera; «/» lleva al buscador, como en casi todas las webs
    campo.addEventListener("keydown", (e) => e.key === "Enter" && campo.value.trim() && todas.find((li) => !li.hidden)?.querySelector("a").click());
    addEventListener("keydown", (e) => e.key === "/" && !e.target.closest("input, textarea, select") && (e.preventDefault(), campo.focus()));
  });
}
