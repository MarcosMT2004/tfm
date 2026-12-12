// Nota SUS (System Usability Scale, Brooke 1996) para la prueba de la app con usuarios (idea 8 de la
// ronda 4). Cada persona responde 10 frases del 1 (muy en desacuerdo) al 5 (muy de acuerdo). Las frases
// impares son positivas y las pares negativas; la nota va de 0 a 100 (68 es la media de muchos estudios).
//
//   npx tsx src/sus.ts 4 2 4 1 5 2 4 2 4 2      → 80
export function notaSUS(r: number[]): number {
  if (r.length !== 10 || r.some((x) => !Number.isInteger(x) || x < 1 || x > 5)) throw new Error("Hacen falta 10 respuestas, cada una del 1 al 5");
  const suma = r.reduce((s, x, i) => s + (i % 2 === 0 ? x - 1 : 5 - x), 0);
  return suma * 2.5;
}

if (process.argv[1]?.endsWith("sus.ts")) console.log(notaSUS(process.argv.slice(2).map(Number)));
