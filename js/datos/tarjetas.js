/* ============================================================
   TARJETAS PARA LA CAJA DE REGALO · datos editables
   El precio en COP es de ejemplo.
   ============================================================ */

/* Valor de cada tarjeta. Se suma al total de la caja de regalo. */
const TARJETA_PRECIO = 4000;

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
