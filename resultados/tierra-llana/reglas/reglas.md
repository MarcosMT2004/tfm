# Reglas propuestas para el panel · Tierra Llana

- Reglas nuevas para `.pages.yml`: **11** (0 del esquema de la web, 0 de su comprobador propio, 11 de las pruebas)
- Cosas que el panel no puede impedir: **8** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `noticias.foto` | foto de 20MB como mucho | con una foto de 27 MB, la web no se puede subir al alojamiento | prueba |
| `revista.portada` | foto de 20MB como mucho | con una foto de 27 MB, la web no se puede subir al alojamiento | prueba |
| `camisetas.modelos[0].foto` | foto de 20MB como mucho | con una foto de 27 MB, la web no se puede subir al alojamiento | prueba |
| `archivo.foto` | foto de 20MB como mucho | con una foto de 27 MB, la web no se puede subir al alojamiento | prueba |
| `mapa.foto` | foto de 20MB como mucho | con una foto de 27 MB, la web no se puede subir al alojamiento | prueba |
| `quienes.persona_1.foto` | foto de 20MB como mucho | con una foto de 27 MB, la web no se puede subir al alojamiento | prueba |
| `quienes.persona_2.foto` | foto de 20MB como mucho | con una foto de 27 MB, la web no se puede subir al alojamiento | prueba |
| `camisetas.en_mano` | formato: Ninguna palabra de más de 41 letras seguidas (`^(?![\s\S]*\S{42})[\s\S]*$`) | una palabra o enlace de más de 41 letras seguidas se sale de la pantalla en el móvil | prueba |
| `camisetas.con_envio` | formato: Ninguna palabra de más de 41 letras seguidas (`^(?![\s\S]*\S{42})[\s\S]*$`) | una palabra o enlace de más de 41 letras seguidas se sale de la pantalla en el móvil | prueba |
| `camisetas.modelos[0].descripcion` | formato: Ninguna palabra de más de 46 letras seguidas (`^(?![\s\S]*\S{47})[\s\S]*$`) | una palabra o enlace de más de 46 letras seguidas se sale de la pantalla en el móvil | prueba |
| `camisetas.modelos[0].nombre` | formato: Ninguna palabra de más de 31 letras seguidas (`^(?![\s\S]*\S{32})[\s\S]*$`) | una palabra o enlace de más de 31 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `revista.portada` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `camisetas.modelos[0].foto` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `quienes.persona_1.foto` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `quienes.persona_2.foto` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `camisetas.en_mano` | las palabras largas se salen de la pantalla (a partir de 42 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `camisetas.con_envio` | las palabras largas se salen de la pantalla (a partir de 42 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `camisetas.modelos[0].descripcion` | las palabras largas se salen de la pantalla (a partir de 47 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `camisetas.modelos[0].nombre` | las palabras largas se salen de la pantalla (a partir de 32 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
