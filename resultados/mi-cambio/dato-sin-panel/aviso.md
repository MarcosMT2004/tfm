# ⛔ Tu cambio de código en Víctor Corts no se ha publicado

La web sigue como estaba. Esto es lo que rompería:

- **Panel › Portada y Conóceme:** el dato «horario_visitas» (datos/inicio.json) no está en el panel: Pages CMS lo borrará la primera vez que el cliente guarde esa sección. **Qué hacer:** Añade «horario_visitas» a los campos del panel, o pon «settings: content: merge: true».

## Lo que has cambiado

- build/build.py
- datos/inicio.json
