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

03:13:50 [vite] Re-optimizing dependencies because vite config has changed
03:13:51 [content] Syncing content
03:13:51 [content] Synced content
03:13:51 [types] Generated 611ms
03:13:51 [build] output: "static"
03:13:51 [build] mode: "static"
03:13:51 [build] directory: /home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/
03:13:51 [build] Collecting build info...
03:13:51 [build] ✓ Completed in 668ms.
03:13:51 [build] Building static entrypoints...
03:13:51 [vite] ✓ built in 187ms
03:13:51 [vite] ✓ built in 89ms
03:13:51 [build] Rearranging server assets...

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
