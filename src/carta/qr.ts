// Un código QR para una dirección web, sin depender de otra librería (norma ISO/IEC 18004). Solo lo que hace falta
// aquí: texto normal, corrección «M» (se lee aunque se tape o manche un 15 %) y hasta 213 letras.
//
// 1. El texto pasa a unos y ceros. 2. Se le añaden los códigos que corrigen errores (Reed-Solomon). 3. Todo se
// coloca en zigzag alrededor de las tres esquinas. 4. Se prueban las 8 máscaras y se queda la que mejor se lee.

/** Por versión (tamaño): cuántos códigos de corrección lleva cada bloque y cuántos datos hay en cada bloque. */
const BLOQUES: [correccion: number, datos: number[]][] = [
  [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]], [18, [31, 31, 31, 31]],
  [22, [38, 38, 39, 39]], [22, [36, 36, 36, 37, 37]], [26, [43, 43, 43, 43, 44]],
];
/** Dónde van los cuadraditos pequeños que ayudan a la cámara a enderezar la imagen. */
const GUIAS = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

// Cuentas en el cuerpo de 256 números que usa Reed-Solomon
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const por = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

export function correccion(datos: number[], n: number): number[] {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const nuevo = new Array(g.length + 1).fill(0);
    g.forEach((c, j) => {
      nuevo[j] ^= c;
      nuevo[j + 1] ^= por(c, EXP[i]);
    });
    g = nuevo;
  }
  const resto = [...datos, ...new Array(n).fill(0)];
  for (let i = 0; i < datos.length; i++) {
    const c = resto[i];
    if (c) g.forEach((x, j) => (resto[i + j] ^= por(x, c)));
  }
  return resto.slice(datos.length);
}

function codigos(texto: string): { version: number; bytes: number[] } {
  const t = [...new TextEncoder().encode(texto)];
  const version = BLOQUES.findIndex(([, d], i) => d.reduce((a, b) => a + b) * 8 >= 4 + (i < 9 ? 8 : 16) + t.length * 8) + 1;
  if (!version) throw new Error("La dirección es demasiado larga para un código QR.");
  const [n, tamanos] = BLOQUES[version - 1];
  const total = tamanos.reduce((a, b) => a + b);
  let bits = "0100" + t.length.toString(2).padStart(version < 10 ? 8 : 16, "0") + t.map((b) => b.toString(2).padStart(8, "0")).join("");
  bits += "0".repeat(Math.min(4, total * 8 - bits.length));
  bits += "0".repeat((8 - (bits.length % 8)) % 8);
  const datos = bits.match(/.{8}/g)!.map((b) => parseInt(b, 2));
  for (let i = 0; datos.length < total; i++) datos.push(i % 2 ? 0x11 : 0xec);
  let i = 0;
  const bloques = tamanos.map((k) => datos.slice(i, (i += k)));
  const extra = bloques.map((b) => correccion(b, n));
  // se mezclan los bloques: así una mancha no estropea uno entero
  const mezcla = (bs: number[][]) => Array.from({ length: Math.max(...bs.map((b) => b.length)) }, (_, k) => bs.flatMap((b) => (k < b.length ? [b[k]] : []))).flat();
  return { version, bytes: [...mezcla(bloques), ...mezcla(extra)] };
}

const MASCARAS: ((f: number, c: number) => boolean)[] = [
  (f, c) => (f + c) % 2 === 0, (f) => f % 2 === 0, (_f, c) => c % 3 === 0, (f, c) => (f + c) % 3 === 0,
  (f, c) => (Math.floor(f / 2) + Math.floor(c / 3)) % 2 === 0, (f, c) => ((f * c) % 2) + ((f * c) % 3) === 0,
  (f, c) => (((f * c) % 2) + ((f * c) % 3)) % 2 === 0, (f, c) => (((f + c) % 2) + ((f * c) % 3)) % 2 === 0,
];

