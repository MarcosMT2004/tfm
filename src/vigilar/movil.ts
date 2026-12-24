// Mejora 9 de la ronda 6 (2026-12-16): el semáforo de todas las webs en el móvil.
//
// La app vive en el ordenador de Marcos; fuera de casa no la ve. Cada mañana, después de vigilar las webs,
// este programa deja el semáforo (verde, amarillo o rojo por web, con el porqué) en una issue fijada de un
// repositorio PRIVADO, que Marcos ve en la app de GitHub del móvil (y le llega como notificación).
//   - No en el repositorio tfm, que es público: diría qué clientes tienen problemas.
//   - Necesita un token (secreto GUARDIAN_TOKEN de tfm) que lea los repositorios de las webs y pueda escribir
//     issues en el privado (variable AVISOS_REPO). Sin el secreto, no hace nada.
//
//   npx tsx src/vigilar/movil.ts --webs vigilar.json --vigilancia vigilancia.json --repo dueño/privado [--enlace url]
import { readFileSync } from "node:fs";
import { semaforo, type Luz } from "../app/semaforo.js";
import type { Tono } from "../app/vista.js";
import type { Vigilancia, WebVigilada } from "./vigilar.js";
import { arg } from "../argumentos.js";

const LUZ: Record<Luz, string> = { rojo: "🔴", amarillo: "🟡", verde: "🟢", gris: "⚪" };

/** El estado de la web según el último cambio del cliente que revisó el Guardián (como en la app). */
export function estadoDelUltimoCambio(pasos: { rama: string; estado: string; fecha: string }[]): { tono: Tono; frase: string } {
  const ultimo = pasos.find((p) => p.rama === "contenido" && !["en-curso", "agrupado"].includes(p.estado));
  if (ultimo?.estado === "sin-cambios") return { tono: "bien", frase: "Guardián activo, nada por publicar" }; // el cliente lo dejó como estaba
  if (!ultimo) return { tono: "bien", frase: "Guardián activo, sin cambios del cliente todavía" };
  const dia = ultimo.fecha.slice(0, 10).split("-").reverse().join("/");
  if (ultimo.estado === "frenado") return { tono: "mal", frase: `Último cambio frenado (${dia})` };
  if (ultimo.estado === "esperando") return { tono: "aviso", frase: `Un cambio espera tu visto bueno (${dia})` };
  if (ultimo.estado === "error") return { tono: "aviso", frase: `El Guardián falló en el último cambio (${dia})` };
  return { tono: "bien", frase: `Guardián activo; último cambio publicado el ${dia}` };
}

/** El cuerpo de la issue: lo que falla arriba, una línea por web. */
export function resumenMovil(filas: { nombre: string; luz: Luz; porque: string }[], hoy: Date, enlace?: string): string {
  const orden: Luz[] = ["rojo", "amarillo", "gris", "verde"];
  const mal = filas.filter((f) => f.luz === "rojo").length;
  const l = [mal ? `## 🔴 ${mal} de ${filas.length} webs tienen algo mal` : filas.some((f) => f.luz === "amarillo") ? "## 🟡 Hay algo que mirar" : `## 🟢 Las ${filas.length} webs van bien`, ""];
  for (const f of [...filas].sort((a, b) => orden.indexOf(a.luz) - orden.indexOf(b.luz))) l.push(`- ${LUZ[f.luz]} **${f.nombre}**: ${f.porque}`);
  const fecha = hoy.toLocaleString("es-ES", { timeZone: "Europe/Madrid", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  l.push("", `_Semáforo del ${fecha}${enlace ? ` · [vigilancia en GitHub](${enlace})` : ""}. Lo pone al día cada mañana el flujo «Vigilar» del TFM._`);
  return l.join("\n");
}

const TITULO = "Semáforo de tus webs";

async function main() {
  const destino = arg("repo");
  if (!destino || !process.env.GITHUB_TOKEN) return console.log("Sin repositorio privado o sin token (secreto GUARDIAN_TOKEN): no se deja el semáforo para el móvil.");
  // se importa aquí: github.ts lee el token y la dirección al cargarse
  const { historial, enviarGitHub, pedirGitHub } = await import("../app/github.js");
  const webs = JSON.parse(readFileSync(arg("webs") ?? "vigilar.json", "utf-8")).webs as WebVigilada[];
  const vigilancias = JSON.parse(readFileSync(arg("vigilancia") ?? "vigilancia.json", "utf-8")).webs as Vigilancia[];
  const filas = [];
  for (const w of webs) {
    const e = w.repo ? estadoDelUltimoCambio(await historial(w.repo, 10).catch(() => [])) : { tono: "neutro" as Tono, frase: "Sin repositorio" };
    filas.push({ nombre: w.nombre, ...semaforo({ web: { url: w.url }, ...e }, vigilancias) });
  }
  const cuerpo = resumenMovil(filas, new Date(), arg("enlace"));
  const abiertas = (await pedirGitHub(`/repos/${destino}/issues?state=open&per_page=100`)) as any[];
  const issue = abiertas.find((i) => i.title === TITULO && !i.pull_request);
  if (issue) await enviarGitHub(`/repos/${destino}/issues/${issue.number}`, "PATCH", { body: cuerpo });
  else await enviarGitHub(`/repos/${destino}/issues`, "POST", { title: TITULO, body: cuerpo });
  console.log(cuerpo);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("vigilar/movil.ts")) main().catch((e) => { console.error(e); process.exit(1); });
