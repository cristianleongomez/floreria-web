/* ============================================================
   ICONOS en SVG en línea, con el trazo del estilo Lucide.
   window.DJIconos(nombre) devuelve el <svg>; no usa librerías.
   ============================================================ */
(function(){
  "use strict";
  const P = {
    casa:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    tienda:'<path d="M4 4h16l1 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M5 13v8h14v-8"/><path d="M9 21v-5h6v5"/>',
    flor:'<circle cx="12" cy="12" r="2.6"/><path d="M12 9.4V6a3 3 0 1 1 3.4 3M14.6 12H18a3 3 0 1 1-3 3.4M12 14.6V18a3 3 0 1 1-3.4-3M9.4 12H6a3 3 0 1 1 3-3.4"/>',
    etiqueta:'<path d="M3 3h8l10 10-8 8L3 11Z"/><circle cx="7.8" cy="7.8" r="1.4"/>',
    carta:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    corazon:'<path d="M12 20S3 14.5 3 8.7A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 9 2.2C21 14.5 12 20 12 20Z"/>',
    libro:'<path d="M4 4h5a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2.5H4Z"/><path d="M20 4h-5a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2.5H20Z"/>',
    panel:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    lupa:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    mas:'<path d="M12 5v14M5 12h14"/>',
    flecha:'<path d="M5 12h14M13 6l6 6-6 6"/>',
    volver:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
    puerta:'<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/><circle cx="15" cy="12" r="1"/>',
    caja:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8c-2-5-7-5-6-2 .5 1.5 3 2 6 2Zm0 0c2-5 7-5 6-2-.5 1.5-3 2-6 2Z"/>',
    ajustes:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    usuarios:'<circle cx="9" cy="8" r="3.5"/><path d="M3 21v-1a6 6 0 0 1 12 0v1"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.4a6 6 0 0 1 3 5.6v1"/>',
    bolsa:'<path d="M6 7h12l1.5 14h-15Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
    recibo:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6"/>',
    dinero:'<path d="M12 3v18"/><path d="M16.5 7c-1-1.3-2.6-2-4.5-2-2.5 0-4.5 1.3-4.5 3.4C7.500 13 17 11 17 15.600c0 2.100-2.200 3.400-5 3.400-2.100 0-3.900-.8-4.9-2.3"/>',
    sube:'<path d="M7 17 17 7M9 7h8v8"/>'
  };
  window.DJIconos = (nombre, clase) => `<svg class="ico-l${clase ? " " + clase : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[nombre] || P.flor}</svg>`;
})();
