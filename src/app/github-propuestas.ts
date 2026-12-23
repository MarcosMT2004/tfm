// Escribir en GitHub. La app no cambia nunca una web directamente: deja los cambios en una rama nueva y abre una pull
// request. Marcos la mira en GitHub y decide si la acepta. Hace falta un token con permiso para «Contents», «Pull
// requests» y «Workflows» de escritura (Workflows hace falta para cambiar .github/workflows).
import { enviar, ErrorGitHub, olvidarLoLeido, pedir, pedirConCache } from "./github-conexion.js";
import { entradasDelArbol } from "./instalar.js";

/**
 * Lanza un flujo de GitHub Actions de una web (segunda tanda, mejora 5: «Deshacer» desde la app). No cambia
 * nada por sí mismo: el flujo hace el trabajo y deja su historia en GitHub. Hace falta permiso «Actions».
 */
export async function lanzarFlujo(repo: string, flujo: string, rama: string, entradas: Record<string, string> = {}): Promise<void> {
  await enviar(`/repos/${repo}/actions/workflows/${flujo}/dispatches`, "POST", { ref: rama, inputs: entradas });
  olvidarLoLeido(repo); // el historial cambia: que se vuelva a leer
}

/** Ronda 5, mejora 10: ramas que dejó la app («guardian-…») cuya pull request ya se cerró o aceptó. */
export async function ramasViejas(repo: string): Promise<string[]> {
  const dueno = repo.split("/")[0];
  const ramas = ((await pedirConCache(`/repos/${repo}/branches?per_page=100`, 300)) as any[]).map((b) => b.name as string).filter((n) => /^guardian-[\w-]+$/.test(n));
  // se pregunta por todas a la vez: una detrás de otra se notaba al esperar
  const cerrada = await Promise.all(ramas.map(async (rama) => {
    const prs = (await pedirConCache(`/repos/${repo}/pulls?head=${dueno}:${rama}&state=all`, 300)) as any[];
    return prs.length > 0 && prs.every((p) => p.state === "closed");
  }));
  return ramas.filter((_, i) => cerrada[i]);
}

/** Borra esas ramas (la app nunca toca otras). Devuelve las borradas. */
export async function borrarRamasViejas(repo: string): Promise<string[]> {
  const viejas = await ramasViejas(repo);
  for (const rama of viejas) await enviar(`/repos/${repo}/git/refs/heads/${rama}`, "DELETE");
  olvidarLoLeido(repo);
  return viejas;
}

const esTexto = (b: Buffer) => !b.includes(0) && Buffer.from(b.toString("utf-8"), "utf-8").equals(b);

/**
 * Deja `archivos` en una rama nueva de `repo` (a partir de main) y abre una pull request.
 * `renovar` es una carpeta que se sustituye entera (se borra lo que ya no venga). Devuelve su dirección.
 */
