/* ============================================================
   TARJETAS Y PEDIDOS · página #tarjetas
   Datos en datos/tarjetas.js y lógica en logica/tarjetas-pedido.js.
   Solo el botón de WhatsApp es type="submit": logica/admin.js reenvía los
   envíos de toda la página (ver CLAUDE.md).
   ============================================================ */
(function(){
  "use strict";
  const page = document.querySelector("#pg-tarjetas"), T = window.TarjetasPedido;
  if(!page || !T || !window.DJ) return;
  const q = (s, r) => (r || page).querySelector(s);
  const qa = (s, r) => [...(r || page).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const {money} = T, SITIO = DJ.SITIO;

  /* ---------- Estructura ---------- */
  const campo = (id, etiqueta, control) => `<div class="fld"><label for="tj-${id}">${etiqueta}</label>${control}</div>`;
  const grupos = [...new Set(TARJETA_PRODUCTOS.map(p => p.g))];

  q(".tj-grid").innerHTML = `
    <form class="form" id="tj-form" novalidate>
      <fieldset class="tj-paso"><legend><i>1</i> Producto o arreglo</legend>
        ${campo("producto", "Elige el arreglo", `<select id="tj-producto" name="producto"><option value="">— Selecciona —</option>${grupos.map(g => `<optgroup label="${esc(g)}">${TARJETA_PRODUCTOS.filter(p => p.g === g).map(p => `<option value="${esc(p.id)}">${esc(p.e)} ${esc(p.n)} · ${money(p.p)}</option>`).join("")}</optgroup>`).join("")}</select>`)}
        <p class="tj-desc" id="tj-desc" aria-live="polite"></p>
        ${campo("variante", "Nota o variante (opcional)", `<input id="tj-variante" name="variante" maxlength="120" placeholder="Ej.: rosas rosadas, florero de vidrio">`)}
        <div class="tj-extras" role="group" aria-label="Adicionales y empaque">${TARJETA_ADICIONALES.map(a => `<label class="tj-extra"><input type="checkbox" name="adicionales" value="${esc(a.id)}"${a.marcado ? " checked" : ""}><span><b>${esc(a.e)} ${esc(a.n)}</b><small>${esc(a.d)}</small><em>+ ${money(a.p)}</em></span></label>`).join("")}</div>
      </fieldset>

      <fieldset class="tj-paso"><legend><i>2</i> Tarjeta y dedicatoria</legend>
        <div class="tj-estilos" role="radiogroup" aria-label="Estilo de tarjeta">${TARJETA_ESTILOS.map((s, i) => `<label><input type="radio" name="estilo" value="${esc(s.id)}"${i ? "" : " checked"}><span class="tj-mini tj-card--${esc(s.id)}"><i aria-hidden="true">${esc(s.adorno)}</i>${esc(s.n)}</span></label>`).join("")}</div>
        ${campo("ocasion", "Ocasión", `<select id="tj-ocasion" name="ocasion">${TARJETA_OCASIONES.map(o => `<option value="${esc(o.id)}">${esc(o.n)}</option>`).join("")}</select>`)}
        <div class="tj-frases" id="tj-frases" role="group" aria-label="Dedicatorias sugeridas"></div>
        ${campo("dedicatoria", "Tu dedicatoria", `<textarea id="tj-dedicatoria" name="dedicatoria" maxlength="${TARJETA_MAX}" rows="4" placeholder="Elige una frase de arriba o escribe la tuya…" aria-describedby="tj-cont"></textarea>`)}
        <p class="tj-cont" id="tj-cont"></p>
        <div class="f2">
          ${campo("para", "Para (opcional)", `<input id="tj-para" name="para" maxlength="30" placeholder="Laura">`)}
          ${campo("de", "De / Firmado (opcional)", `<input id="tj-de" name="de" maxlength="30" placeholder="Con amor, Andrés">`)}
        </div>
      </fieldset>

      <fieldset class="tj-paso"><legend><i>3</i> Datos de entrega</legend>
        <div class="f2">
          ${campo("nombre", "Tu nombre *", `<input id="tj-nombre" name="nombre" maxlength="60" autocomplete="name" aria-required="true">`)}
          ${campo("telefono", "Tu teléfono *", `<input id="tj-telefono" name="telefono" type="tel" maxlength="20" autocomplete="tel" aria-required="true">`)}
        </div>
        <div class="f2">
          ${campo("fecha", "Fecha de entrega *", `<input id="tj-fecha" name="fecha" type="date" aria-required="true">`)}
          ${campo("franja", "Franja horaria *", `<select id="tj-franja" name="franja" aria-required="true"><option value="">— Selecciona —</option>${TARJETA_FRANJAS.map(f => `<option value="${esc(f.id)}">${esc(f.n)}</option>`).join("")}</select>`)}
        </div>
        <div class="seg" role="radiogroup" aria-label="Forma de entrega">
          <label><input type="radio" name="entrega" value="domicilio" checked><span>🛵 A domicilio</span></label>
          <label><input type="radio" name="entrega" value="tienda"><span>🏪 Recoger en tienda</span></label>
        </div>
        <div id="tj-dirw">${campo("direccion", "Dirección, barrio o punto de referencia *", `<input id="tj-direccion" name="direccion" maxlength="160" autocomplete="street-address" aria-required="true">`)}</div>
        ${campo("notas", "Notas adicionales (opcional)", `<input id="tj-notas" name="notas" maxlength="200" placeholder="Llamar al llegar, es una sorpresa…">`)}
      </fieldset>
    </form>

    <div class="tj-lado">
      <div class="panel">
        <h3>Vista previa de tu tarjeta</h3>
        <div class="tj-marco"><div class="tj-card" id="tj-card">
          <i class="tj-adorno tj-adorno--a" aria-hidden="true"></i><i class="tj-adorno tj-adorno--b" aria-hidden="true"></i>
          <div class="tj-cuerpo">
            <p class="tj-para" data-v="para"></p>
            <p class="tj-texto" data-v="texto"></p>
            <p class="tj-de" data-v="de"></p>
          </div>
          <p class="tj-marca" data-v="marca"></p>
        </div></div>
        <button class="btn ghost" type="button" data-tj="imprimir">🖨️ Imprimir tarjeta</button>
      </div>

      <div class="panel">
        <h3>Resumen de tu pedido</h3>
        <div class="tj-total"><span>Total estimado</span><b id="tj-total"></b></div>
        <details class="tj-det"><summary>Ver el mensaje de WhatsApp</summary><pre id="tj-msg" tabindex="0"></pre></details>
        <div class="err" id="tj-err" role="alert"></div>
        <div class="actions">
          <button class="btn wa tj-enviar" type="submit" form="tj-form">Enviar pedido por WhatsApp</button>
          <button class="btn ghost" type="button" data-tj="copiar">📋 Copiar mensaje</button>
          <button class="btn ghost" type="button" data-tj="reset">↺ Restablecer</button>
        </div>
        <div class="ok" id="tj-ok" role="status"></div>
        <textarea class="tj-copia" id="tj-copia" readonly hidden aria-label="Mensaje del pedido para copiar"></textarea>
      </div>
    </div>`;

  const form = q("#tj-form"), f = form.elements, card = q("#tj-card"), err = q("#tj-err"), ok = q("#tj-ok");
  let intentado = false, registrado = "";

  /* ---------- Estado: el formulario es la única fuente ---------- */
  function leer(){
    const d = new FormData(form), t = k => String(d.get(k) || "");
    return {producto:t("producto"), variante:t("variante"), adicionales:d.getAll("adicionales"), estilo:t("estilo"), ocasion:t("ocasion"),
      dedicatoria:t("dedicatoria"), para:t("para"), de:t("de"), nombre:t("nombre"), telefono:t("telefono"),
      fecha:t("fecha"), franja:t("franja"), entrega:t("entrega"), direccion:t("direccion"), notas:t("notas")};
  }

  /* ---------- Tarjeta ---------- */
  function texto(sel, valor){ const el = q(`[data-v="${sel}"]`, card); el.textContent = valor; el.hidden = !valor; }

  /* Reduce la letra hasta que el texto quepa (frases largas, varios renglones) */
  function ajustar(tarjeta){
    const cuerpo = tarjeta.querySelector(".tj-cuerpo");
    if(!cuerpo.clientHeight) return;
    let k = 1; tarjeta.style.setProperty("--k", k);
    while(k > .4 && (cuerpo.scrollHeight > cuerpo.clientHeight + 1 || cuerpo.scrollWidth > cuerpo.clientWidth + 1)){ k -= .05; tarjeta.style.setProperty("--k", k.toFixed(2)); }
  }

  function pintarTarjeta(p){
    const estilo = T.porId(TARJETA_ESTILOS, p.estilo) || TARJETA_ESTILOS[0], dedic = p.dedicatoria.trim(), para = T.linea(p.para);
    card.className = "tj-card tj-card--" + estilo.id;
    qa(".tj-adorno", card).forEach(a => a.textContent = estilo.adorno);
    texto("para", para && "Para: " + para);
    texto("texto", dedic || "Tu dedicatoria aparecerá aquí");
    q('[data-v="texto"]', card).classList.toggle("tj-vacio", !dedic);
    texto("de", T.linea(p.de) && "De: " + T.linea(p.de));
    texto("marca", SITIO.nombre);
    ajustar(card);
  }

  /* ---------- Errores ---------- */
  function marcar(errores){
    qa("[aria-invalid]", form).forEach(x => x.removeAttribute("aria-invalid"));
    errores.forEach(e => { const el = q("#tj-" + e.campo); if(el) el.setAttribute("aria-invalid", "true"); });
    err.innerHTML = errores.length ? `<b>Revisa estos datos:</b><ul>${errores.map(e => `<li>${esc(e.mensaje)}</li>`).join("")}</ul>` : "";
    err.classList.toggle("show", !!errores.length);
  }

  /** Devuelve el pedido si está completo; si no, muestra qué falta y lleva al primer campo. */
  function revisar(){
    const p = leer(), errores = T.validar(p, new Date());
    intentado = true; marcar(errores); ok.classList.remove("show");
    if(!errores.length) return p;
    const primero = q("#tj-" + errores[0].campo);
    primero.focus({preventScroll:true}); primero.scrollIntoView({behavior:"smooth", block:"center"});
    return null;
  }

  /* ---------- Pintar ---------- */
  function fechas(){
    const ahora = new Date(); f.fecha.min = T.isoLocal(ahora);
    [...f.franja.options].forEach(o => { const fr = T.porId(TARJETA_FRANJAS, o.value); o.disabled = !!fr && T.franjaPasada(fr, f.fecha.value, ahora); });
    if(f.franja.selectedOptions[0] && f.franja.selectedOptions[0].disabled) f.franja.value = "";
  }

  function frases(){
    const o = T.porId(TARJETA_OCASIONES, f.ocasion.value);
    q("#tj-frases").innerHTML = o.frases.map((x, i) => `<button type="button" data-frase="${i}">${esc(x)}</button>`).join("");
  }

  function pintar(){
    fechas();
    const limpio = T.limpiarDedicatoria(f.dedicatoria.value);
    if(limpio !== f.dedicatoria.value) f.dedicatoria.value = limpio;
    const p = leer(), prod = T.porId(TARJETA_PRODUCTOS, p.producto), n = f.dedicatoria.value.length;
    q("#tj-desc").textContent = prod ? prod.d : "";
    q("#tj-dirw").hidden = p.entrega !== "domicilio";
    q("#tj-cont").textContent = `${n} / ${TARJETA_MAX} caracteres · máximo ${T.MAX_LINEAS} renglones`;
    q("#tj-cont").classList.toggle("lleno", n >= TARJETA_MAX - 15);
    qa("#tj-frases button").forEach(b => b.setAttribute("aria-pressed", b.textContent === p.dedicatoria));
    q("#tj-total").textContent = money(T.total(p));
    q("#tj-msg").textContent = T.mensaje(p, SITIO.nombre);
    pintarTarjeta(p);
    if(intentado) marcar(T.validar(p, new Date()));
  }

  /* ---------- Pedido en el panel de administración (de este navegador) ---------- */
  function registrar(p, textoPedido){
    if(!DJ.db || registrado === textoPedido) return;        // reenviar el mismo pedido no lo duplica
    const db = DJ.db(), prod = T.porId(TARJETA_PRODUCTOS, p.producto), estilo = T.porId(TARJETA_ESTILOS, p.estilo);
    const domicilio = p.entrega === "domicilio", dedic = p.dedicatoria.trim(), firma = T.linea(p.de);
    db.config = db.config || {}; db.config.seq = Math.max(db.config.seq || 0, ...db.pedidos.map(x => x.num || 0), 0) + 1;
    db.pedidos.unshift({id:DJ.uid(), num:db.config.seq, cliente:T.linea(p.nombre), tel:T.linea(p.telefono), producto:prod.n + " con tarjeta", cant:1, total:T.total(p),
      entrega:p.fecha, hora:T.porId(TARJETA_FRANJAS, p.franja).n, tipoEntrega:domicilio ? "domicilio" : "tienda", dir:domicilio ? T.linea(p.direccion) : "",
      para:T.linea(p.para), tarjeta:[dedic, firma && "De: " + firma].filter(Boolean).join(" — "),
      notas:["Tarjeta " + estilo.n, T.linea(p.notas)].filter(Boolean).join(". "),
      items:[{n:prod.n, d:T.linea(p.variante), q:1, p:prod.p}, ...T.adicionalesDe(p).map(a => ({n:a.n, d:"", q:1, p:a.p}))],
      estado:"Pendiente", creado:Date.now(), origen:"web"});
    DJ.save(); registrado = textoPedido;
  }

  function avisar(html){ ok.innerHTML = html; ok.classList.add("show"); }

  /* ---------- Enviar ---------- */
  form.addEventListener("submit", e => {
    e.preventDefault();
    const p = revisar(); if(!p) return;
    const textoPedido = T.mensaje(p, SITIO.nombre), url = T.enlaceWhatsApp(SITIO.whatsapp, textoPedido);
    registrar(p, textoPedido);
    window.open(url, "_blank", "noopener");
    avisar(`Abrimos WhatsApp con tu pedido. <b>Falta que toques “Enviar” en el chat</b> para que nos llegue. Si no se abrió, <a href="${esc(url)}" target="_blank" rel="noopener">toca aquí</a>.`);
  });

  /* ---------- Copiar ---------- */
  async function copiarTexto(t){
    try { await navigator.clipboard.writeText(t); return true; } catch(e){}
    const a = q("#tj-copia"); a.value = t; a.hidden = false; a.select();
    let hecho = false; try { hecho = document.execCommand("copy"); } catch(e){}
    if(hecho) a.hidden = true;                               // si no se pudo, queda visible para copiar a mano
    return hecho;
  }
  let timerCopia = 0;
  async function copiar(boton){
    const p = revisar(); if(!p) return;
    if(!(await copiarTexto(T.mensaje(p, SITIO.nombre)))){ avisar("Tu navegador no permitió copiar. El mensaje quedó seleccionado abajo: usa Ctrl + C o mantén presionado para copiarlo."); return; }
    boton.textContent = "✓ Mensaje copiado"; boton.classList.add("tj-hecho");
    avisar("Mensaje copiado. Ya puedes pegarlo donde quieras.");
    clearTimeout(timerCopia); timerCopia = setTimeout(() => { boton.textContent = "📋 Copiar mensaje"; boton.classList.remove("tj-hecho"); }, 2500);
  }

  /* ---------- Restablecer (pide un segundo toque) ---------- */
  let timerReset = 0;
  function reset(boton){
    const volver = () => { clearTimeout(timerReset); delete boton.dataset.confirma; boton.textContent = "↺ Restablecer"; };
    if(!boton.dataset.confirma){ boton.dataset.confirma = "1"; boton.textContent = "¿Borrar todo? Toca otra vez"; timerReset = setTimeout(volver, 3500); return; }
    volver(); form.reset(); intentado = false; registrado = ""; marcar([]); ok.classList.remove("show"); q("#tj-copia").hidden = true; frases(); pintar();
  }

  /* ---------- Imprimir solo la tarjeta ---------- */
  function prepararImpresion(){
    quitarImpresion();
    const hoja = document.createElement("div"); hoja.id = "tj-print";
    const copia = card.cloneNode(true); copia.removeAttribute("id");
    const vacio = copia.querySelector(".tj-vacio"); if(vacio) vacio.remove();     // el texto de ayuda no se imprime
    hoja.appendChild(copia); document.body.appendChild(hoja); document.body.classList.add("tj-imprimiendo");
    ajustar(copia);
  }
  function quitarImpresion(){
    const h = document.getElementById("tj-print"); if(h) h.remove();
    document.body.classList.remove("tj-imprimiendo");
  }
  /* También funciona con Ctrl + P mientras esta página está abierta */
  window.addEventListener("beforeprint", () => { if(page.classList.contains("open")) prepararImpresion(); });
  window.addEventListener("afterprint", quitarImpresion);

  /* ---------- Eventos ---------- */
  form.addEventListener("input", () => { ok.classList.remove("show"); pintar(); });
  form.addEventListener("change", e => { if(e.target.name === "ocasion") frases(); pintar(); });
  page.addEventListener("click", e => {
    const frase = e.target.closest("[data-frase]");
    if(frase){ f.dedicatoria.value = T.porId(TARJETA_OCASIONES, f.ocasion.value).frases[+frase.dataset.frase]; ok.classList.remove("show"); pintar(); return; }
    const b = e.target.closest("[data-tj]"); if(!b) return;
    if(b.dataset.tj === "imprimir"){ prepararImpresion(); window.print(); }
    else if(b.dataset.tj === "copiar") copiar(b);
    else if(b.dataset.tj === "reset") reset(b);
  });

  /* La tarjeta solo se puede medir cuando está visible */
  if(window.ResizeObserver) new ResizeObserver(() => ajustar(card)).observe(card);
  window.addEventListener("hashchange", () => { if(location.hash === "#tarjetas") pintar(); });
  if(document.fonts) document.fonts.ready.then(() => ajustar(card));

  frases(); pintar();
})();
