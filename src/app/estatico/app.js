// Lo único que corre en el navegador: el progreso en directo de una tarea y los botones de enviar.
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
        pasos.forEach((p, i) => (p.dataset.estado = i < n ? "hecho" : i === n ? "ahora" : "pendiente"));
      }
      consola.appendChild(d);
      if (seguir) consola.scrollTop = consola.scrollHeight;
    });
    fuente.addEventListener("fin", () => {
      fuente.close();
      location.reload();
    });
  }
  for (const f of document.querySelectorAll("form[data-espera]"))
    f.addEventListener("submit", () => {
      const b = f.querySelector("button[type=submit]");
      if (b) {
        b.disabled = true;
        b.textContent = f.dataset.espera;
      }
    });
});
