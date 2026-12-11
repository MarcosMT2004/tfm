# Reglas propuestas para el panel · Kit web para federaciones (rivera-ernesto, MIT)

- Reglas nuevas para `.pages.yml`: **24** (11 sacadas del código de la web, 13 de las pruebas)
- Cosas que el panel no puede impedir: **18** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `cacaoteros-del-bosque.lat` | número mínimo -90 | la web no admite menos de -90 | esquema de la web |
| `cacaoteros-del-bosque.lat` | número máximo 90 | la web no admite más de 90 | esquema de la web |
| `cacaoteros-del-bosque.lon` | número mínimo -180 | la web no admite menos de -180 | esquema de la web |
| `cacaoteros-del-bosque.lon` | número máximo 180 | la web no admite más de 180 | esquema de la web |
| `cacaoteros-del-bosque.familias` | número mínimo 1 | la web no admite menos de 1 | esquema de la web |
| `cacaoteros-del-bosque.contacto.whatsapp` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^\d{8,15}$`) | la web exige este formato | esquema de la web |
| `cacaoteros-del-bosque.contacto.email` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$`) | la web exige este formato | esquema de la web |
| `cacaoteros-del-bosque.contacto.canales[0].nombre` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `cacaoteros-del-bosque.contacto.canales[0].url` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `cacaoteros-del-bosque.contacto.canales[0].url` | formato: Escribe un enlace que empiece por https:// (`^https?://\S+$`) | la web exige un enlace completo | esquema de la web |
| `galeria.items[0].video` | formato: Escribe un enlace que empiece por https:// (`^https?://\S+$`) | la web exige un enlace completo | esquema de la web |
| `galeria.items` | al menos 1 elemento | si la lista se queda vacía, la web se niega a publicar | prueba |
| `cacaoteros-del-bosque.body` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `aceite-de-castana.body` | formato: Ninguna palabra de más de 42 letras seguidas (`^(?![\s\S]*\S{43})[\s\S]*$`) | una palabra o enlace de más de 42 letras seguidas se sale de la pantalla en el móvil | prueba |
| `cacaoteros-del-bosque.sigla` | formato: Ninguna palabra de más de 35 letras seguidas (`^(?![\s\S]*\S{36})[\s\S]*$`) | una palabra o enlace de más de 35 letras seguidas se sale de la pantalla en el móvil | prueba |
| `cacaoteros-del-bosque.capacidad` | formato: Ninguna palabra de más de 38 letras seguidas (`^(?![\s\S]*\S{39})[\s\S]*$`) | una palabra o enlace de más de 38 letras seguidas se sale de la pantalla en el móvil | prueba |
| `cacaoteros-del-bosque.contacto.canales[0].nombre` | formato: Ninguna palabra de más de 46 letras seguidas (`^(?![\s\S]*\S{47})[\s\S]*$`) | una palabra o enlace de más de 46 letras seguidas se sale de la pantalla en el móvil | prueba |
| `aceite-de-castana.temporada` | formato: Ninguna palabra de más de 38 letras seguidas (`^(?![\s\S]*\S{39})[\s\S]*$`) | una palabra o enlace de más de 38 letras seguidas se sale de la pantalla en el móvil | prueba |
| `busqueda-de-compradores-de-cacao.body` | formato: Ninguna palabra de más de 98 letras seguidas (`^(?![\s\S]*\S{99})[\s\S]*$`) | una palabra o enlace de más de 98 letras seguidas se sale de la pantalla en el móvil | prueba |
| `busqueda-de-compradores-de-cacao.titulo` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |
| `cacaoteros-del-bosque.municipio` | formato: Ninguna palabra de más de 37 letras seguidas (`^(?![\s\S]*\S{38})[\s\S]*$`) | una palabra o enlace de más de 37 letras seguidas se sale de la pantalla en el móvil | prueba |
| `aceite-de-castana.nombre` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |
| `cacaoteros-del-bosque.nombre` | formato: Ninguna palabra de más de 38 letras seguidas (`^(?![\s\S]*\S{39})[\s\S]*$`) | una palabra o enlace de más de 38 letras seguidas se sale de la pantalla en el móvil | prueba |
| `cacaoteros-del-bosque.departamento` | formato: Ninguna palabra de más de 38 letras seguidas (`^(?![\s\S]*\S{39})[\s\S]*$`) | una palabra o enlace de más de 38 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `cacaoteros-del-bosque.familias` | la web solo admite números enteros y el panel deja poner decimales | que el generador redondee, o avisar en la descripción del campo; Pages CMS no tiene opción para exigir enteros |
| `cacaoteros-del-bosque.familias` | con un número con decimales, la web se niega a publicar | el generador debe redondearlo, o explicarlo en la descripción del campo |
| `aceite-de-castana.organizacion` | si se borra algo a lo que apunta este campo, la publicación se cae | Guardián: comprobar antes de publicar que lo que se enlaza existe |
| `aceite-de-castana.foto` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `busqueda-de-compradores-de-cacao.foto` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `galeria.items[0].imagen` | si se borra una foto que aún se usa, se publica con una foto o un archivo roto | Guardián: comprobar antes de publicar que todas las fotos existen |
| `cacaoteros-del-bosque.body` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `aceite-de-castana.body` | las palabras largas se salen de la pantalla (a partir de 43 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `cacaoteros-del-bosque.sigla` | las palabras largas se salen de la pantalla (a partir de 36 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `cacaoteros-del-bosque.capacidad` | las palabras largas se salen de la pantalla (a partir de 39 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `cacaoteros-del-bosque.contacto.canales[0].nombre` | las palabras largas se salen de la pantalla (a partir de 47 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `aceite-de-castana.temporada` | las palabras largas se salen de la pantalla (a partir de 39 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `busqueda-de-compradores-de-cacao.body` | las palabras largas se salen de la pantalla (a partir de 99 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `busqueda-de-compradores-de-cacao.titulo` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `cacaoteros-del-bosque.municipio` | las palabras largas se salen de la pantalla (a partir de 38 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `aceite-de-castana.nombre` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `cacaoteros-del-bosque.nombre` | las palabras largas se salen de la pantalla (a partir de 39 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `cacaoteros-del-bosque.departamento` | las palabras largas se salen de la pantalla (a partir de 39 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
