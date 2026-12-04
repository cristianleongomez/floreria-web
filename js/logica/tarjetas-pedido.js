/* ============================================================
   TARJETAS · lógica sin DOM: limpieza, validación y datos de la tarjeta
   La tarjeta se agrega a la caja de regalo (vistas/caja-regalo.js) y
   el administrador la imprime desde el panel (vistas/tarjeta-impresion.js).
   ============================================================ */
(function(){
  "use strict";

  const MAX_LINEAS = 4;
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const porId = (lista, id) => lista.find(x => x.id === id) || null;
  const linea = s => String(s || "").trim().replace(/\s+/g, " ");

  /* La dedicatoria no puede desbordar la tarjeta: máximo de caracteres y de renglones */
  function limpiarDedicatoria(texto){
    const lineas = String(texto || "").replace(/\r/g, "").replace(/\n{2,}/g, "\n").split("\n");
    if(lineas.length > MAX_LINEAS) lineas.splice(MAX_LINEAS - 1, lineas.length, lineas.slice(MAX_LINEAS - 1).join(" "));
    return lineas.join("\n").slice(0, TARJETA_MAX);
  }

  /** Devuelve [{campo, mensaje}]. Solo la dedicatoria es obligatoria. */
  function validar(p){
    const e = [];
    if(!porId(TARJETA_ESTILOS, p.estilo)) e.push({campo:"estilo", mensaje:"Elige un estilo de tarjeta."});
    if(!limpiarDedicatoria(p.dedicatoria).trim()) e.push({campo:"dedicatoria", mensaje:"Escribe la dedicatoria o elige una de las frases."});
    return e;
  }

  /** Datos limpios que se guardan en la caja y en el pedido. */
  const datos = p => ({estilo:p.estilo, ocasion:p.ocasion, dedicatoria:limpiarDedicatoria(p.dedicatoria).trim(), para:linea(p.para), de:linea(p.de)});

  /** Identificador estable: la misma tarjeta agregada dos veces suma una unidad, no una línea nueva. */
  function idDe(t){
    const s = [t.estilo, t.dedicatoria, t.para, t.de].join("|");
    let h = 0; for(let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return "tj-" + (h >>> 0).toString(36);
  }

  window.TarjetasPedido = Object.freeze({MAX_LINEAS, money, porId, linea, limpiarDedicatoria, validar, datos, idDe});
})();
