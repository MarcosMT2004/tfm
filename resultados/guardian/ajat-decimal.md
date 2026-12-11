# ⛔ Tu cambio en Mairie d'Ajat (k1n0b0n, MIT) no se ha publicado

La web sigue como estaba. Esto es lo que hay que arreglar:

- **Démarches «acte-naissance» › Ordre d'affichage (1 = en premier):** tiene que ser un número entero y pone «5.5». **Qué hacer:** quita los decimales.

## Lo que has cambiado

- Démarches «acte-naissance» › Ordre d'affichage (1 = en premier): «5» → «5.5»

<details><summary>Detalles técnicos (para Marcos)</summary>

- frenado: … ·   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/content/utils.js:83:15)     at async eval (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:231:6)

```
> ajat-mairie@0.1.0 build
> astro build

17:11:05 [vite] Re-optimizing dependencies because vite config has changed
17:11:06 [content] Syncing content
17:11:06 [WARN] [glob-loader] No files found matching "**/*.md" in directory "src/content/comptes-rendus"
17:11:06 [WARN] [glob-loader] The base directory "/home/user/tfm/resultados/tmp/guardian/trabajo-0/src/content/associations/" does not exist.
[InvalidContentEntryDataError] demarches → acte-naissance data does not match collection schema.

  order**: **order: Expected type `"int"`, received `"number"`

  Hint:
    See https://docs.astro.build/en/guides/content-collections/ for more information on content schemas.
  Error reference:
    https://docs.astro.build/en/reference/errors/invalid-content-entry-data-error/
  Location:
    /home/user/tfm/resultados/tmp/guardian/trabajo-0/src/content/demarches/acte-naissance.md:0:0
  Stack trace:
    at getEntryData (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/content/utils.js:83:15)
    at async eval (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:231:6)
```

</details>
