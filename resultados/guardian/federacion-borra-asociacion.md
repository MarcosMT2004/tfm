# ⛔ Tu cambio en Kit web para federaciones (rivera-ernesto, MIT) no se ha publicado

La web sigue como estaba. Esto es lo que hay que arreglar:

- **Productos «aceite-de-castana» › Asociación productora:** apunta a «castanal-del-norte», que se ha borrado. **Qué hacer:** elige otra en ese campo, o recupera la que se borró.
- **Productos «castana-pelada» › Asociación productora:** apunta a «castanal-del-norte», que se ha borrado. **Qué hacer:** elige otra en ese campo, o recupera la que se borró.
- **Productos «harina-de-castana» › Asociación productora:** apunta a «castanal-del-norte», que se ha borrado. **Qué hacer:** elige otra en ese campo, o recupera la que se borró.

## Lo que has cambiado

- Borrado: src/content/organizaciones/castanal-del-norte.md

<details><summary>Detalles técnicos (para Marcos)</summary>

- no-publica: Producto «…»: la organización «…» no existe en src… ·     at async #getPathsForRoute (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/runtime/prerender/static-paths.js:81:23)     at async generatePages (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/core/build/generate.js:79:27)     at as

```
> fepa-demo-kit@0.1.0 build
> astro build

16:28:02 [vite] Re-optimizing dependencies because vite config has changed
16:28:03 [content] Syncing content
16:28:03 [content] Synced content
16:28:03 [types] Generated 930ms
16:28:03 [build] output: "static"
16:28:03 [build] mode: "static"
16:28:03 [build] directory: /home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/
16:28:03 [build] Collecting build info...
16:28:03 [build] ✓ Completed in 1000ms.
16:28:03 [build] Building static entrypoints...
16:28:03 [vite] ✓ built in 268ms
16:28:03 [vite] ✓ built in 116ms
16:28:03 [build] Rearranging server assets...

 generating static routes 
Producto "aceite-de-castana": la organización "castanal-del-norte" no existe en src/content/organizaciones/.
  Stack trace:
    at getProductos (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/.prerender/chunks/data_BjUyQSjd.mjs:726:66)
    at async Module.getStaticPaths (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/.prerender/chunks/_slug__BgNDEonL.mjs:16:28)
    at async #getPathsForRoute (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/runtime/prerender/static-paths.js:81:23)
    at async generatePages (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/core/build/generate.js:79:27)
    at async Object.buildApp (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/vite/dist/node/chunks/node.js:35131:5)
```

</details>
