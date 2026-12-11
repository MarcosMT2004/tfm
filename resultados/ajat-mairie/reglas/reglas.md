# Reglas propuestas para el panel · Mairie d'Ajat (k1n0b0n, MIT)

- Reglas nuevas para `.pages.yml`: **64** (32 del esquema de la web, 0 de su comprobador propio, 31 de las pruebas)
- Cosas que el panel no puede impedir: **42** (para el Guardián o para el código de la web)

## Reglas

| Campo | Regla | Por qué | De dónde sale |
|---|---|---|---|
| `(todo el panel)` | conservar al guardar lo que el panel no muestra (`settings.content.merge`) | al guardar, Pages CMS borra lo que el panel no describe: Découvrir Ajat › kind, Piscine municipale › kind, Mentions légales › kind, Mentions légales › draft, Politique de confidentialité › kind, Politique de confidentialité › draft… | datos de la web |
| `acte-naissance.order` | número mínimo -9007199254740991 | la web no admite menos de -9007199254740991 | esquema de la web |
| `salle-des-fetes.salle.capacity` | número mínimo 1 | la web no admite menos de 1 | esquema de la web |
| `liens.liens.items` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `environs.order` | número mínimo -9007199254740991 | la web no admite menos de -9007199254740991 | esquema de la web |
| `environs.cover.image` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `environs.cover.alt` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `environs.cover.alt` | mínimo 10 letras | la web exige al menos 10 letras | esquema de la web |
| `environs.cover.credit.licenseUrl` | formato: Escribe un enlace que empiece por https:// (`^https?://\S+$`) | la web exige un enlace completo | esquema de la web |
| `environs.cover.credit.sourceUrl` | formato: Escribe un enlace que empiece por https:// (`^https?://\S+$`) | la web exige un enlace completo | esquema de la web |
| `piscine.title` | mínimo 3 letras | la web exige al menos 3 letras | esquema de la web |
| `piscine.title` | máximo 120 letras | la web admite como mucho 120 letras | esquema de la web |
| `mentions-legales.title` | mínimo 3 letras | la web exige al menos 3 letras | esquema de la web |
| `mentions-legales.title` | máximo 120 letras | la web admite como mucho 120 letras | esquema de la web |
| `confidentialite.title` | mínimo 3 letras | la web exige al menos 3 letras | esquema de la web |
| `confidentialite.title` | máximo 120 letras | la web admite como mucho 120 letras | esquema de la web |
| `accessibilite.title` | mínimo 3 letras | la web exige al menos 3 letras | esquema de la web |
| `accessibilite.title` | máximo 120 letras | la web admite como mucho 120 letras | esquema de la web |
| `visuels.accueil.image` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `visuels.mairie.image` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `visuels.salle.image` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `mairie.mairie.name` | mínimo 3 letras | la web exige al menos 3 letras | esquema de la web |
| `mairie.mairie.address` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `mairie.mairie.address.postalCode` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^\d{5}$`) | la web exige este formato | esquema de la web |
| `mairie.mairie.phone` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^0\d( ?\d{2}){4}$`) | la web exige este formato | esquema de la web |
| `mairie.mairie.email` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$`) | la web exige este formato | esquema de la web |
| `mairie.mairie.hours` | obligatorio | la web lo exige y, si falta, no se publica | esquema de la web |
| `mairie.mairie.hours.mardi[0].open` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^([01]\d\|2[0-3]):[0-5]\d$`) | la web exige este formato | esquema de la web |
| `mairie.mairie.hours.mardi[0].close` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^([01]\d\|2[0-3]):[0-5]\d$`) | la web exige este formato | esquema de la web |
| `mairie.mairie.hours.jeudi[0].open` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^([01]\d\|2[0-3]):[0-5]\d$`) | la web exige este formato | esquema de la web |
| `mairie.mairie.hours.jeudi[0].close` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^([01]\d\|2[0-3]):[0-5]\d$`) | la web exige este formato | esquema de la web |
| `mairie.mairie.hours.vendredi[0].open` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^([01]\d\|2[0-3]):[0-5]\d$`) | la web exige este formato | esquema de la web |
| `mairie.mairie.hours.vendredi[0].close` | formato: Formato no válido: mira el ejemplo de la etiqueta (`^([01]\d\|2[0-3]):[0-5]\d$`) | la web exige este formato | esquema de la web |
| `liens.liens.items` | al menos 1 elemento | si la lista se queda vacía, la web se niega a publicar | prueba |
| `environs.cover.alt` | formato: No puede quedar en blanco (`^(?!\s*$)[\s\S]+$`) | si se escriben solo espacios, la web se niega a publicar | prueba |
| `environs.cover.credit.author` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `environs.cover.credit.licenseUrl` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `visuels.accueil.credit.author` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `visuels.accueil.credit.licenseUrl` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `visuels.mairie.credit.author` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `visuels.mairie.credit.licenseUrl` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `visuels.salle.credit.author` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `visuels.salle.credit.licenseUrl` | obligatorio | si se deja vacío, la web se niega a publicar | prueba |
| `mairie.mairie` | obligatorio | si se vacía el bloque entero, la publicación se cae | prueba |
| `environs.cover.credit.license` | formato: Ninguna palabra de más de 57 letras seguidas (`^(?![\s\S]*\S{58})[\s\S]*$`) | una palabra o enlace de más de 57 letras seguidas se sale de la pantalla en el móvil | prueba |
| `visuels.mairie.credit.license` | formato: Ninguna palabra de más de 57 letras seguidas (`^(?![\s\S]*\S{58})[\s\S]*$`) | una palabra o enlace de más de 57 letras seguidas se sale de la pantalla en el móvil | prueba |
| `visuels.salle.credit.license` | formato: Ninguna palabra de más de 57 letras seguidas (`^(?![\s\S]*\S{58})[\s\S]*$`) | una palabra o enlace de más de 57 letras seguidas se sale de la pantalla en el móvil | prueba |
| `ouverture-du-nouveau-site.body` | formato: Ninguna palabra de más de 98 letras seguidas (`^(?![\s\S]*\S{99})[\s\S]*$`) | una palabra o enlace de más de 98 letras seguidas se sale de la pantalla en el móvil | prueba |
| `acte-naissance.body` | formato: Ninguna palabra de más de 98 letras seguidas (`^(?![\s\S]*\S{99})[\s\S]*$`) | una palabra o enlace de más de 98 letras seguidas se sale de la pantalla en el móvil | prueba |
| `liens.liens.items[0].label` | formato: Ninguna palabra de más de 40 letras seguidas (`^(?![\s\S]*\S{41})[\s\S]*$`) | una palabra o enlace de más de 40 letras seguidas se sale de la pantalla en el móvil | prueba |
| `ouverture-du-nouveau-site.title` | formato: Ninguna palabra de más de 29 letras seguidas (`^(?![\s\S]*\S{30})[\s\S]*$`) | una palabra o enlace de más de 29 letras seguidas se sale de la pantalla en el móvil | prueba |
| `environs.body` | formato: Ninguna palabra de más de 98 letras seguidas (`^(?![\s\S]*\S{99})[\s\S]*$`) | una palabra o enlace de más de 98 letras seguidas se sale de la pantalla en el móvil | prueba |
| `mairie.mairie.name` | formato: Ninguna palabra de más de 45 letras seguidas (`^(?![\s\S]*\S{46})[\s\S]*$`) | una palabra o enlace de más de 45 letras seguidas se sale de la pantalla en el móvil | prueba |
| `piscine.body` | formato: Ninguna palabra de más de 98 letras seguidas (`^(?![\s\S]*\S{99})[\s\S]*$`) | una palabra o enlace de más de 98 letras seguidas se sale de la pantalla en el móvil | prueba |
| `mentions-legales.body` | formato: Ninguna palabra de más de 98 letras seguidas (`^(?![\s\S]*\S{99})[\s\S]*$`) | una palabra o enlace de más de 98 letras seguidas se sale de la pantalla en el móvil | prueba |
| `acte-naissance.title` | formato: Ninguna palabra de más de 40 letras seguidas (`^(?![\s\S]*\S{41})[\s\S]*$`) | una palabra o enlace de más de 40 letras seguidas se sale de la pantalla en el móvil | prueba |
| `accessibilite.body` | formato: Ninguna palabra de más de 98 letras seguidas (`^(?![\s\S]*\S{99})[\s\S]*$`) | una palabra o enlace de más de 98 letras seguidas se sale de la pantalla en el móvil | prueba |
| `confidentialite.body` | formato: Ninguna palabra de más de 98 letras seguidas (`^(?![\s\S]*\S{99})[\s\S]*$`) | una palabra o enlace de más de 98 letras seguidas se sale de la pantalla en el móvil | prueba |
| `visuels.accueil.credit.license` | formato: Ninguna palabra de más de 38 letras seguidas (`^(?![\s\S]*\S{39})[\s\S]*$`) | una palabra o enlace de más de 38 letras seguidas se sale de la pantalla en el móvil | prueba |
| `ouverture-du-nouveau-site.summary` | formato: Ninguna palabra de más de 43 letras seguidas (`^(?![\s\S]*\S{44})[\s\S]*$`) | una palabra o enlace de más de 43 letras seguidas se sale de la pantalla en el móvil | prueba |
| `mairie.mairie.hoursNote` | formato: Ninguna palabra de más de 31 letras seguidas (`^(?![\s\S]*\S{32})[\s\S]*$`) | una palabra o enlace de más de 31 letras seguidas se sale de la pantalla en el móvil | prueba |
| `environs.title` | formato: Ninguna palabra de más de 40 letras seguidas (`^(?![\s\S]*\S{41})[\s\S]*$`) | una palabra o enlace de más de 40 letras seguidas se sale de la pantalla en el móvil | prueba |
| `mairie.mairie.address.street` | formato: Ninguna palabra de más de 40 letras seguidas (`^(?![\s\S]*\S{41})[\s\S]*$`) | una palabra o enlace de más de 40 letras seguidas se sale de la pantalla en el móvil | prueba |
| `mairie.mairie.address.city` | formato: Ninguna palabra de más de 41 letras seguidas (`^(?![\s\S]*\S{42})[\s\S]*$`) | una palabra o enlace de más de 41 letras seguidas se sale de la pantalla en el móvil | prueba |