export async function abrirPullRequest(
  repo: string,
  o: { rama: string; titulo: string; cuerpo: string; archivos: Map<string, Buffer>; renovar?: string; base?: string; borrar?: string[] },
): Promise<string> {
  const destino = o.base ?? "main"; // los arreglos del contenido van a la rama del cliente («contenido»)
  const base = (await pedir(`/repos/${repo}/git/ref/heads/${destino}`)).object.sha as string;
  const commitBase = await pedir(`/repos/${repo}/git/commits/${base}`);
  const arbolBase = await pedir(`/repos/${repo}/git/trees/${commitBase.tree.sha}?recursive=1`);
  const remotos = (arbolBase.tree as any[]).filter((x) => x.type === "blob").map((x) => x.path as string);
  // solo se borra lo que sigue estando: GitHub no deja borrar dos veces
  const arbol: object[] = (o.borrar ?? []).filter((r) => remotos.includes(r)).map((r) => ({ path: r, mode: "100644", type: "blob", sha: null }));
  for (const e of entradasDelArbol(o.archivos, remotos, o.renovar ?? "\0")) {
    if (!e.datos) arbol.push({ path: e.path, mode: e.mode, type: e.type, sha: null });
    else if (esTexto(e.datos)) arbol.push({ path: e.path, mode: e.mode, type: e.type, content: e.datos.toString("utf-8") });
    else arbol.push({ path: e.path, mode: e.mode, type: e.type, sha: (await enviar(`/repos/${repo}/git/blobs`, "POST", { content: e.datos.toString("base64"), encoding: "base64" })).sha });
  }
  const nuevoArbol = await enviar(`/repos/${repo}/git/trees`, "POST", { base_tree: commitBase.tree.sha, tree: arbol });
  if (nuevoArbol.sha === commitBase.tree.sha) {
    // la web ya lo tiene (p. ej. la PR se aceptó en GitHub): lo guardado de antes ya no vale
    olvidarLoLeido(repo);
    throw new ErrorGitHub(200, "No hay nada que cambiar: la web ya tiene estos archivos");
  }
  const commit = await enviar(`/repos/${repo}/git/commits`, "POST", { message: o.titulo, tree: nuevoArbol.sha, parents: [base] });
  try {
    await enviar(`/repos/${repo}/git/refs`, "POST", { ref: `refs/heads/${o.rama}`, sha: commit.sha });
  } catch (e) {
    // la rama ya existía (una propuesta anterior sin aceptar): se pone al día
    if (!(e instanceof ErrorGitHub && e.estado === 422)) throw e;
    await enviar(`/repos/${repo}/git/refs/heads/${o.rama}`, "PATCH", { sha: commit.sha, force: true });
  }
  olvidarLoLeido(repo);
  try {
    return (await enviar(`/repos/${repo}/pulls`, "POST", { title: o.titulo, head: o.rama, base: destino, body: o.cuerpo })).html_url;
  } catch (e) {
    if (!(e instanceof ErrorGitHub && e.estado === 422)) throw e;
    const [dueno] = repo.split("/");
    const abiertas = await pedir(`/repos/${repo}/pulls?head=${dueno}:${o.rama}&state=open`);
    if (abiertas[0]) {
      // la propuesta de antes ya lleva lo nuevo: que su texto también lo diga
      await enviar(`/repos/${repo}/pulls/${abiertas[0].number}`, "PATCH", { title: o.titulo, body: o.cuerpo });
      return abiertas[0].html_url;
    }
    throw e;
  }
}

/** Ronda 6, mejora 6: las propuestas abiertas de Dependabot (actualizaciones ya probadas o por probar). */
export async function actualizacionesAbiertas(repo: string): Promise<{ numero: number; titulo: string; url: string; fecha: string }[]> {
  const prs = await pedirConCache(`/repos/${repo}/pulls?state=open&per_page=50`, 300);
  return (prs as any[]).filter((p) => p.user?.login === "dependabot[bot]").map((p) => ({ numero: p.number, titulo: p.title, url: p.html_url, fecha: p.created_at }));
}

/** La propuesta de esa rama que sigue abierta y lleva ya esta versión de la herramienta (la huella va en su texto). */
export async function propuestaAbierta(repo: string, rama: string, huella: string): Promise<string | undefined> {
  const prs = (await pedirConCache(`/repos/${repo}/pulls?state=open&per_page=50`, 60)) as any[];
  const pr = prs.find((p) => p.head?.ref === rama && String(p.body ?? "").includes(huella));
  if (!pr) return undefined;
  // si se aceptó otra propuesta que toca el mismo archivo, GitHub ya no deja aceptar esta: es como si no estuviera, y se
  // puede preparar otra vez sobre lo de ahora (abrirPullRequest pone al día la misma rama)
  const choca = await pedirConCache(`/repos/${repo}/pulls/${pr.number}`, 60).then((p: any) => p.mergeable === false, () => false);
  return choca ? undefined : pr.html_url;
}
