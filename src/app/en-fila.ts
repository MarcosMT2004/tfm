// Hacer cosas largas de una en una (24-12, «Añadir las marcadas»): cada revisión abre navegadores y dos a la vez se
// estorbarían. La fila sigue aunque una no se pueda empezar.
export function crearFila<P extends { origen: string }, T>(empezar: (pedido: P) => T | undefined, alAcabar: (t: T, seguir: () => void) => void) {
  const esperan: P[] = [];
  let ahora: { pedido: P; tarea: T } | undefined;

  function siguiente() {
    ahora = undefined;
    const pedido = esperan.shift();
    if (!pedido) return;
    let tarea: T | undefined;
    try {
      tarea = empezar(pedido);
    } catch (e) {
      console.error(e); // p. ej. Windows tiene abierta la copia de antes: se salta, pero la app no se cierra por eso
    }
    if (!tarea) return siguiente();
    ahora = { pedido, tarea };
    alAcabar(tarea, siguiente);
  }

  return {
    esperan: esperan as readonly P[],
    /** Las pone detrás (las que ya están, no) y dice cuál se está haciendo. */
    poner(pedidos: P[]): T | undefined {
      const estan = new Set([...esperan, ...(ahora ? [ahora.pedido] : [])].map((x) => x.origen.toLowerCase()));
      esperan.push(...pedidos.filter((x) => !estan.has(x.origen.toLowerCase())));
      if (!ahora) siguiente();
      return ahora?.tarea;
    },
  };
}
