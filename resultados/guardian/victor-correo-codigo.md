# ⛔ Tu cambio en Víctor Corts no se ha publicado

La web sigue como estaba. Esto es lo que hay que arreglar:

- **Portada y Conóceme › Correo de contacto:** hay un texto que la página ejecuta como si fuera código (suele pasar al pegar algo con < y >). **Qué hacer:** quita los signos < y > o escribe el texto a mano en vez de pegarlo.

## Lo que has cambiado

- Portada y Conóceme › Correo de contacto: «cliente@ejemplo.com» → «hola@x.com<img src=x onerror="alert(1)">»

<details><summary>Detalles técnicos (para Marcos)</summary>

- ejecuta-codigo: un texto del panel se ejecuta como código en la página · aviso «1»

```
Páginas generadas.
```

</details>