/** Cuanto más bajo, mejor se lee: castiga filas largas del mismo color, cuadros y lo que se parece a una esquina. */
function pegas(m: boolean[][]): number {
  const n = m.length;
  let p = 0;
  const lineas = [...m, ...m.map((_, c) => m.map((f) => f[c]))].map((l) => l.map((x) => (x ? "1" : "0")).join(""));
  for (const l of lineas) {
    for (const r of l.match(/0{5,}|1{5,}/g) ?? []) p += r.length - 2;
    for (const r of ["10111010000", "00001011101"]) for (let i = l.indexOf(r); i >= 0; i = l.indexOf(r, i + 1)) p += 40;
  }
  for (let f = 1; f < n; f++) for (let c = 1; c < n; c++) if (m[f][c] === m[f - 1][c] && m[f][c] === m[f][c - 1] && m[f][c] === m[f - 1][c - 1]) p += 3;
  const negros = m.flat().filter(Boolean).length / (n * n);
  return p + Math.floor(Math.abs(negros * 100 - 50) / 5) * 10;
}

const bch = (valor: number, polinomio: number, grado: number) => {
  let r = valor << grado;
  while (r >= 1 << grado) r ^= polinomio << (31 - Math.clz32(r) - grado);
  return (valor << grado) | r;
};

/** El dibujo: true = negro. */
export function qr(texto: string): boolean[][] {
  const { version, bytes } = codigos(texto);
  const n = 17 + 4 * version;
  const base: (boolean | undefined)[][] = Array.from({ length: n }, () => new Array(n).fill(undefined));
  const poner = (f: number, c: number, v: boolean) => {
    if (f >= 0 && c >= 0 && f < n && c < n) base[f][c] = v;
  };
  for (const [f0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]])
    for (let f = -1; f < 8; f++) for (let c = -1; c < 8; c++) poner(f0 + f, c0 + c, f >= 0 && c >= 0 && f < 7 && c < 7 && (f % 6 === 0 || c % 6 === 0 || (f > 1 && f < 5 && c > 1 && c < 5)));
  const g = GUIAS[version - 1];
  for (const f of g) for (const c of g) if (base[f][c] === undefined) for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) poner(f + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  for (let i = 8; i < n - 8; i++) base[6][i] = base[i][6] = i % 2 === 0;
  base[n - 8][8] = true;
  // sitio de la información del formato (se escribe con cada máscara) y, desde la versión 7, de la versión
  const formato: [number, number][][] = Array.from({ length: 15 }, (_, i) => [
    i < 6 ? [i, 8] : i < 8 ? [i + 1, 8] : i === 8 ? [8, 7] : [8, 14 - i],
    i < 8 ? [8, n - 1 - i] : [n - 15 + i, 8],
  ]);
  for (const par of formato) for (const [f, c] of par) base[f][c] = false;
  if (version > 6) {
    const v = bch(version, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const [a, b] = [Math.floor(i / 3), n - 11 + (i % 3)];
      base[a][b] = base[b][a] = ((v >> i) & 1) === 1;
    }
  }
  const libres: [number, number][] = [];
  for (let c = n - 1, sube = true; c > 0; c -= 2, sube = !sube) {
    if (c === 6) c--; // la columna de puntos no cuenta
    for (let k = 0; k < n; k++) for (const x of [c, c - 1]) if (base[sube ? n - 1 - k : k][x] === undefined) libres.push([sube ? n - 1 - k : k, x]);
  }
  const bit = (i: number) => i < bytes.length * 8 && ((bytes[i >> 3] >> (7 - (i % 8))) & 1) === 1;
  const opciones = MASCARAS.map((mascara, k) => {
    const m = base.map((f) => f.map((x) => x ?? false));
    libres.forEach(([f, c], i) => (m[f][c] = bit(i) !== mascara(f, c)));
    const datos = bch(k, 0x537, 10) ^ 0x5412; // «M» es 00 en la norma
    formato.forEach((par, i) => par.forEach(([f, c]) => (m[f][c] = ((datos >> i) & 1) === 1)));
    return m;
  });
  return opciones.sort((a, b) => pegas(a) - pegas(b))[0];
}

/** El QR en SVG, con el margen blanco que pide la norma. */
export function qrSvg(texto: string, color = "#000"): string {
  const m = qr(texto);
  const t = m.length + 8;
  return `<svg viewBox="0 0 ${t} ${t}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="Código QR"><rect width="${t}" height="${t}" fill="#fff"/><path fill="${color}" d="${m.flatMap((f, y) => f.flatMap((x, i) => (x ? [`M${i + 4} ${y + 4}h1v1h-1z`] : []))).join("")}"/></svg>`;
}
