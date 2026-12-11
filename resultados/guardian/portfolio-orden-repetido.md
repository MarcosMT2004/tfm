# ⛔ Tu cambio en Photography portfolio (mason2048, MIT) no se ha publicado

La web sigue como estaba. Esto es lo que hay que arreglar:

- **专题影集 «mountains-and-valleys» › 展示顺序:** pone «3», que ya usa 专题影集 «coast-and-night»; la web no admite dos iguales. **Qué hacer:** pon otro que no se repita.

## Lo que has cambiado

- 专题影集 «mountains-and-valleys» › 展示顺序: «1» → «3»

<details><summary>Detalles técnicos (para Marcos)</summary>

- frenado: 内容检查失败：1 个错误，3 个提醒。 · 错误：mountains-and-valleys.json: order 3 重复  内容检查失败：1 个错误，3 个提醒。

```
> photography-portfolio-template@1.0.1 check:content
> node scripts/validate-content.mjs

提醒：coast-and-night.json: 当前 4 张；正式长篇专题建议精选 8–15 张
提醒：mountains-and-valleys.json: 当前 4 张；正式长篇专题建议精选 8–15 张
提醒：streets-and-markets.json: 当前 5 张；正式长篇专题建议精选 8–15 张
错误：mountains-and-valleys.json: order 3 重复

内容检查失败：1 个错误，3 个提醒。
```

</details>
