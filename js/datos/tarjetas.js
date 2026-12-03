/* ============================================================
   TARJETAS Y PEDIDOS POR WHATSAPP · datos editables
   Los precios en COP son de ejemplo.
   ============================================================ */

/* Los arreglos salen de CATALOGO (datos/flores.js) y RAMOS (datos/ramos.js),
   para no escribir los precios dos veces. Para ofrecer algo que solo exista
   en las tarjetas, agrégalo a TARJETA_PRODUCTOS_PROPIOS. */
const TARJETA_PRODUCTOS_PROPIOS = [
  {id:"t-primavera", g:"Arreglos para regalar", n:"Arreglo Primavera",           e:"💐", p:75000,  d:"Flores de temporada en base decorada."},
  {id:"t-caja-rosas",g:"Arreglos para regalar", n:"Caja de rosas",               e:"🌹", p:98000,  d:"Rosas en caja con lazo."},
  {id:"t-desayuno",  g:"Arreglos para regalar", n:"Desayuno sorpresa con flores",e:"🧺", p:120000, d:"Canasta con detalle floral. Pedir con un día de anticipación."}
];

const TARJETA_PRODUCTOS = [
  ...TARJETA_PRODUCTOS_PROPIOS,
  ...RAMOS.map(r => ({id:r.id, g:"Ramos del jardín", n:r.n, e:r.e, p:r.p, d:r.d})),
  ...CATALOGO.flatMap(s => s.flores.map(f => ({id:"f-" + f.n, g:s.estante, n:f.n, e:f.e, p:f.p, d:f.d})))
];

/* marcado: true = viene seleccionado al abrir la página */
const TARJETA_ADICIONALES = [
  {id:"a-tarjeta", n:"Tarjeta impresa",     e:"💌", p:4000, d:"Imprimimos la tarjeta que diseñaste", marcado:true},
  {id:"a-lazo",    n:"Cinta / lazo",        e:"🎀", p:3000, d:"Lazo decorativo en el color disponible"},
  {id:"a-empaque", n:"Empaque de regalo",   e:"🎁", p:6000, d:"Papel y empaque especial"},
  {id:"a-progr",   n:"Entrega programada",  e:"⏰", p:8000, d:"Priorizamos la franja que elijas"}
];

/* El aspecto de cada estilo está en css/tarjetas.css (.tj-card--<id>) */
const TARJETA_ESTILOS = [
  {id:"clasica",   n:"Clásica Elegante",           adorno:"❦"},
  {id:"floral",    n:"Romántica Floral",           adorno:"🌸"},
  {id:"minimal",   n:"Minimalista Moderna",        adorno:"—"},
  {id:"fiesta",    n:"Celebración / Cumpleaños",   adorno:"🎉"}
];

/* Cada frase debe caber en TARJETA_MAX caracteres */
const TARJETA_MAX = 180;
const TARJETA_OCASIONES = [
  {id:"cumple", n:"Cumpleaños", frases:[
    "¡Feliz cumpleaños! Que este nuevo año venga lleno de alegrías, salud y sueños cumplidos.",
    "Hoy celebramos tu vida. Gracias por hacer la nuestra más bonita. ¡Feliz cumpleaños!",
    "Un año más para brillar. Que hoy te sientas tan especial como eres."]},
  {id:"aniversario", n:"Aniversario", frases:[
    "Cada día a tu lado es mi regalo favorito. ¡Feliz aniversario, mi amor!",
    "Gracias por caminar conmigo. Volvería a elegirte una y mil veces.",
    "Un año más de historias juntos, y las que nos faltan. Te amo."]},
  {id:"gracias", n:"Agradecimiento", frases:[
    "Gracias por estar siempre. Estas flores son una pequeña muestra de todo lo que te agradezco.",
    "Tu apoyo significó muchísimo para mí. ¡Mil gracias de corazón!",
    "Gracias por tu cariño y tu generosidad. Personas como tú hacen la diferencia."]},
  {id:"apoyo", n:"Condolencias / Apoyo", frases:[
    "Te acompañamos con todo el cariño en este momento. Un abrazo lleno de fortaleza.",
    "Que los buenos recuerdos te den consuelo. Estamos contigo.",
    "Cuentas con nosotros para lo que necesites. Con todo nuestro cariño."]},
  {id:"libre", n:"Sin motivo especial", frases:[
    "Pasaba por aquí para recordarte lo importante que eres para mí.",
    "No hace falta una fecha especial para decirte que te quiero.",
    "Unas flores para alegrarte el día. ¡Que lo disfrutes!"]}
];

/* fin = hora (0-23) en que termina la franja; sirve para no ofrecer franjas de hoy que ya pasaron */
const TARJETA_FRANJAS = [
  {id:"manana", n:"Mañana (8 a. m. – 12 m.)",  fin:12},
  {id:"tarde",  n:"Tarde (12 m. – 6 p. m.)",   fin:18},
  {id:"noche",  n:"Noche (6 – 8 p. m.)",       fin:20}
];
