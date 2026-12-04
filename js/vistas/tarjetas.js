/* ============================================================
   TARJETAS · página #tarjetas
   El cliente diseña la tarjeta y la agrega a su caja de regalo (Regalo.add);
   su valor (TARJETA_PRECIO) se suma al total de la caja. No pide datos de
   entrega ni envía nada por WhatsApp, y no se imprime aquí: la imprime el
   administrador desde el panel (vistas/tarjeta-impresion.js).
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

  q(".tj-grid").innerHTML = `
    <form class="form" id="tj-form" novalidate>
      <fieldset class="tj-paso"><legend><i>1</i> Estilo y dedicatoria</legend>
        <div class="tj-estilos" role="radiogroup" aria-label="Estilo de tarjeta">${TARJETA_ESTILOS.map((s, i) => `<label><input type="radio" name="estilo" value="${esc(s.id)}"${i ? "" : " checked"}><span class="tj-mini tj-card--${esc(s.id)}"><i aria-hidden="true">${esc(s.adorno)}</i>${esc(s.n)}</span></label>`).join("")}</div>
        ${campo("ocasion", "Ocasión", `<select id="tj-ocasion" name="ocasion">${TARJETA_OCASIONES.map(o => `<option value="${esc(o.id)}">${esc(o.n)}</option>`).join("")}</select>`)}
        <div class="tj-frases" id="tj-frases" role="group" aria-label="Dedicatorias sugeridas"></div>
        ${campo("dedicatoria", "Tu dedicatoria *", `<textarea id="tj-dedicatoria" name="dedicatoria" maxlength="${TARJETA_MAX}" rows="4" placeholder="Elige una frase de arriba o escribe la tuya…" aria-describedby="tj-cont" aria-required="true"></textarea>`)}
        <p class="tj-cont" id="tj-cont"></p>
        <div class="f2">
          ${campo("para", "Para (opcional)", `<input id="tj-para" name="para" maxlength="30" placeholder="Laura">`)}
          ${campo("de", "De / Firmado (opcional)", `<input id="tj-de" name="de" maxlength="30" placeholder="Con amor, Andrés">`)}
        </div>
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
        <div class="tj-total"><span>Valor de la tarjeta</span><b>${money(TARJETA_PRECIO)}</b></div>
        <p class="tj-nota">Se suma al total de tu caja de regalo. Nosotros imprimimos la tarjeta y la incluimos con tu pedido.</p>
        <div class="err" id="tj-err" role="alert"></div>
        <div class="actions">
          <button class="btn tj-enviar" type="submit" form="tj-form">💌 Agregar tarjeta a mi caja</button>
        </div>
        <div class="ok" id="tj-ok" role="status"></div>
      </div>
    </div>`;

  const form = q("#tj-form"), f = form.elements, card = q("#tj-card"), err = q("#tj-err"), ok = q("#tj-ok");
  let intentado = false;

  /* ---------- Estado: el formulario es la única fuente ---------- */
  function leer(){
    const d = new FormData(form), t = k => String(d.get(k) || "");
    return {estilo:t("estilo"), ocasion:t("ocasion"), dedicatoria:t("dedicatoria"), para:t("para"), de:t("de")};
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

  /* ---------- Pintar ---------- */
  function frases(){
    const o = T.porId(TARJETA_OCASIONES, f.ocasion.value);
    q("#tj-frases").innerHTML = o.frases.map((x, i) => `<button type="button" data-frase="${i}">${esc(x)}</button>`).join("");
  }

  function pintar(){
    const limpio = T.limpiarDedicatoria(f.dedicatoria.value);
    if(limpio !== f.dedicatoria.value) f.dedicatoria.value = limpio;
    const p = leer(), n = f.dedicatoria.value.length;
    q("#tj-cont").textContent = `${n} / ${TARJETA_MAX} caracteres · máximo ${T.MAX_LINEAS} renglones`;
    q("#tj-cont").classList.toggle("lleno", n >= TARJETA_MAX - 15);
    qa("#tj-frases button").forEach(b => b.setAttribute("aria-pressed", b.textContent === p.dedicatoria));
    pintarTarjeta(p);
    if(intentado) marcar(T.validar(p));
  }

  /* ---------- Agregar a la caja de regalo ---------- */
  form.addEventListener("submit", e => {
    e.preventDefault();
    const p = leer(), errores = T.validar(p);
    intentado = true; marcar(errores); ok.classList.remove("show");
    if(errores.length){ const el = q("#tj-" + errores[0].campo); if(el){ el.focus({preventScroll:true}); el.scrollIntoView({behavior:"smooth", block:"center"}); } return; }
    if(!window.Regalo){ err.textContent = "No se pudo abrir la caja de regalo. Recarga la página."; err.classList.add("show"); return; }
    const t = T.datos(p), estilo = T.porId(TARJETA_ESTILOS, t.estilo), corto = t.dedicatoria.replace(/\s+/g, " ");
    window.Regalo.add({id:T.idDe(t), n:"Tarjeta " + estilo.n, d:"“" + (corto.length > 48 ? corto.slice(0, 47) + "…" : corto) + "”", p:TARJETA_PRECIO, ico:{t:"e", v:"💌"}, tj:t});
    intentado = false; marcar([]);
    ok.innerHTML = `Tarjeta agregada: ${money(TARJETA_PRECIO)} se sumaron al total de tu caja. <a href="#contacto" data-r="contacto">Ver mi caja</a>.`;
    ok.classList.add("show");
  });

  /* ---------- Eventos ---------- */
  form.addEventListener("input", () => { ok.classList.remove("show"); pintar(); });
  form.addEventListener("change", e => { if(e.target.name === "ocasion") frases(); pintar(); });
  page.addEventListener("click", e => {
    const frase = e.target.closest("[data-frase]");
    if(frase){ f.dedicatoria.value = T.porId(TARJETA_OCASIONES, f.ocasion.value).frases[+frase.dataset.frase]; ok.classList.remove("show"); pintar(); }
  });

  /* La tarjeta solo se puede medir cuando está visible */
  if(window.ResizeObserver) new ResizeObserver(() => ajustar(card)).observe(card);
  window.addEventListener("hashchange", () => { if(location.hash === "#tarjetas") pintar(); });
  if(document.fonts) document.fonts.ready.then(() => ajustar(card));

  frases(); pintar();
})();
