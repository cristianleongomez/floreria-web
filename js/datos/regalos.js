/* Detalles extra de la caja de regalo */
const EXTRAS = [
  {id:"x-choc6",  n:"Chocolates en corazón", d:"Caja de 6 bombones",  p:22000, ico:{t:"h"}},
  {id:"x-choc12", n:"Chocolates en corazón", d:"Caja de 12 bombones", p:38000, ico:{t:"h"}},
  {id:"x-choc24", n:"Chocolates en corazón", d:"Caja de 24 bombones", p:65000, ico:{t:"h"}},
  {id:"x-globo",  n:"Globo metalizado",      d:"Con mensaje a elegir", p:12000, ico:{t:"e", v:"🎈"}},
  {id:"x-vela",   n:"Vela aromática",        d:"En frasco de vidrio",  p:20000, ico:{t:"e", v:"🕯️"}}
];

/* Productos de la vitrina derecha */
/* ====== EDITA ESTOS DATOS (nombres y precios de ejemplo) ====== */
// cx, cy, r = centro y radio del recorte en la foto (846 × 1024 px)
const PRODUCTOS_VITRINA = [
  {c:"Globos y flores", n:"Globo de cumpleaños",         cx:632,cy:50, r:58, p:14000, t:"Globo metalizado con varita", d:"Con mensaje de Feliz cumpleaños"},
  {c:"Globos y flores", n:"Globo de corazón",            cx:585,cy:148,r:50, p:13000, t:"Globo metalizado con varita", d:"En forma de corazón"},
  {c:"Globos y flores", n:"Globo plateado",              cx:716,cy:122,r:58, p:14000, t:"Globo metalizado con varita", d:"Con mensaje de aniversario"},
  {c:"Globos y flores", n:"Globo corazón rojo",          cx:606,cy:208,r:42, p:13000, t:"Globo metalizado con varita", d:"Rojo, ideal para San Valentín"},
  {c:"Globos y flores", n:"Canasta de globos",           cx:705,cy:318,r:82, p:48000, t:"Canasta de mimbre con globos", d:"Canasta decorada para sorprender"},
  {c:"Globos y flores", n:"Florero blanco con varitas",  cx:472,cy:318,r:82, p:36000, t:"Florero de metal blanco", d:"Con varitas decorativas para armar tu arreglo"},
  {c:"Globos y flores", n:"Rosa decorativa",             cx:305,cy:262,r:62, p:15000, t:"Rosa de tela con tallo largo", d:"Decoración que no se marchita"},
  {c:"Tazas y copas",   n:"Taza naranja Feliz día",      cx:68, cy:548,r:48, p:18000, t:"Taza de cerámica pintada", d:"Con mensaje colorido"},
  {c:"Tazas y copas",   n:"Taza celeste Feliz día",      cx:152,cy:548,r:48, p:18000, t:"Taza de cerámica pintada", d:"Con mensaje colorido"},
  {c:"Tazas y copas",   n:"Taza lila Feliz día",         cx:232,cy:548,r:48, p:18000, t:"Taza de cerámica pintada", d:"Con mensaje colorido"},
  {c:"Tazas y copas",   n:"Taza amarilla Feliz día",     cx:388,cy:548,r:52, p:18000, t:"Taza de cerámica pintada", d:"Con mensaje colorido"},
  {c:"Tazas y copas",   n:"Taza ilustrada",              cx:498,cy:548,r:44, p:19000, t:"Taza de cerámica con dibujo", d:"Dibujo divertido para toda edad"},
  {c:"Tazas y copas",   n:"Taza del ratón",              cx:582,cy:545,r:52, p:19000, t:"Taza de cerámica con personaje", d:"Un clásico para los más chicos"},
  {c:"Tazas y copas",   n:"Copa decorada",               cx:665,cy:515,r:58, p:22000, t:"Copa de vidrio con diseño", d:"Perfecta para brindar un detalle"},
  {c:"Tazas y copas",   n:"Jarra naranja con escudo",    cx:72, cy:705,r:50, p:24000, t:"Jarra de vidrio con diseño", d:"Ideal para los hinchas"},
  {c:"Tazas y copas",   n:"Jarra verde con escudo",      cx:168,cy:705,r:50, p:24000, t:"Jarra de vidrio con diseño", d:"Ideal para los hinchas"},
  {c:"Tazas y copas",   n:"Jarra roja con escudo",       cx:268,cy:705,r:50, p:24000, t:"Jarra de vidrio con diseño", d:"Ideal para los hinchas"},
  {c:"Tazas y copas",   n:"Jarra blanca con escudo",     cx:366,cy:705,r:50, p:24000, t:"Jarra de vidrio con diseño", d:"Ideal para los hinchas"},
  {c:"Cajas de regalo", n:"Caja redonda lila con lazo",  cx:775,cy:535,r:72, p:30000, t:"Caja redonda con lazo", d:"Para llenar de detalles o chocolates"},
  {c:"Cajas de regalo", n:"Caja corazón menta",          cx:506,cy:708,r:56, p:26000, t:"Caja en forma de corazón", d:"Con cinta decorativa"},
  {c:"Cajas de regalo", n:"Caja corazón chocolate",      cx:628,cy:702,r:62, p:26000, t:"Caja en forma de corazón", d:"En tono café con lazo"},
  {c:"Cajas de regalo", n:"Caja corazón celeste",        cx:782,cy:705,r:58, p:26000, t:"Caja en forma de corazón", d:"Con cinta decorativa"},
  {c:"Cajas de regalo", n:"Caja corazón negra",          cx:82, cy:880,r:62, p:28000, t:"Caja en forma de corazón", d:"Elegante, con lazo"},
  {c:"Cajas de regalo", n:"Caja corazón verde claro",    cx:220,cy:880,r:66, p:28000, t:"Caja en forma de corazón", d:"Con cinta decorativa"},
  {c:"Cajas de regalo", n:"Caja corazón roja",           cx:346,cy:880,r:66, p:28000, t:"Caja en forma de corazón", d:"Roja, con lazo"},
  {c:"Cajas de regalo", n:"Caja corazón menta grande",   cx:520,cy:865,r:72, p:34000, t:"Caja en forma de corazón grande", d:"Con cinta decorativa"},
  {c:"Cajas de regalo", n:"Caja corazón azul con lazo",  cx:668,cy:875,r:72, p:34000, t:"Caja en forma de corazón grande", d:"Con lazo azul"},
  {c:"Cajas de regalo", n:"Caja tarjeta de cumpleaños",  cx:780,cy:842,r:62, p:30000, t:"Caja decorada con mensaje", d:"Con diseño de Feliz cumpleaños"}
];
