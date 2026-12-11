# Instalar el Guardián en Kit para federaciones

## Lo que se ha averiguado

- Límite de 100 MB por archivo (GitHub Pages y la mayoría de sitios).
- Se genera con «npm run build» en 2 s y deja la web en «dist».
- Informe del Cliente Torpe: `../informe.md`.

## Archivos para copiar en la web

- `.guardian.json`: cómo se genera la web.
- `.github/workflows/guardian.yml`: el Guardián en GitHub Actions.
- `.pages.yml`: el panel con las reglas propuestas (ver `../reglas/reglas.md` para el porqué de cada una). Revísalo antes de cambiar el actual.

## Pasos

1. Copiar estos archivos en la web y subirlos a `main`.
2. Crear la rama `contenido` a partir de `main`.
3. En Pages CMS, que el cliente trabaje en la rama `contenido`.
4. En los secretos del repositorio: `TFM_TOKEN` (lectura de MarcosMT2004/tfm) y, para el correo, `CORREO_SERVIDOR`, `CORREO_USUARIO`, `CORREO_CLAVE`, `CORREO_CLIENTE` y `CORREO_COPIA`.
5. Hacer un cambio de prueba en Pages CMS y mirar que llega a `main`.
