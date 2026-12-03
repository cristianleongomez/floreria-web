/* ============================================================
   PROMOS · catálogo público (#promos), reserva rápida y ayudas de interfaz
   Datos en datos/promos.js, reglas en logica/promos.js.
   Los modales viven en <body>. Todo <button> que no envíe un formulario
   lleva type="button": logica/admin.js reenvía los envíos de toda la página.
   ============================================================ */
(function(){
  "use strict";
  const page = document.querySelector("#pg-promos"), L = window.PromosLogica, S = window.promosService;
  if(!page || !L || !S || !window.DJ) return;
  const q = (s, r) => (r || page).querySelector(s);
  const qa = (s, r) => [...(r || page).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const {money} = L, SITIO = DJ.SITIO;

  /* ---------- Modal accesible (lo usa también la gestión) ---------- */
  let capa = null, volverA = null;
  function cerrarModal(){
    if(!capa) return;
    capa.remove(); capa = null;
    if(volverA && volverA.isConnected && volverA.offsetParent) volverA.focus({preventScroll:true});
  }
  function modal(titulo, cuerpo){
    const origen = capa ? volverA : document.activeElement;
    cerrarModal(); volverA = origen;
    capa = document.createElement("div"); capa.className = "pm-capa";
    capa.innerHTML = `<div class="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm-tit" tabindex="-1">
      <div class="pm-head"><h3 id="pm-tit">${esc(titulo)}</h3><button type="button" class="pm-x" data-pm="cerrar" aria-label="Cerrar">✕</button></div>${cuerpo}</div>`;
    capa.addEventListener("click", e => { if(e.target.closest('[data-pm="cerrar"]')) cerrarModal(); });
    document.body.appendChild(capa);
    capa.firstElementChild.focus();
    return capa;
  }
  document.addEventListener("keydown", e => {
    if(!capa) return;
    if(e.key === "Escape"){ cerrarModal(); return; }
    if(e.key !== "Tab") return;
    const f = qa('button,input,select,textarea,a[href]', capa).filter(x => !x.disabled && x.offsetParent);
    const i = f.indexOf(document.activeElement);
    if(e.shiftKey && i <= 0){ e.preventDefault(); f[f.length - 1].focus(); }
    else if(!e.shiftKey && (i < 0 || i === f.length - 1)){ e.preventDefault(); f[0].focus(); }
  });
  window.addEventListener("hashchange", cerrarModal);

  function marcarErrores(form, caja, errores, texto){
    qa("[aria-invalid]", form).forEach(x => x.removeAttribute("aria-invalid"));
    errores.forEach(e => { const el = form.elements[e.campo]; if(el && el.setAttribute) el.setAttribute("aria-invalid", "true"); });
    caja.textContent = texto || errores.map(e => e.mensaje).join(" ");
    caja.classList.toggle("show", !!caja.textContent);
    if(errores.length && form.elements[errores[0].campo]) form.elements[errores[0].campo].focus();
  }

  window.PromosUI = Object.freeze({esc, modal, cerrarModal, marcarErrores});

  /* ---------- Catálogo ---------- */
  const grid = q("#promo-grid"), aviso = q("#promo-msg"), insignia = document.querySelector("#promo-badge");
  let promos = [], firma = null, fallo = "";
  const tipoDe = p => PROMO_TIPOS.find(t => t.id === p.tipo) || PROMO_TIPOS[0];

  function tarjeta(p){
    const t = tipoDe(p), urg = L.urgencia(p, PROMO_POCAS);
    return `<article class="promo promo--${esc(t.id)}">
      <div class="promo-arte"><span class="promo-emoji" aria-hidden="true">${esc(p.emoji)}</span>
        <span class="promo-tag"><i aria-hidden="true">${esc(t.e)}</i> ${esc(p.etiqueta)}</span>
        <span class="promo-dto">−${L.ahorro(p)}%</span></div>
      <div class="promo-info">
        <h3>${esc(p.titulo)}</h3>
        ${p.descripcion ? `<p class="promo-desc">${esc(p.descripcion)}</p>` : ""}
        <p class="promo-precio"><b><span class="pm-sr">Precio de promo: </span>${money(p.precio)}</b> <s><span class="pm-sr">Precio normal: </span>${money(p.precioNormal)}</s></p>
        <p class="promo-meta">${urg ? `<span class="promo-urg">🔥 ${esc(urg)}</span>` : `<span>${p.stock} unidades disponibles</span>`}
          ${p.cierra ? `<span class="promo-reloj" data-cierra="${esc(p.cierra)}">⏳ ${esc(L.tiempoRestante(p.cierra, Date.now()))}</span>` : ""}</p>
        <button type="button" class="btn promo-btn" data-reservar="${esc(p.id)}" aria-label="${esc(p.boton + ": " + p.titulo)}">${esc(p.boton)}</button>
        ${p.demo ? `<small class="promo-demo">Promo de ejemplo</small>` : ""}
      </div></article>`;
  }

  function pintar(){
    const ver = L.vigentes(promos, Date.now()), n = ver.length;
    if(insignia){ insignia.textContent = n || ""; insignia.hidden = !n; }
    /* Solo se vuelve a dibujar si cambió algo: así no se pierde el foco */
    const nueva = fallo || JSON.stringify(ver);
    if(nueva !== firma){
      firma = nueva;
      const activo = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.reservar : null;
      grid.innerHTML = fallo ? `<div class="promo-vacio"><b>No pudimos cargar las promos.</b><p>Escríbenos por WhatsApp y te contamos qué hay disponible.</p></div>`
        : n ? ver.map(tarjeta).join("")
        : `<div class="promo-vacio"><span aria-hidden="true">🌷</span><b>Ahora no hay promos activas</b><p>Pronto habrá novedades. Mientras tanto, puedes armar tu regalo o escribirnos.</p>
            <div class="actions"><a class="btn" href="#contacto" data-r="contacto">Armar mi regalo</a><a class="btn ghost" href="${esc("https://wa.me/" + SITIO.whatsapp)}" target="_blank" rel="noopener">Escribir por WhatsApp</a></div></div>`;
      if(activo){ const b = qa("[data-reservar]", grid).find(x => x.dataset.reservar === activo); if(b) b.focus({preventScroll:true}); }
    }
    qa("[data-cierra]", grid).forEach(el => el.textContent = "⏳ " + L.tiempoRestante(el.dataset.cierra, Date.now()));
  }

  let pedido = 0, cargado = false;
  async function refrescar(){
    const turno = ++pedido;
    try { const lista = await S.list(); if(turno !== pedido) return; promos = lista; fallo = ""; cargado = true; }
    /* Si falla una actualización se conserva lo que ya se veía; reservar vuelve a comprobarlo */
    catch(e){ console.error(e); if(turno !== pedido) return; if(!cargado || !S.remoto){ promos = []; fallo = e.message; } }
    pintar();
  }

  /* ---------- Reserva rápida ---------- */
  function abrirReserva(id){
    const p = L.vigentes(promos, Date.now()).find(x => x.id === id);
    if(!p){ avisar("Esa promo ya no está disponible."); refrescar(); return; }
    const c = modal("Reserva rápida", `
      <p class="pm-resumen"><span aria-hidden="true">${esc(p.emoji)}</span> <span><b>${esc(p.titulo)}</b><small>${money(p.precio)} por unidad · quedan ${p.stock}</small></span></p>
      <form id="pm-reserva" novalidate>
        <div class="f2">
          <div class="fld"><label for="pr-nombre">Tu nombre *</label><input id="pr-nombre" name="nombre" maxlength="60" autocomplete="name"></div>
          <div class="fld"><label for="pr-tel">Tu teléfono *</label><input id="pr-tel" name="telefono" type="tel" maxlength="20" autocomplete="tel"></div>
        </div>
        <div class="f2">
          <div class="fld"><label for="pr-cant">Cantidad *</label>
            <span class="pm-qty"><button type="button" data-paso="-1" aria-label="Restar una unidad">−</button>
              <input id="pr-cant" name="cantidad" type="number" inputmode="numeric" value="1">
              <button type="button" data-paso="1" aria-label="Sumar una unidad">+</button></span></div>
          <div class="fld"><label for="pr-hora">Hora (opcional)</label><input id="pr-hora" name="hora" type="time"></div>
        </div>
        <div class="fld"><label for="pr-nota">Nota (opcional)</label><input id="pr-nota" name="nota" maxlength="200" placeholder="Día de entrega, color, dirección…"></div>
        <p class="pm-total"><span>Total</span><b id="pr-total" aria-live="polite">${money(p.precio)}</b></p>
        ${S.remoto ? `<p class="pm-privacidad">Al reservar autorizas a ${esc(SITIO.nombre)} a guardar tu nombre y teléfono para gestionar este pedido.</p>` : ""}
        <div class="err" role="alert"></div>
        <div class="actions"><button class="btn pm-ancho" type="submit">Confirmar reserva</button></div>
      </form>`);
    const form = q("#pm-reserva", c), campo = form.elements.cantidad;
    const total = () => { const n = Number(campo.value); q("#pr-total", c).textContent = money(p.precio * (Number.isInteger(n) && n > 0 ? Math.min(n, p.stock) : 0)); };
    campo.addEventListener("input", total);
    campo.addEventListener("change", () => { campo.value = Math.min(p.stock, Math.max(1, Math.round(+campo.value || 1))); total(); });
    form.addEventListener("click", e => { const b = e.target.closest("[data-paso]"); if(b){ campo.value = Math.min(p.stock, Math.max(1, (Math.round(+campo.value) || 1) + +b.dataset.paso)); total(); } });
    let enviando = false;
    form.addEventListener("submit", async e => {
      e.preventDefault(); if(enviando) return;
      const f = new FormData(form), t = k => String(f.get(k) || "");
      const r = {nombre:L.linea(t("nombre")), telefono:L.linea(t("telefono")), cantidad:Number(t("cantidad")), hora:t("hora"), nota:L.linea(t("nota"))};
      const caja = q(".err", form), errores = L.validarReserva(r, p.stock);
      if(!errores.length && S.maxPorReserva && r.cantidad > S.maxPorReserva) errores.push({campo:"cantidad", mensaje:`Para más de ${S.maxPorReserva} unidades escríbenos por WhatsApp.`});
      marcarErrores(form, caja, errores);
      if(errores.length) return;
      const boton = form.querySelector('[type="submit"]');
      enviando = true; boton.disabled = true; boton.textContent = "Reservando…";
      /* En modo local el pedido va a la cola de este navegador; con servidor queda en sus reservas */
      try { const final = await S.reserve(p.id, r); if(!S.remoto) registrar(final, r); if(form.isConnected) confirmar(final, r); }
      catch(x){ enviando = false; boton.disabled = false; boton.textContent = "Confirmar reserva"; marcarErrores(form, caja, [], x.message); }
    });
    form.elements.nombre.focus();
  }

  /* El pedido entra a la cola del panel (la de este navegador) */
  function registrar(p, r){
    try {
      const db = DJ.db();
      db.config = db.config || {}; db.config.seq = Math.max(db.config.seq || 0, ...db.pedidos.map(x => x.num || 0), 0) + 1;
      db.pedidos.unshift({id:DJ.uid(), num:db.config.seq, cliente:r.nombre, tel:r.telefono, producto:"Promo: " + p.titulo, cant:r.cantidad, total:p.precio * r.cantidad,
        hora:r.hora ? L.horaBonita(r.hora) : "", notas:r.nota, items:[{n:p.titulo, d:p.etiqueta, q:r.cantidad, p:p.precio}],
        estado:"Pendiente", creado:Date.now(), origen:"web"});
      DJ.save();
    } catch(e){ console.error(e); }                 // la reserva sigue: el mensaje de WhatsApp es lo que llega a la tienda
  }

  function confirmar(p, r){
    const texto = L.mensajeReserva(p, r, SITIO.nombre), url = L.enlaceWhatsApp(SITIO.whatsapp, texto);
    const c = modal("Un paso más", `
      <p class="pm-texto"><b>Envía este mensaje por WhatsApp.</b> ${S.remoto ? "Registramos tu reserva, y la confirmamos por ese chat. Sin tu mensaje podemos anularla." : "Hasta que lo envíes, la tienda no se entera de tu reserva. Te confirmaremos la disponibilidad por el mismo chat."}</p>
      <pre class="pm-msg" tabindex="0">${esc(texto)}</pre>
      <div class="actions"><a class="btn wa pm-ancho" href="${esc(url)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
        <button type="button" class="btn ghost" data-pm="copiar">📋 Copiar mensaje</button>
        <button type="button" class="btn ghost" data-pm="cerrar">Cerrar</button></div>
      <p class="pm-estado" role="status"></p>`);
    q('[data-pm="copiar"]', c).addEventListener("click", async () => {
      const estado = q(".pm-estado", c);
      try { await navigator.clipboard.writeText(texto); estado.textContent = "Mensaje copiado."; }
      catch(e){
        const rango = document.createRange(); rango.selectNodeContents(q(".pm-msg", c));
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rango);
        estado.textContent = "No se pudo copiar solo. El mensaje quedó seleccionado: usa Ctrl + C o mantén presionado.";
      }
    });
    q("a.wa", c).focus();
  }

  function avisar(t){ aviso.textContent = t; }

  /* ---------- Eventos ---------- */
  page.addEventListener("click", e => {
    const b = e.target.closest("[data-reservar]");
    if(b){ avisar(""); abrirReserva(b.dataset.reservar); return; }
    /* La gestión vive en el panel: pide su usuario y clave si no hay sesión */
    if(e.target.closest('[data-promo="gestionar"]')){ if(window.AdminDJ) AdminDJ.irTab("promos"); location.hash = "#admin"; }
  });
  S.subscribe(refrescar);
  window.addEventListener("hashchange", () => { avisar(""); if(location.hash === "#promos") refrescar(); });
  /* Vencimientos y aperturas programadas, sin recargar la página */
  setInterval(() => { if(!document.hidden) pintar(); }, 20000);
  document.addEventListener("visibilitychange", () => { if(!document.hidden) pintar(); });

  refrescar();
})();
