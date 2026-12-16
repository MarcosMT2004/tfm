# ⛔ Tu cambio en Panadería Luna no se ha publicado

La web sigue como estaba. Esto es lo que hay que arreglar:

- **Portada › Foto de portada:** la foto o archivo «portada-nueva.jpg» no existe (puede que se haya borrado de la biblioteca de fotos). **Qué hacer:** Vuelve a elegir o subir la foto en ese campo.
  📍 En tu panel, abre **Portada** → campo **Foto de portada**.

## Lo que has cambiado

- Portada › Foto de portada: «/img/subidas/portada.jpg» → «/img/subidas/portada-nueva.jpg»

<details><summary>Detalles técnicos (para Marcos)</summary>

- no-publica: Error: La foto … no existe ·     at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:117:5)  Node.js v22.23.5

```
file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/build.mjs:13
if (datos.foto && !existsSync("." + datos.foto)) throw new Error(`La foto ${datos.foto} no existe`);
                                                       ^

Error: La foto /img/subidas/portada-nueva.jpg no existe
    at file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/build.mjs:13:56
    at ModuleJob.run (node:internal/modules/esm/module_job:343:25)
    at async onImport.tracePromise.__proto__ (node:internal/modules/esm/loader:681:26)
    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:117:5)

Node.js v22.23.5
```

</details>

📱 Van adjuntas dos capturas del móvil de la página «/»: **antes.png** (como está ahora la web) y **despues.png** (con tu cambio).

📝 Va adjunta **panel.png**: un dibujo de tu panel con el campo que hay que arreglar marcado en rojo (Portada › Foto de portada).
