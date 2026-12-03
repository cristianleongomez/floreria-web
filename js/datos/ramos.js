/* ====== EDITA ESTOS DATOS (nombres, tamaños y precios de ejemplo) ====== */
const TALLAS_E = [
  {k:"Mini",    d:"Unas 7 flores",  p:48000},
  {k:"Clásico", d:"Unas 15 flores", p:89000},
  {k:"Grande",  d:"Unas 30 flores", p:160000}
];
const ETERNOS = [
  {id:"rosas",     n:"Ramo eterno de rosas rojas", cols:["#e63e55","#c9253f","#ff6f81"], paper:"#f6dfc8", f:1.00,
   d:"Rosas rojas hechas a mano, una a una, para un amor que no se marchita. El regalo que se queda para siempre."},
  {id:"girasoles", n:"Ramo eterno de girasoles",   cols:["#ffc61a","#ffa800","#ffe066"], paper:"#e8d3a8", f:0.95,
   d:"Girasoles amarillos hechos a mano que conservan su color todo el año. Alegría que dura."},
  {id:"tulipanes", n:"Ramo eterno de tulipanes",   cols:["#f06a9b","#c4337a","#ff9bc4"], paper:"#f2e1ea", f:1.00,
   d:"Tulipanes en tonos rosados, elegantes y delicados, hechos a mano con mucho cuidado."},
  {id:"pastel",    n:"Ramo eterno pastel",         cols:["#ffc2d6","#d9c2ff","#bfe3ff"], paper:"#fff1e6", f:1.05,
   d:"Una mezcla suave de rosa, lila y celeste. Dulce, tierno y perfecto para cualquier ocasión."},
  {id:"lila",      n:"Ramo eterno lila",           cols:["#a56bf0","#7d48c8","#c9a8ff"], paper:"#efe6fb", f:1.00,
   d:"Flores en tonos lila y morado, con un aire elegante y distinto. Un detalle muy especial."},
  {id:"multi",     n:"Ramo eterno multicolor",     cols:["#e63e55","#ffd23f","#5b8def","#ff8f2a","#a56bf0"], paper:"#f6e7c8", f:1.10,
   d:"Un ramo lleno de color, con flores de todos los tonos. Una fiesta que no se acaba."}
];
const DUR  = "Años: no se marchita";
const CUID = "Sin agua. Evitar sol directo y humedad";

/* Ramos de la sección «Flores en vivo» */
const RAMOS = [
  {id:"j-girasoles", n:"Ramo de girasoles",       e:"🌻", d:"Girasoles frescos con follaje",         p:55000},
  {id:"j-rosas",     n:"Ramo de rosas rojas",     e:"🌹", d:"Docena de rosas con papel kraft",       p:68000},
  {id:"j-peonias",   n:"Ramo de peonías",         e:"🌸", d:"Peonías rosadas de temporada",          p:85000},
  {id:"j-mixto",     n:"Ramo mixto del jardín",   e:"💐", d:"Girasoles, rosas y peonías",            p:95000}
];
