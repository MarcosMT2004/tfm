# Instalar el Guardián en Tierra Llana

## Lo que se ha averiguado

- La web no se genera: es HTML ya hecho que lee lo del panel al abrirse. Se prueba la carpeta tal cual, en el navegador.
- Parece publicada en Cloudflare: límite de 25 MB por archivo.
- Se publica con su flujo «publicar.yml»: el Guardián lo lanza después de pasar el cambio a main.
- La web se publica desde la raíz del repositorio: hay que añadir «.guardian» y «.guardian.json» a lo que no se publica (por ejemplo, «.assetsignore»).
- Informe del Cliente Torpe: `../informe.md`.

## Archivos para copiar en la web

- `.guardian.json`: cómo se genera la web.
- `.github/workflows/guardian.yml`: el Guardián en GitHub Actions.
- `.guardian/herramienta/`: copia de la herramienta (así no hace falta token).
- `.pages.yml`: el panel con las reglas propuestas (ver `../reglas/reglas.md` para el porqué de cada una). Revísalo antes de cambiar el actual.

## Pasos

1. Copiar estos archivos en la web y subirlos a `main`.
2. Crear la rama `contenido` a partir de `main`.
3. En Pages CMS, que el cliente trabaje en la rama `contenido`.
4. En los secretos del repositorio, para el correo: `CORREO_SERVIDOR`, `CORREO_USUARIO`, `CORREO_CLAVE`, `CORREO_CLIENTE` y `CORREO_COPIA`.
5. Hacer un cambio de prueba en Pages CMS y mirar que llega a `main`.
