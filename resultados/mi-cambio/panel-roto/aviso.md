# ⛔ Tu cambio de código en Víctor Corts no se ha publicado

La web sigue como estaba. Esto es lo que rompería:

- **Panel › Aviso legal:** apunta a «datos/legal.json», que ya no existe; el cliente vería un error o una sección vacía. **Qué hacer:** Devuelve el archivo o cambia «path» en el panel.

## Lo que has cambiado

- build/build.py
- datos/aviso-legal.json
- datos/legal.json
