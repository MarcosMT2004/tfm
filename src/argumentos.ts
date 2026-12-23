/** Una opción de la línea de comandos: con «--web x», `arg("web")` es «x». Sin ponerla, undefined. */
export const arg = (n: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : undefined);
