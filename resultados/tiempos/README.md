# Cuánto tarda en publicarse un cambio (24-12-2026)

`huecos.json`: segundos entre un guardado y el siguiente en 25 webs públicas con Pages CMS (1.304 guardados; una fila por web, sin nombres).
La mitad de las veces que alguien vuelve a guardar antes de media hora, lo hace en menos de un minuto; tres de cada cuatro, en menos de 3.

`npx tsx src/estudio/cola.ts` pasa esas horas por el flujo de antes (esperar 3 minutos y revisar) y por el de ahora (revisar, y esperar
solo si hay algo que decir). **Es una cuenta, no una medida en GitHub**: supone 60 s para revisar y 20 s para publicar.

| | Antes | Ahora (1 de cada 10 con avisos) |
|---|---|---|
| La mitad de lo publicado, en | 278 s | 80 s |
| 9 de cada 10, en | 428 s | 147 s |
| Minutos de GitHub | 3.384 | 2.237 |
| Veces que se publica la web | 444 | 995 |

Comprobación de que se detecta lo mismo: `npx tsx src/estudio/mes.ts --uno-a-uno`, el mes simulado revisando cada guardado por separado.
