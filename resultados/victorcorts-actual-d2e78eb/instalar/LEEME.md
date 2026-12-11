# Instalar el Guardián en Víctor Corts

## Lo que se ha averiguado

- Parece publicada en Cloudflare: límite de 25 MB por archivo.
- Se genera con «{python} build/build.py» en 5 s y deja la web en «.».
- Se publica con su flujo «publicar.yml»: el Guardián lo lanza después de pasar el cambio a main.
- Para generarse necesita estos paquetes de Python: pillow.
- La web se publica desde la raíz del repositorio: hay que añadir «.guardian» y «.guardian.json» a lo que no se publica (por ejemplo, «.assetsignore»).

## Archivos para copiar en la web

- `.guardian.json`: cómo se genera la web.
- `.github/workflows/guardian.yml`: el Guardián en GitHub Actions.
- `.guardian/herramienta/`: copia de la herramienta (así no hace falta token).
- (sin panel propuesto: se ha preparado en modo rápido, sin pruebas)

## Pasos

1. Copiar estos archivos en la web y subirlos a `main`.
2. Crear la rama `contenido` a partir de `main`.
3. En Pages CMS, que el cliente trabaje en la rama `contenido`.
4. En los secretos del repositorio, para el correo: `CORREO_SERVIDOR`, `CORREO_USUARIO`, `CORREO_CLAVE`, `CORREO_CLIENTE` y `CORREO_COPIA`.
5. Hacer un cambio de prueba en Pages CMS y mirar que llega a `main`.
