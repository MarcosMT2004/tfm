# ⛔ Tu cambio en astro-boilerplate no se ha publicado

La web sigue como estaba. Esto es lo que hay que arreglar:

- **los cambios de esta vez:** con este cambio la web no se puede generar. **Qué hacer:** Deshaz el último cambio o avisa a Marcos; la web sigue como estaba.

## Lo que has cambiado

- Business Config › Contact › Phone › Extension: «502» → (nada)
- Business Config › Contact › Phone › Number: «45431635» → (nada)

<details><summary>Detalles técnicos (para Marcos)</summary>

- no-publica: Cannot read properties of undefined (reading «…») ·     at async Object.getComponentByRoute (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/prerender-entry.CAT50xGv.mjs:97:10)     at async handleMiddleware (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/chunks/server_DwN977_i.mjs:2604:2)

```
        at connect (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/.pnpm/undici@8.13.1/node_modules/undici/lib/dispatcher/proxy-agent.js:233:22)
        at process.processTicksAndRejections (node:internal/process/task_queues:103:5) {
      code: 'UND_ERR_ABORTED'
    }
  }
}
14:52:57 [ERROR] TypeError: Cannot read properties of undefined (reading 'ext')
    at file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/chunks/business_B4GosdzP.mjs:33:34
    at ModuleJob.run (node:internal/modules/esm/module_job:343:25)
    at async onImport.tracePromise.__proto__ (node:internal/modules/esm/loader:681:26)
    at async getModuleForRoute (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/prerender-entry.CAT50xGv.mjs:92:10)
    at async Object.getComponentByRoute (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/prerender-entry.CAT50xGv.mjs:97:10)
    at async FetchState.getProps (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/chunks/server_DwN977_i.mjs:3465:15)
    at async handleMiddleware (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/chunks/server_DwN977_i.mjs:2604:2)
    at async render (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/prerender-entry.CAT50xGv.mjs:544:15)
    at async BuildApp.render (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/prerender-entry.CAT50xGv.mjs:862:69)
    at async collectPrerenderMetadata.staticImages (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/.pnpm/astro@7.4.13_@types+node@22.20.5_@vercel+functions@3.11.3_ws@8.21.3__esbuild@0.28.1_jiti@2.7.0_yaml@2.9.1/node_modules/astro/dist/core/app/prerender.js:53:20)
14:52:57 [ERROR] [build] Caught error rendering /robots.txt: TypeError: Cannot read properties of undefined (reading 'ext')
Cannot read properties of undefined (reading 'ext')
  Stack trace:
    at file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/chunks/business_B4GosdzP.mjs:33:34
    at async onImport.tracePromise.__proto__ (node:internal/modules/esm/loader:681:26)
    at async Object.getComponentByRoute (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/prerender-entry.CAT50xGv.mjs:97:10)
    at async handleMiddleware (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/chunks/server_DwN977_i.mjs:2604:2)
    at async BuildApp.render (file:///home/user/tfm/resultados/tmp/guardian/trabajo-0/dist/server/.prerender/prerender-entry.CAT50xGv.mjs:862:69)
```

</details>
