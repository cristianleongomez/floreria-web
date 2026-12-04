/* ============================================================
   IMPRESIÓN DE TARJETAS · solo para el administrador
   Dibuja la tarjeta de un pedido en #tj-print y abre el diálogo de impresión
   (los estilos de css/tarjetas.css ocultan todo lo demás al imprimir).
   Lo usa el botón "Imprimir tarjeta" de cada pedido en logica/admin.js.
   ============================================================ */
(function(){
  "use strict";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function quitar(){
    const h = document.getElementById("tj-print"); if(h) h.remove();
    document.body.classList.remove("tj-imprimiendo");
  }

  /* Reduce la letra hasta que el texto quepa, igual que la vista previa del cliente */
  function ajustar(tarjeta){
    const cuerpo = tarjeta.querySelector(".tj-cuerpo");
    let k = 1; tarjeta.style.setProperty("--k", k);
    while(k > .4 && (cuerpo.scrollHeight > cuerpo.clientHeight + 1 || cuerpo.scrollWidth > cuerpo.clientWidth + 1)){ k -= .05; tarjeta.style.setProperty("--k", k.toFixed(2)); }
  }

  /** t = {estilo, dedicatoria, para, de}; copias = cuántas hojas */
  function imprimir(t, copias){
    const estilo = TARJETA_ESTILOS.find(s => s.id === t.estilo) || TARJETA_ESTILOS[0], marca = (window.DJ && DJ.SITIO && DJ.SITIO.nombre) || "";
    quitar();
    const hoja = document.createElement("div"); hoja.id = "tj-print";
    const una = `<div class="tj-card tj-card--${esc(estilo.id)}"><i class="tj-adorno tj-adorno--a" aria-hidden="true">${esc(estilo.adorno)}</i><i class="tj-adorno tj-adorno--b" aria-hidden="true">${esc(estilo.adorno)}</i>
      <div class="tj-cuerpo">${t.para ? `<p class="tj-para">Para: ${esc(t.para)}</p>` : ""}<p class="tj-texto">${esc(t.dedicatoria)}</p>${t.de ? `<p class="tj-de">De: ${esc(t.de)}</p>` : ""}</div>
      <p class="tj-marca">${esc(marca)}</p></div>`;
    hoja.innerHTML = una.repeat(Math.max(1, Math.min(+copias || 1, 20)));
    document.body.appendChild(hoja); document.body.classList.add("tj-imprimiendo");
    hoja.querySelectorAll(".tj-card").forEach(ajustar);
    window.addEventListener("afterprint", quitar, {once:true});
    window.print();
  }

  window.TarjetaImpresion = Object.freeze({imprimir});
})();
