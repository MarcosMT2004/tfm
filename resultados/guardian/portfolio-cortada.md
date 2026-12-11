# ⛔ Tu cambio en Photography portfolio (mason2048, MIT) no se ha publicado

La web sigue como estaba. Esto es lo que hay que arreglar:

- **专题影集 «coast-and-night» › 专题封面:** «nueva.png» se subió a medias (le falta el final y se verá cortada o no se verá). **Qué hacer:** súbela otra vez con buena conexión.

Además:

- **专题影集 «coast-and-night» › 专题封面:** la foto nueva-MaIyOSPo-640w.jpeg sale muy recortada: no se ve el 57 % de la foto. **Qué hacer:** usa una foto con la misma forma que el hueco (normalmente apaisada) o recórtala antes de subirla.

## Lo que has cambiado

- 专题影集 «coast-and-night» › 专题封面: «/assets/images/coast-wind.jpg» → «/assets/images/nueva.png»
- Foto o archivo subido: nueva.png

<details><summary>Detalles técnicos (para Marcos)</summary>

- foto-recortada: index.html en movil (/assets/generated/nueva-MaIyOSPo-640w.jpeg) · /assets/generated/nueva-MaIyOSPo-640w.jpeg · se corta el 57 % de la foto · index.html

```
> photography-portfolio-template@1.0.1 check:content
> node scripts/validate-content.mjs

内容检查通过：3 个专题，3 个提醒。

> photography-portfolio-template@1.0.1 build
> eleventy

[11ty] Writing ./_site/robots.txt from ./src/robots.njk
[11ty] Writing ./_site/sitemap.xml from ./src/sitemap.njk
[11ty] Writing ./_site/404.html from ./src/404.njk
[11ty] Writing ./_site/index.html from ./src/index.njk
[11ty] Writing ./_site/projects/index.html from ./src/projects/index.njk
[11ty] Writing ./_site/projects/mountains-and-valleys/index.html from ./src/projects/project.njk
[11ty] Writing ./_site/projects/streets-and-markets/index.html from ./src/projects/project.njk
[11ty] Writing ./_site/projects/coast-and-night/index.html from ./src/projects/project.njk
[11ty] Copied 19 Wrote 8 files in 2.86 seconds (358.0ms each, v3.1.6)
提醒：coast-and-night.json: 当前 4 张；正式长篇专题建议精选 8–15 张
提醒：mountains-and-valleys.json: 当前 4 张；正式长篇专题建议精选 8–15 张
提醒：streets-and-markets.json: 当前 5 张；正式长篇专题建议精选 8–15 张
```

</details>
