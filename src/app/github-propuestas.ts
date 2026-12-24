// Escribir en GitHub. La app no cambia nunca una web directamente: deja los cambios en una rama nueva y abre una pull
// request. Marcos la mira en la app (o en GitHub) y decide si la acepta. Hace falta un token con permiso para «Contents», «Pull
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

/** Una propuesta hecha por la app. `sha` es lo que lleva dentro: sirve para aceptar justo lo que se ha visto. */
export interface Propuesta {
  numero: number;
  titulo: string;
  cuerpo: string;
  rama: string;
  destino: string; // «main» (la web) o «contenido» (lo que edita el cliente)
  sha: string;
  url: string;
  fecha: string;
  /** Si se puede aceptar: «lista», «comprobando» (GitHub la está probando), «falla» (no pasa la prueba), «choca» (hay algo más nuevo) o ya cerrada. */
  como: "lista" | "comprobando" | "falla" | "choca" | "aceptada" | "descartada";
}

// Solo las que abre la app: rama «guardian-…» del mismo repositorio. En una web pública, cualquiera puede mandar una
// propuesta desde su copia con ese nombre de rama, y esa no se puede aceptar desde aquí.
const esDeLaApp = (repo: string, p: any) => /^guardian-[\w-]+$/.test(p.head?.ref) && p.head.repo?.full_name?.toLowerCase() === repo.toLowerCase();

const propuesta = (p: any, como: Propuesta["como"]): Propuesta => ({ numero: p.number, titulo: p.title, cuerpo: p.body ?? "", rama: p.head.ref, destino: p.base.ref, sha: p.head.sha, url: p.html_url, fecha: p.created_at, como });

/** Las que esperan a que se acepten en una web. */
export async function propuestasDeLaApp(repo: string): Promise<Pick<Propuesta, "numero" | "titulo" | "rama" | "fecha">[]> {
  const prs = (await pedirConCache(`/repos/${repo}/pulls?state=open&per_page=50`, 60)) as any[];
  return prs.filter((p) => esDeLaApp(repo, p)).map((p) => ({ numero: p.number, titulo: p.title, rama: p.head.ref, fecha: p.created_at }));
}

/** Una propuesta tal como está ahora mismo en GitHub (sin usar nada guardado). */
export async function leerPropuesta(repo: string, numero: number): Promise<Propuesta> {
  let p = await pedir(`/repos/${repo}/pulls/${numero}`);
  if (!esDeLaApp(repo, p)) throw new Error("Esa propuesta no la ha hecho la app: mírala en GitHub.");
  if (p.state === "closed") return propuesta(p, p.merged ? "aceptada" : "descartada");
  // recién hecha, GitHub tarda un momento en saber si choca con algo (mientras, «mergeable» viene vacío)
  for (let i = 0; i < 3 && p.mergeable === null; i++) {
    await new Promise((ok) => setTimeout(ok, 700));
    p = await pedir(`/repos/${repo}/pulls/${numero}`);
  }
  if (p.mergeable === false) return propuesta(p, "choca");
  // «Revisar mi cambio» prueba en GitHub cada propuesta para main. De cada flujo cuenta la última vez que pasó.
  const { workflow_runs } = await pedir(`/repos/${repo}/actions/runs?head_sha=${p.head.sha}&per_page=30`);
  const ultimas = (workflow_runs as any[]).filter((r, i, todas) => todas.findIndex((x) => x.workflow_id === r.workflow_id) === i);
  // si se cayó, se paró o ni arrancó, no está probada
  if (ultimas.some((r) => r.status === "completed" && !["success", "skipped", "neutral"].includes(r.conclusion))) return propuesta(p, "falla");
  // recién hecha, GitHub tarda unos segundos en empezar: sin esperar, salía «lista» sin que nadie la hubiera probado
  const porEmpezar = !ultimas.length && p.base.ref === "main" && Date.now() - Date.parse(p.updated_at) < 60_000;
  return propuesta(p, porEmpezar || ultimas.some((r) => r.status !== "completed") ? "comprobando" : "lista");
}

/** Los archivos que toca. GitHub los da de 100 en 100 (la copia del Guardián lleva más) y no pasa de 3.000. */
export async function archivosDePropuesta(repo: string, numero: number): Promise<string[]> {
  const salida: string[] = [];
  for (let pagina = 1; pagina <= 30; pagina++) {
    const trozo = (await pedir(`/repos/${repo}/pulls/${numero}/files?per_page=100&page=${pagina}`)) as any[];
    salida.push(...trozo.map((f) => f.filename as string));
    if (trozo.length < 100) break;
  }
  return salida;
}

const borrarRama = (repo: string, rama: string) => enviar(`/repos/${repo}/git/refs/heads/${rama}`, "DELETE").catch(() => undefined); // si no se deja, sale en «ramas viejas»

/** Lo mismo que el botón verde de GitHub. `sha` es lo que Marcos ha visto: si desde entonces ha cambiado, no se acepta. */
export async function aceptarPropuesta(repo: string, numero: number, sha: string): Promise<Propuesta> {
  const p = await leerPropuesta(repo, numero);
  if (p.como === "aceptada") return p;
  if (p.como === "descartada") throw new Error("Esa propuesta ya se descartó.");
  if (p.sha !== sha) throw new Error("La propuesta ha cambiado desde que la abriste. Mírala otra vez antes de aceptarla.");
  if (p.como === "choca") throw new Error("La web ha cambiado después y la propuesta ya no encaja. Descártala y prepárala otra vez.");
  if (p.como === "falla") throw new Error("No ha pasado la comprobación de GitHub, así que la app no la acepta.");
  const unir = (forma: "merge" | "squash") => enviar(`/repos/${repo}/pulls/${numero}/merge`, "PUT", { sha, merge_method: forma });
  await unir("merge").catch((e) => {
    if (e instanceof ErrorGitHub && e.estado === 405 && /not allowed/i.test(e.message)) return unir("squash"); // hay repositorios que solo admiten esta
    throw e;
  });
  await borrarRama(repo, p.rama);
  olvidarLoLeido(repo);
  return { ...p, como: "aceptada" };
}

/** Cierra una propuesta sin aceptarla. En GitHub queda su historia. */
export async function descartarPropuesta(repo: string, numero: number): Promise<Propuesta> {
  const p = await leerPropuesta(repo, numero);
  if (p.como === "aceptada") throw new Error("Esa propuesta ya se aceptó.");
  if (p.como !== "descartada") await enviar(`/repos/${repo}/pulls/${numero}`, "PATCH", { state: "closed" });
  await borrarRama(repo, p.rama);
  olvidarLoLeido(repo);
  return { ...p, como: "descartada" };
}