## Lo que el panel no puede impedir

| Campo | Qué pasa | Arreglo |
|---|---|---|
| `Découvrir Ajat › kind` | está en 3 archivos y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Piscine municipale › kind` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Mentions légales › kind` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Mentions légales › draft` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Politique de confidentialité › kind` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Politique de confidentialité › draft` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Déclaration d'accessibilité › kind` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `Déclaration d'accessibilité › draft` | está en 1 archivo y no en el panel: Pages CMS lo borra al guardar | «settings: content: merge: true» (propuesto) o añadirlo al panel como campo oculto («hidden: true») |
| `acte-naissance.order` | la web solo admite números enteros y el panel deja poner decimales | que el generador redondee, o avisar en la descripción del campo; Pages CMS no tiene opción para exigir enteros |
| `salle-des-fetes.salle.capacity` | la web solo admite números enteros y el panel deja poner decimales | que el generador redondee, o avisar en la descripción del campo; Pages CMS no tiene opción para exigir enteros |
| `environs.order` | la web solo admite números enteros y el panel deja poner decimales | que el generador redondee, o avisar en la descripción del campo; Pages CMS no tiene opción para exigir enteros |
| `acte-naissance.order` | con un número con decimales, la web se niega a publicar | el generador debe redondearlo, o explicarlo en la descripción del campo |
| `salle-des-fetes.salle.capacity` | con un número con decimales, la web se niega a publicar | el generador debe redondearlo, o explicarlo en la descripción del campo |
| `environs.order` | con un número con decimales, la web se niega a publicar | el generador debe redondearlo, o explicarlo en la descripción del campo |
| `environs.cover.image` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `environs.cover.image` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `visuels.accueil.image` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `visuels.accueil.image` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `visuels.mairie.image` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `visuels.mairie.image` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `visuels.salle.image` | si se sube un archivo de texto con nombre de foto, la publicación se cae | Guardián: abrir cada foto subida antes de publicar (el panel solo mira la extensión) |
| `visuels.salle.image` | si se borra una foto que aún se usa, la publicación se cae | Guardián: comprobar antes de publicar que todas las fotos existen |
| `environs.cover.credit.license` | las palabras largas se salen de la pantalla (a partir de 58 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `visuels.mairie.credit.license` | las palabras largas se salen de la pantalla (a partir de 58 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `visuels.salle.credit.license` | las palabras largas se salen de la pantalla (a partir de 58 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `ouverture-du-nouveau-site.body` | las palabras largas se salen de la pantalla (a partir de 99 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `acte-naissance.body` | las palabras largas se salen de la pantalla (a partir de 99 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `liens.liens.items[0].label` | las palabras largas se salen de la pantalla (a partir de 41 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `ouverture-du-nouveau-site.title` | las palabras largas se salen de la pantalla (a partir de 30 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `environs.body` | las palabras largas se salen de la pantalla (a partir de 99 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `mairie.mairie.name` | las palabras largas se salen de la pantalla (a partir de 46 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `piscine.body` | las palabras largas se salen de la pantalla (a partir de 99 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `mentions-legales.body` | las palabras largas se salen de la pantalla (a partir de 99 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `acte-naissance.title` | las palabras largas se salen de la pantalla (a partir de 41 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `accessibilite.body` | las palabras largas se salen de la pantalla (a partir de 99 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `confidentialite.body` | las palabras largas se salen de la pantalla (a partir de 99 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `visuels.accueil.credit.license` | las palabras largas se salen de la pantalla (a partir de 39 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `ouverture-du-nouveau-site.summary` | las palabras largas se salen de la pantalla (a partir de 44 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `mairie.mairie.hoursNote` | las palabras largas se salen de la pantalla (a partir de 32 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `environs.title` | las palabras largas se salen de la pantalla (a partir de 41 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `mairie.mairie.address.street` | las palabras largas se salen de la pantalla (a partir de 41 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
| `mairie.mairie.address.city` | las palabras largas se salen de la pantalla (a partir de 42 letras) | mejor arreglarlo en el CSS de la web con «overflow-wrap: anywhere» en ese texto; la regla del panel es el parche |
