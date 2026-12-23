// El banco de pruebas: prepara la copia de la web, la genera sin tocar nada (punto de partida) y deja
// varias copias de trabajo listas para probar cambios a la vez. Lo usan el Cliente Torpe (main.ts) y el
// buscador de reglas (reglas.ts).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Server } from "node:http";
import { chromium, Browser } from "playwright";
import { ConfigWeb } from "./config.js";
import { leerPanel, Panel } from "./panel.js";
import { escribirDatos, leerDatos } from "./datos.js";
import { archivosDemasiadoGrandes, construir, firmaDeError, huellas, mirarEnNavegador, paginasQueMirar, Problema, recursosRotos, servir, tipoDePagina, unicos } from "./detector.js";

export interface Revision {
  problemas: Problema[];
  ms: number;
  log: string;
  paginas: string[];
}

interface Trabajo {
  carpeta: string;
  server: Server;
  url: string;
  ocupado: boolean;
}

/** Un texto largo puede sacar de la pantalla varias cosas de la misma página: se cuenta una vez, la primera. */
function unaVezPorPantalla(ps: Problema[]): Problema[] {
  const sitio = (p: Problema) => p.firma.replace(/ \([^()]*\)$/, ""); // «se-sale: index.html en movil (p.gris)», sin el elemento
  return ps.filter((p, i) => p.tipo !== "se-sale" || ps.findIndex((q) => q.tipo === "se-sale" && sitio(q) === sitio(p)) === i);
}

export class Banco {
  panel!: Panel;
  base!: string;
  browser!: Browser;
  problemasBase: Problema[] = [];
  msBase = 0;
  logBase = "";
  /** Genera la web con sus archivos tal como están, sin reescribirlos (el Guardián compara dos versiones de verdad). */
  talCual = false;
  private originales = new Map<string, string>();
  private huellaBase = new Map<string, string>();
  private yaRotas = new Set<string>();
  private miradas = new Set<string>(); // páginas de la versión publicada que ya se han abierto
  private trabajos: Trabajo[] = [];
  private cola: ((t: Trabajo) => void)[] = [];

  constructor(public cfg: ConfigWeb, public copia: string, public tmp: string, public archivoPanel = cfg.panel) {}

  /** Prepara la base y la genera sin tocar nada. */
  async preparar() {
    const { cfg } = this;
    rmSync(this.tmp, { recursive: true, force: true });
    mkdirSync(this.tmp, { recursive: true });
    this.base = join(this.tmp, "base");
    cpSync(this.copia, this.base, { recursive: true, verbatimSymlinks: true });
    // si se prueba un panel propuesto, se pone en lugar del original
    if (this.archivoPanel !== cfg.panel) cpSync(this.archivoPanel, join(this.base, cfg.panel));
    this.panel = leerPanel(this.base, cfg.panel);
    // Los archivos de datos se reescriben una vez con nuestro lector, para que el formato (comillas,
    // sangrías) sea el mismo en la base y en las pruebas y no cuente como cambio. El Guardián no lo hace
    // (talCual): hay webs que dejan de generarse solo con perder unas comillas, y eso es culpa del cambio.
    for (const { archivo, formato } of this.panel.archivos) {
      if (!this.talCual) escribirDatos(join(this.base, archivo), formato, leerDatos(join(this.base, archivo), formato));
      this.originales.set(archivo, readFileSync(join(this.base, archivo), "utf-8"));
    }
    this.browser = await chromium.launch();
    const r = await this.revisar(this.base, "", []);
    this.msBase = r.ms;
    this.logBase = r.log;
    this.huellaBase = huellas(join(this.base, cfg.salida));
    if (r.problemas.length || this.talCual) {
      this.problemasBase = r.problemas; // (tal cual: las páginas se miran después, y solo las que fallen con el cambio)
    } else {
      const s = await servir(join(this.base, cfg.salida));
      const todas = [...this.huellaBase.keys()];
      const paginas = [...(cfg.paginas ?? []), ...todas.filter((p) => !cfg.paginas?.includes(p))].slice(0, 40);
      this.problemasBase = unicos([...recursosRotos(join(this.base, cfg.salida), paginas), ...(await mirarEnNavegador(this.browser, s.url, paginas))]);
      s.server.close();
      this.miradas = new Set(paginas);
    }
    this.yaRotas = new Set(this.problemasBase.map((p) => this.clave(p)));
  }

  get paginasBase() {
    return this.huellaBase.size;
  }

  /** Crea n copias de trabajo, cada una con su servidor. */
  async abrirTrabajos(n: number) {
    for (let i = 0; i < n; i++) {
      const carpeta = join(this.tmp, `trabajo-${i}`);
      cpSync(this.base, carpeta, { recursive: true, verbatimSymlinks: true });
      const s = await servir(join(carpeta, this.cfg.salida));
      this.trabajos.push({ carpeta, server: s.server, url: s.url, ocupado: false });
    }
  }

  async cerrar() {
    for (const t of this.trabajos) t.server.close();
    await this.browser?.close();
    // cada copia de trabajo es la web entera (con node_modules): si no se borran, llenan el disco.
    // La base se queda, porque el Guardián la sigue leyendo después.
    for (const t of this.trabajos) rmSync(t.carpeta, { recursive: true, force: true });
    this.trabajos = [];
  }

  private coger(): Promise<Trabajo> {
    const libre = this.trabajos.find((t) => !t.ocupado);
    if (libre) {
      libre.ocupado = true;
      return Promise.resolve(libre);
    }
    return new Promise((res) => this.cola.push(res));
  }

