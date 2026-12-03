/* ============================================================
   TARJETAS Y PEDIDOS · lógica sin DOM: limpieza, total, validación y mensaje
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

  const adicionalesDe = p => TARJETA_ADICIONALES.filter(a => p.adicionales.includes(a.id));

  function total(p){
    const prod = porId(TARJETA_PRODUCTOS, p.producto);
    return (prod ? prod.p : 0) + adicionalesDe(p).reduce((s, a) => s + a.p, 0);
  }

  const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const franjaPasada = (franja, fecha, ahora) => fecha === isoLocal(ahora) && ahora.getHours() >= franja.fin;

  function fechaBonita(iso){
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("es-CO",{weekday:"long", day:"numeric", month:"long", year:"numeric"});
  }

  /** Datos mínimos para generar el pedido. Devuelve [{campo, mensaje}] en el orden del formulario. */
  function validar(p, ahora){
    const e = [], falta = (campo, mensaje) => e.push({campo, mensaje});
    if(!porId(TARJETA_PRODUCTOS, p.producto)) falta("producto", "Elige un producto o arreglo.");
    if(!linea(p.nombre)) falta("nombre", "Escribe tu nombre.");
    const digitos = String(p.telefono || "").replace(/\D/g, "");
    if(digitos.length < 7 || digitos.length > 15 || /[^\d\s()+.-]/.test(p.telefono)) falta("telefono", "Escribe un teléfono válido (entre 7 y 15 números).");
    if(!/^\d{4}-\d\d-\d\d$/.test(p.fecha)) falta("fecha", "Elige la fecha de entrega.");
    else if(p.fecha < isoLocal(ahora)) falta("fecha", "La fecha de entrega ya pasó.");
    const franja = porId(TARJETA_FRANJAS, p.franja);
    if(!franja) falta("franja", "Elige una franja horaria.");
    else if(franjaPasada(franja, p.fecha, ahora)) falta("franja", "Esa franja de hoy ya terminó. Elige otra franja u otro día.");
    if(p.entrega === "domicilio" && linea(p.direccion).length < 5) falta("direccion", "Escribe la dirección, el barrio o un punto de referencia.");
    return e;
  }

  /** Texto del pedido. Los datos que aún faltan se muestran como "(pendiente)". */
  function mensaje(p, negocio){
    const prod = porId(TARJETA_PRODUCTOS, p.producto), estilo = porId(TARJETA_ESTILOS, p.estilo), ocasion = porId(TARJETA_OCASIONES, p.ocasion);
    const franja = porId(TARJETA_FRANJAS, p.franja), pend = "(pendiente)";
    const dedicatoria = limpiarDedicatoria(p.dedicatoria).trim(), domicilio = p.entrega === "domicilio";
    const bloques = [
      [`🌷 *Nuevo pedido — ${negocio}*`],
      ["*PRODUCTO*",
        prod ? `• ${prod.n} — ${money(prod.p)}` : "• " + pend,
        linea(p.variante) && "   Variante o nota: " + linea(p.variante),
        ...adicionalesDe(p).map(a => `• ${a.n} — ${money(a.p)}`)],
      ["*TARJETA*",
        estilo && "Estilo: " + estilo.n,
        ocasion && "Ocasión: " + ocasion.n,
        linea(p.para) && "Para: " + linea(p.para),
        dedicatoria ? `Dedicatoria: “${dedicatoria}”` : "Sin dedicatoria",
        linea(p.de) && "Firma: " + linea(p.de)],
      ["*ENTREGA*",
        "Envía: " + (linea(p.nombre) || pend),
        "Teléfono: " + (linea(p.telefono) || pend),
        "Fecha: " + (p.fecha ? fechaBonita(p.fecha) : pend),
        "Franja: " + (franja ? franja.n : pend),
        domicilio ? "A domicilio: " + (linea(p.direccion) || pend) : "Recoge en la tienda",
        linea(p.notas) && "Notas: " + linea(p.notas)],
      [`*Total estimado: ${money(total(p))}*`, domicilio && "_El valor del domicilio se confirma por este chat._"]
    ];
    return bloques.map(b => b.filter(Boolean).join("\n")).join("\n\n");
  }

  const enlaceWhatsApp = (numero, texto) => "https://wa.me/" + String(numero).replace(/\D/g, "") + "?text=" + encodeURIComponent(texto);

  window.TarjetasPedido = Object.freeze({MAX_LINEAS, money, porId, linea, limpiarDedicatoria, adicionalesDe, total, isoLocal, franjaPasada, validar, mensaje, enlaceWhatsApp});
})();
