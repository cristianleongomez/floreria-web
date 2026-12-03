/* ============================================================
   PROMOS DE TEMPORADA Y FLASH · datos editables
   PROMOS_DEMO solo se usa la primera vez (o con "Restablecer promos demo").
   Después se administran en el panel, pestaña "Promos flash".
   ============================================================ */
const PROMO_TIPOS = [
  {id:"flash",     n:"Flash",     e:"⚡"},
  {id:"temporada", n:"Temporada", e:"🌼"}
];

/* Con estas unidades o menos aparece el aviso "Últimas N unidades" */
const PROMO_POCAS = 5;

/* cierraEnHoras: horas desde que se cargan los datos demo (0 = sin fecha de cierre). Precios en COP. */
const PROMOS_DEMO = [
  {titulo:"Semana de girasoles", tipo:"temporada", etiqueta:"Temporada de girasoles", emoji:"🌻",
   descripcion:"Ramo de 6 girasoles con follaje fresco, papel kraft y tarjeta.", precio:58000, precioNormal:72000, stock:12, cierraEnHoras:144, activa:true},
  {titulo:"Detalle express", tipo:"flash", etiqueta:"Flash 24 horas", emoji:"🌹",
   descripcion:"Tres rosas rojas, chocolates y mensaje. Pensado para sorprender hoy.", precio:39000, precioNormal:52000, stock:4, cierraEnHoras:24, activa:true},
  {titulo:"Caja sorpresa", tipo:"flash", etiqueta:"Cupos limitados", emoji:"🎁",
   descripcion:"Caja decorada con flores de temporada, un peluche pequeño y un detalle dulce.", precio:85000, precioNormal:105000, stock:8, cierraEnHoras:0, activa:true},
  {titulo:"Amor y amistad", tipo:"temporada", etiqueta:"Fecha especial", emoji:"💝",
   descripcion:"Ramo mixto en tonos rosados con globo de corazón.", precio:68000, precioNormal:82000, stock:10, cierraEnHoras:0, activa:false},
  {titulo:"Tulipanes del viernes", tipo:"flash", etiqueta:"Solo viernes", emoji:"🌷",
   descripcion:"Cinco tulipanes de color a elección según disponibilidad.", precio:48000, precioNormal:60000, stock:0, cierraEnHoras:0, activa:true}
];
