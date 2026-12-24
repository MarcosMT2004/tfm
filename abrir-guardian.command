#!/bin/bash
# Abre la app del Guardián en Mac o Linux: si no está en marcha, la arranca, y luego abre el navegador.
# En Mac, doble clic. La primera vez instala lo que necesita (unos minutos y con internet).
cd "$(dirname "$0")" || exit 1
url="http://localhost:4321"
abrir() { if command -v open >/dev/null; then open "$url"; elif command -v xdg-open >/dev/null; then xdg-open "$url" >/dev/null 2>&1; fi; echo "La app está en $url"; }
contesta() { curl -s -o /dev/null --noproxy localhost "$url"; }

contesta && { abrir; exit 0; }
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  echo "Falta Node, el programa con el que funciona la app (versión 20 o más nueva)."
  echo "Bájalo de https://nodejs.org (el botón LTS), instálalo y vuelve a abrir este archivo."
  command -v open >/dev/null && open "https://nodejs.org/es/download"
  exit 1
fi
if [ ! -f node_modules/.lista ]; then
  echo "Primera vez: instalando lo que necesita la app. Tarda unos minutos."
  npm install --no-audit --no-fund && npx playwright install chromium --only-shell || { echo "No se ha podido instalar. Mira si tienes internet y vuelve a abrir este archivo."; exit 1; }
  touch node_modules/.lista
fi
mkdir -p datos/cache
nohup node --import tsx src/app/servidor.ts > datos/cache/app.log 2>&1 &
for _ in $(seq 60); do contesta && { abrir; exit 0; }; sleep 0.5; done
echo "La app no ha arrancado. Esto es lo que ha dicho:"
tail -15 datos/cache/app.log
exit 1
