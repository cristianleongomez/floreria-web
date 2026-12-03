/* Datos del negocio. Debe cargarse antes que los demás scripts. */

/* ====== AJUSTA ESTOS DATOS ====== */
const WHATSAPP = (function(){ try { var c = JSON.parse(localStorage.getItem("floristeria_cfg_v1") || "{}"); if(c.whatsapp && /^\d{10,15}$/.test(c.whatsapp)) return c.whatsapp; } catch(e){} return "573133154942"; })();   // tu número con indicativo, sin + ni espacios

/* ====== EDITA ESTOS DATOS ====== */
const SITIO = {
  nombre:   "Floristería D.J",
  telefono: (function(w){ return w.length === 12 && w.indexOf("57") === 0 ? "+57 " + w.slice(2,5) + " " + w.slice(5,8) + " " + w.slice(8) : "+" + w; })(WHATSAPP),
  whatsapp: (typeof WHATSAPP !== "undefined" ? WHATSAPP : "573000000000"),
  correo:   "@Floristeriadj7",
  direccion:"Esquina principal, tu barrio, tu ciudad",
  horario:  [["Lunes a sábado","8:00 a. m. – 7:00 p. m."],["Domingos y festivos","9:00 a. m. – 2:00 p. m."]],
  redes:    [["Instagram @Floristeriadj7","https://instagram.com/Floristeriadj7"],["WhatsApp",null]],
  historia: [   // texto de ejemplo: reemplázalo por la historia real
    {cuando:"Los inicios",       titulo:"Una idea y un balde de flores",   texto:"Todo empezó con una pasión sencilla: regalar color. Los primeros ramos se armaban a mano en una mesa pequeña, con flores elegidas una a una."},
    {cuando:"La esquina",        titulo:"Abrimos las puertas al barrio",   texto:"La tienda de la esquina se convirtió en punto de encuentro: vecinos, familias y curiosos que entraban por un ramo y se quedaban a conversar."},
    {cuando:"Crecimiento",       titulo:"Más flores, más ocasiones",       texto:"Llegaron los girasoles, las orquídeas, las plantas de interior y los pedidos para eventos. Aprendimos a escuchar cada historia detrás de cada arreglo."},
    {cuando:"Hoy",               titulo:"Nuestra tienda, ahora también en línea", texto:"Seguimos armando cada pedido a mano, y ahora puedes entrar a la tienda desde donde estés, mirar el catálogo y pedir por WhatsApp."}
  ]
};
/* ================================= */
