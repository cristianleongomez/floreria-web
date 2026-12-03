/* ============================================================
   PROMOS · lógica sin DOM: estado, vigencia, validación y mensaje
   ============================================================ */
(function(){
  "use strict";

  const MAX_STOCK = 9999;
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const linea = s => String(s || "").trim().replace(/\s+/g, " ");
  const ms = iso => iso ? Date.parse(iso) : NaN;

  /** Estado de una promo. El orden decide cuál se muestra cuando aplican varios. */
  function estado(p, ahora){
    const t = +ahora;
    if(!p.activa) return "pausada";
    if(p.stock <= 0) return "agotada";
    if(p.cierra && ms(p.cierra) <= t) return "finalizada";
    if(p.inicia && ms(p.inicia) > t) return "programada";
    return "activa";
  }
  const ESTADOS = Object.freeze({activa:"Activa", pausada:"Pausada", agotada:"Agotada", finalizada:"Finalizada", programada:"Programada"});

  /** Lo que ve el cliente: solo activas, primero las que cierran antes. */
  function vigentes(lista, ahora){
    const fin = p => p.cierra ? ms(p.cierra) : Infinity;
    return lista.filter(p => estado(p, ahora) === "activa")
      .sort((a, b) => (fin(a) === fin(b) ? 0 : fin(a) < fin(b) ? -1 : 1) || a.stock - b.stock);
  }

  const urgencia = (p, pocas) => p.stock > pocas ? "" : p.stock === 1 ? "¡Última unidad!" : `Últimas ${p.stock} unidades`;
  const ahorro = p => Math.round((1 - p.precio / p.precioNormal) * 100);

  function tiempoRestante(iso, ahora){
    const min = Math.ceil((ms(iso) - ahora) / 60000);
    if(!(min > 0)) return "";
    if(min < 60) return `Cierra en ${min} min`;
    if(min < 1440) return `Cierra en ${Math.floor(min / 60)} h ${min % 60} min`;
    const d = Math.floor(min / 1440);
    return `Cierra en ${d} ${d === 1 ? "día" : "días"}`;
  }

  /** Promo completa y coherente. Devuelve [{campo, mensaje}]. */
  function validarPromo(p){
    const e = [], falta = (campo, mensaje) => e.push({campo, mensaje});
    const entero = n => Number.isInteger(n) && n >= 0;
    if(!linea(p.titulo)) falta("titulo", "Escribe el nombre de la promo.");
    if(!PROMO_TIPOS.some(t => t.id === p.tipo)) falta("tipo", "Elige si es flash o de temporada.");
    if(!linea(p.etiqueta)) falta("etiqueta", "Escribe la etiqueta (por ejemplo, “Flash 24 horas”).");
    if(!entero(p.precio) || p.precio <= 0) falta("precio", "El precio de promo debe ser mayor que cero.");
    if(!entero(p.precioNormal) || !(p.precioNormal > p.precio)) falta("precioNormal", "El precio normal debe ser mayor que el de promo.");
    if(!entero(p.stock) || p.stock > MAX_STOCK) falta("stock", `El stock debe ser un número entero entre 0 y ${MAX_STOCK}.`);
    if(p.inicia && isNaN(ms(p.inicia))) falta("inicia", "La fecha de inicio no es válida.");
    if(p.cierra && isNaN(ms(p.cierra))) falta("cierra", "La fecha de cierre no es válida.");
    else if(p.inicia && p.cierra && ms(p.cierra) <= ms(p.inicia)) falta("cierra", "El cierre debe ser posterior al inicio.");
    return e;
  }

  function validarReserva(r, stock){
    const e = [], falta = (campo, mensaje) => e.push({campo, mensaje});
    if(!linea(r.nombre)) falta("nombre", "Escribe tu nombre.");
    const digitos = String(r.telefono || "").replace(/\D/g, "");
    if(digitos.length < 7 || digitos.length > 15 || /[^\d\s()+.-]/.test(r.telefono)) falta("telefono", "Escribe un teléfono válido (entre 7 y 15 números).");
    if(!Number.isInteger(r.cantidad) || r.cantidad < 1) falta("cantidad", "La cantidad mínima es 1.");
    else if(r.cantidad > stock) falta("cantidad", stock === 1 ? "Solo queda 1 unidad." : `Solo quedan ${stock} unidades.`);
    return e;
  }

  function horaBonita(hhmm){
    const m = /^(\d\d):(\d\d)$/.exec(hhmm || "");
    if(!m) return linea(hhmm);
    const h = +m[1];
    return `${h % 12 || 12}:${m[2]} ${h < 12 ? "a. m." : "p. m."}`;
  }

  function mensajeReserva(p, r, negocio){
    return [
      `🌷 *Reserva de promo — ${negocio}*`,
      "",
      `*${p.titulo}* (${p.etiqueta})`,
      `Cantidad: ${r.cantidad}`,
      `Precio por unidad: ${money(p.precio)} (antes ${money(p.precioNormal)})`,
      `*Total: ${money(p.precio * r.cantidad)}*`,
      "",
      `Nombre: ${linea(r.nombre)}`,
      `Teléfono: ${linea(r.telefono)}`,
      r.hora ? `Hora: ${horaBonita(r.hora)}` : null,
      linea(r.nota) ? `Nota: ${linea(r.nota)}` : null,
      "",
      "_Quedo pendiente de la confirmación de disponibilidad._"
    ].filter(x => x !== null).join("\n");
  }

  const enlaceWhatsApp = (numero, texto) => "https://wa.me/" + String(numero).replace(/\D/g, "") + "?text=" + encodeURIComponent(texto);

  window.PromosLogica = Object.freeze({MAX_STOCK, ESTADOS, money, linea, estado, vigentes, urgencia, ahorro, tiempoRestante, validarPromo, validarReserva, horaBonita, mensajeReserva, enlaceWhatsApp});
})();
