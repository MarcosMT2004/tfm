# ⛔ Tu cambio en SocialTech no se ha publicado

La web sigue como estaba. Esto es lo que hay que arreglar:

- **Seções da página «sobre-o-projeto» › Título:** es demasiado corto (mínimo 1 letras). **Qué hacer:** Corrígelo en el panel y guarda otra vez.

Además:

- **Seções da página «sobre-o-projeto» › Título:** parece relleno, pero solo tiene espacios o caracteres invisibles: en la web saldrá vacío. **Qué hacer:** Borra el contenido del campo y escribe el texto a mano.

## Lo que has cambiado

- Seções da página «sobre-o-projeto» › Título: «Sobre o projeto» → (vacío)

<details><summary>Detalles técnicos (para Marcos)</summary>

- frenado: … ·   Stack trace:     at getEntryData (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/content/utils.js:83:22)     at async eval (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:231:6)

```
> socialtech@0.1.0 build
> astro build

13:55:24 [vite] Re-optimizing dependencies because vite config has changed
13:55:25 [content] Syncing content
[InvalidContentEntryDataError] secoes → sobre-o-projeto data does not match collection schema.

  titulo: Too small: expected string to have >=1 characters

  Hint:
    See https://docs.astro.build/en/guides/content-collections/ for more information on content schemas.
  Error reference:
    https://docs.astro.build/en/reference/errors/invalid-content-entry-data-error/
  Location:
    /home/user/tfm/resultados/tmp/guardian/trabajo-0/src/content/secoes/sobre-o-projeto.md:0:0
  Stack trace:
    at getEntryData (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/content/utils.js:83:22)
    at async eval (/home/user/tfm/resultados/tmp/guardian/trabajo-0/node_modules/astro/dist/content/loaders/glob.js:231:6)
```

</details>