  private soltar(t: Trabajo) {
    const siguiente = this.cola.shift();
    if (siguiente) siguiente(t);
    else t.ocupado = false;
  }

  /**
   * Prueba un cambio en una copia libre: la deja como estaba, aplica el cambio, genera la web y pasa el
   * detector. Devuelve solo los problemas nuevos (los que no estaban sin tocar nada).
   */
  async probar(aplicar: (carpeta: string) => void, todos = false, despues?: (carpeta: string) => void): Promise<Revision> {
    const t = await this.coger();
    try {
      this.dejarComoEstaba(t.carpeta);
      aplicar(t.carpeta);
      const r = await this.revisar(t.carpeta, t.url);
      despues?.(t.carpeta); // para mirar la web generada antes de que la copia se use para otra cosa
      if (todos) return r;
      await this.mirarBase(r);
      return { ...r, problemas: unaVezPorPantalla(r.problemas.filter((p) => !this.yaRotas.has(this.clave(p)))) };
    } finally {
      this.soltar(t);
    }
  }

  /**
   * Lo que identifica un fallo al compararlo con la versión publicada. Con una sola prueba (tal cual), un archivo
   * que falta cuenta por su nombre: si otra noticia ya tenía una foto rota, la foto rota de hoy no se puede callar.
   */
  private clave(p: Problema): string {
    return this.talCual && p.tipo === "recurso-roto" ? `${p.firma} ${p.detalle.split("/").pop()}` : p.firma;
  }

  /** Mira en la versión publicada las páginas del cambio (y, si alguna es nueva, otras de su tipo): lo que ya fallaba allí no es del cambio. */
  private async mirarBase(r: Revision) {
    if (!r.problemas.length || !r.paginas.length) return;
    const dir = join(this.base, this.cfg.salida);
    const suyas = r.paginas.filter((p) => existsSync(join(dir, p)));
    const tipos = new Set(r.paginas.filter((p) => !suyas.includes(p)).map(tipoDePagina));
    const parecidas = [...tipos].flatMap((t) => [...this.huellaBase.keys()].filter((p) => tipoDePagina(p) === t).slice(0, 3));
    const paginas = [...new Set([...suyas, ...parecidas])].filter((p) => !this.miradas.has(p));
    if (!paginas.length) return;
    for (const p of paginas) this.miradas.add(p);
    const s = await servir(dir);
    const vistos = [...recursosRotos(dir, paginas), ...(await mirarEnNavegador(this.browser, s.url, paginas))];
    s.server.close();
    this.problemasBase = unicos([...this.problemasBase, ...vistos]);
    for (const p of vistos) this.yaRotas.add(this.clave(p));
  }

  private paginasCambiadas(carpeta: string): string[] {
    return paginasQueMirar(this.cfg, this.huellaBase, huellas(join(carpeta, this.cfg.salida)));
  }

  private async revisar(carpeta: string, url: string, paginas?: string[]): Promise<Revision> {
    const { cfg } = this;
    const b = await construir(carpeta, cfg.construir);
    // Algunas webs comprueban los datos al generarse (Astro: «InvalidContentEntryDataError», o un
    // comprobador propio) y paran a propósito. La web tampoco se actualiza, pero no es un error de
    // programación: se cuenta como «frenado».
    const frenado = /InvalidContentEntryDataError|does not match collection schema|ZodError/.test(b.salida) || (!!cfg.frenado && new RegExp(cfg.frenado).test(b.salida));
    if (!b.ok) {
      const tipo = frenado ? "frenado" : "no-publica";
      return { problemas: [{ tipo, firma: `${tipo}: ${firmaDeError(b.salida)}`, detalle: b.salida.trim().split("\n").slice(-3).join(" ").slice(0, 300) }], ms: b.ms, log: b.salida, paginas: [] };
    }
    const pags = paginas ?? this.paginasCambiadas(carpeta);
    const dirSalida = join(carpeta, cfg.salida);
    const problemas = [...archivosDemasiadoGrandes(carpeta, cfg), ...recursosRotos(dirSalida, pags), ...(await mirarEnNavegador(this.browser, url, pags))];
    return { problemas: this.talCual ? [...new Map(problemas.map((p) => [this.clave(p), p])).values()] : unicos(problemas), ms: b.ms, log: b.salida, paginas: pags };
  }

  private dejarComoEstaba(carpeta: string) {
    const { cfg } = this;
    for (const [a, texto] of this.originales) writeFileSync(join(carpeta, a), texto);
    for (const m of this.panel.medios.map((x) => x.input)) {
      const dir = join(carpeta, m);
      if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.startsWith("torpe-")) rmSync(join(dir, f));
    }
    // la carpeta de la web generada vuelve a ser la de la base: algunos generadores (Eleventy) no la
    // vacían y dejarían ahí las fotos raras de la prueba anterior
    if (cfg.salida !== ".") {
      rmSync(join(carpeta, cfg.salida), { recursive: true, force: true });
      // si la versión publicada no llegó a generarse, no hay carpeta que copiar (antes, el Guardián se caía)
      if (existsSync(join(this.base, cfg.salida))) cpSync(join(this.base, cfg.salida), join(carpeta, cfg.salida), { recursive: true });
    }
    // lo que el generador haya borrado (fotos preparadas que un cambio dejó sin uso) se recupera de la base
    for (const r of cfg.restaurar ?? []) cpSync(join(this.base, r), join(carpeta, r), { recursive: true, force: false, errorOnExist: false });
  }
}
