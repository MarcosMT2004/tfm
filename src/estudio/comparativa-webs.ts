// Las webs de la comparativa: dónde está cada campo que se cambia. Van aparte de los casos porque la app solo usa los casos.
import type { WebDeComparar } from "./comparativa-casos.js";

export const WEBS: WebDeComparar[] = [
  {
    id: "demo", web: "webs/demo.json", copia: "plantillas/demo", carpetaFotos: "img/subidas", ruta: (n) => `/img/subidas/${n}`,
    titulo: ["datos/inicio.json", "titulo"], parrafo: ["datos/inicio.json", "presentacion"], foto: ["datos/inicio.json", "foto"],
    enlace: ["datos/inicio.json", "correo"], enlaceMal: "hola casa-olmo.example", enlaceBien: "reservas@casa-olmo.example",
    dato: ["datos/inicio.json", "platos", 0, "precio"], datoMal: "650", datoBien: "7,00",
    lista: ["datos/inicio.json", "platos"], corto: ["datos/inicio.json", "lema"],
  },
  {
    id: "tierra-llana", web: "webs/tierra-llana.json", copia: "webs-de-prueba/tierra-llana", carpetaFotos: "img/subidas", ruta: (n) => `img/subidas/${n}`,
    titulo: ["datos/noticias.json", 0, "titulo"], parrafo: ["datos/camisetas.json", "modelos", 0, "descripcion"], foto: ["datos/noticias.json", 0, "foto"],
    enlace: ["datos/quienes.json", "persona_1", "instagram"], enlaceMal: "htps:/www.instagram.com/victorcortss", enlaceBien: "https://www.instagram.com/tierrallana/",
    dato: ["datos/camisetas.json", "en_mano"], datoMal: "1500 €", datoBien: "16 €",
    lista: ["datos/camisetas.json", "modelos"], corto: ["datos/revista.json", "titular"],
  },
  {
    id: "victorcorts", web: "webs/victorcorts.json", copia: "webs-de-prueba/victorcorts", carpetaFotos: "img/subidas", ruta: (n) => `/img/subidas/${n}`,
    titulo: ["datos/inicio.json", "titulo_presentacion"], parrafo: ["datos/inicio.json", "presentacion"], foto: ["datos/inicio.json", "sala", 0, "imagen"],
    enlace: ["datos/inicio.json", "email"], enlaceMal: "hola victorcorts.example", enlaceBien: "hola@victorcorts.example",
    dato: ["datos/inicio.json", "telefono"], datoMal: "60012345", datoBien: "600123456",
    lista: ["datos/inicio.json", "sala"], corto: ["datos/inicio.json", "sala", 0, "ficha"],
  },
  // De reserva: dos plantillas libres (startbootstrap-business-casual y -agency, MIT) con el panel que les pone
  // «Ponerle panel a una web»: npm run poner-panel -- --origen <clon> --salida webs-de-prueba/cafeteria --nombre "Cafetería"
  {
    id: "cafeteria", web: "webs-de-prueba/cafeteria/.guardian.json", copia: "webs-de-prueba/cafeteria", reserva: true, carpetaFotos: "publico/assets/img", ruta: (n) => `assets/img/${n}`,
    titulo: ["datos/index.json", "fresh_coffee_worth_drinking", "titulo"], parrafo: ["datos/index.json", "our_promise_to_you", "texto"], foto: ["datos/index.json", "fresh_coffee_worth_drinking", "foto"],
    dato: ["datos/store.json", "come_on_in_we_re_open", "texto_4"], datoMal: "(317) 585-846", datoBien: "(317) 585-8400",
    lista: ["datos/store.json", "come_on_in_we_re_open", "lista"], corto: ["datos/store.json", "come_on_in_we_re_open", "texto_3"],
  },
  {
    id: "agencia", web: "webs-de-prueba/agencia/.guardian.json", copia: "webs-de-prueba/agencia", reserva: true, carpetaFotos: "publico/assets/img/about", ruta: (n) => `assets/img/about/${n}`,
    titulo: ["datos/index.json", "services", "titulo"], parrafo: ["datos/index.json", "about", "texto"], foto: ["datos/index.json", "about", "foto"],
    lista: ["datos/index.json", "team", "lista"], corto: ["datos/index.json", "about", "titulo_4"],
  },
];
