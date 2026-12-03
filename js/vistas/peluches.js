/* ============================================================
   VENTANA DE PELUCHES (capa nueva; no modifica el script original)
   ============================================================ */
(function(){
  "use strict";


  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n);
  const stage = q("#stage");
  if(!stage) return;
  const FW = 1371, FH = 765.9;
  const GLASS = {cx:410, cy:548, w:140, h:160};       // área de cristal de la ventana, en píxeles de la foto
  const wa = (typeof WHATSAPP !== "undefined") ? WHATSAPP : "573000000000";
  const talla = k => TALLAS.find(t => t.k === k);
  const precio = (it, k) => Math.round(talla(k).p * it.f / 500) * 500;
  const desde = it => Math.min(...it.tallas.map(k => precio(it, k)));
  window.DJ_PELUCHES = {PELUCHES, TALLAS, talla, precio, desde};   // lo usa la vista individual de peluches

  /* ---------- Dibujos de los peluches (se usan en las fichas) ---------- */
  document.body.insertAdjacentHTML("beforeend", `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <image id="vimg" href="assets/img/vitrina-peluches.jpg" width="1024" height="572"/>
    <symbol id="pl-face" viewBox="-50 -50 100 100">
      <ellipse cx="0" cy="16" rx="16" ry="12" fill="#fff" opacity=".55"/>
      <ellipse cx="0" cy="9" rx="5.5" ry="4" fill="#3b2412"/>
      <path d="M0 13v4M0 17q-5 5-10 0M0 17q5 5 10 0" fill="none" stroke="#3b2412" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="-26" cy="9" rx="5" ry="3.2" fill="#ff7a9a" opacity=".38"/><ellipse cx="26" cy="9" rx="5" ry="3.2" fill="#ff7a9a" opacity=".38"/>
    </symbol>
    <symbol id="pl-eyes" viewBox="-50 -50 100 100">
      <circle cx="-14" cy="-3" r="4" fill="#24160c"/><circle cx="14" cy="-3" r="4" fill="#24160c"/>
      <circle cx="-15.2" cy="-4.4" r="1.3" fill="#fff"/><circle cx="12.8" cy="-4.4" r="1.3" fill="#fff"/>
    </symbol>
    <symbol id="pl-bear" viewBox="-50 -50 100 100">
      <g fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width="1.5"><circle cx="-27" cy="-28" r="14"/><circle cx="27" cy="-28" r="14"/></g>
      <g fill="#fff" opacity=".4"><circle cx="-27" cy="-28" r="7"/><circle cx="27" cy="-28" r="7"/></g>
      <circle cx="0" cy="4" r="38" fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
      <use href="#pl-face" width="100" height="100" x="-50" y="-50"/><use href="#pl-eyes" width="100" height="100" x="-50" y="-50"/>
    </symbol>
    <symbol id="pl-bearbow" viewBox="-50 -50 100 100">
      <use href="#pl-bear" width="100" height="100" x="-50" y="-50"/>
      <g style="fill:var(--acc)" stroke="rgba(0,0,0,.25)" stroke-width="1"><path d="M-30 -40L-44 -48L-44 -30Z"/><path d="M-30 -40L-16 -48L-16 -30Z"/><circle cx="-30" cy="-40" r="4.5"/></g>
    </symbol>
    <symbol id="pl-bunny" viewBox="-50 -50 100 100">
      <g fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width="1.5"><ellipse cx="-16" cy="-30" rx="9" ry="23" transform="rotate(-10 -16 -30)"/><ellipse cx="16" cy="-30" rx="9" ry="23" transform="rotate(10 16 -30)"/></g>
      <g style="fill:var(--acc)" opacity=".85"><ellipse cx="-16" cy="-30" rx="4.5" ry="16" transform="rotate(-10 -16 -30)"/><ellipse cx="16" cy="-30" rx="4.5" ry="16" transform="rotate(10 16 -30)"/></g>
      <circle cx="0" cy="10" r="34" fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
      <g transform="translate(0 6)"><use href="#pl-face" width="100" height="100" x="-50" y="-50"/><use href="#pl-eyes" width="100" height="100" x="-50" y="-50"/></g>
    </symbol>
    <symbol id="pl-koala" viewBox="-50 -50 100 100">
      <g fill="currentColor" stroke="rgba(0,0,0,.22)" stroke-width="1.5"><circle cx="-34" cy="-14" r="17"/><circle cx="34" cy="-14" r="17"/></g>
      <g fill="#fff" opacity=".5"><circle cx="-34" cy="-14" r="9"/><circle cx="34" cy="-14" r="9"/></g>
      <ellipse cx="0" cy="6" rx="38" ry="35" fill="currentColor" stroke="rgba(0,0,0,.22)" stroke-width="1.5"/>
      <ellipse cx="0" cy="14" rx="16" ry="12" fill="#fff" opacity=".35"/>
      <ellipse cx="0" cy="4" rx="8" ry="11" fill="#2b2b2f"/><ellipse cx="-2.5" cy="0" rx="2.5" ry="3" fill="#fff" opacity=".4"/>
      <circle cx="-17" cy="-6" r="3.6" fill="#24160c"/><circle cx="17" cy="-6" r="3.6" fill="#24160c"/>
      <path d="M-5 22q5 4 10 0" fill="none" stroke="#2b2b2f" stroke-width="2" stroke-linecap="round"/>
    </symbol>
    <symbol id="pl-panda" viewBox="-50 -50 100 100">
      <g style="fill:var(--acc)" stroke="rgba(0,0,0,.25)" stroke-width="1.5"><circle cx="-28" cy="-28" r="13"/><circle cx="28" cy="-28" r="13"/></g>
      <circle cx="0" cy="4" r="38" fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
      <g style="fill:var(--acc)"><ellipse cx="-15" cy="-3" rx="9" ry="12" transform="rotate(20 -15 -3)"/><ellipse cx="15" cy="-3" rx="9" ry="12" transform="rotate(-20 15 -3)"/></g>
      <g fill="#fff"><circle cx="-14" cy="-4" r="3.6"/><circle cx="14" cy="-4" r="3.6"/></g><g fill="#24160c"><circle cx="-14" cy="-4" r="1.8"/><circle cx="14" cy="-4" r="1.8"/></g>
      <use href="#pl-face" width="100" height="100" x="-50" y="-50"/>
    </symbol>
    <symbol id="pl-sleepy" viewBox="-50 -50 100 100">
      <circle cx="0" cy="4" r="38" fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
      <path d="M-6 -32q4 -12 12 -6q6 -8 6 2" fill="none" stroke="rgba(120,70,40,.6)" stroke-width="3" stroke-linecap="round"/>
      <path d="M-22 0q7 7 14 0M8 0q7 7 14 0" fill="none" stroke="#5b3a29" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="-24" cy="12" rx="7" ry="4.5" style="fill:var(--acc)" opacity=".75"/><ellipse cx="24" cy="12" rx="7" ry="4.5" style="fill:var(--acc)" opacity=".75"/>
      <path d="M-6 18q6 5 12 0" fill="none" stroke="#5b3a29" stroke-width="2.2" stroke-linecap="round"/>
    </symbol>
    <symbol id="pl-duck" viewBox="-50 -50 100 100">
      <path d="M-4 -34q-4 -12 4 -14q-2 8 8 10" fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
      <circle cx="0" cy="4" r="38" fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
      <ellipse cx="-34" cy="12" rx="8" ry="14" fill="#000" opacity=".08"/><ellipse cx="34" cy="12" rx="8" ry="14" fill="#000" opacity=".08"/>
      <ellipse cx="0" cy="14" rx="14" ry="7.5" style="fill:var(--acc)" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>
      <path d="M-10 13h20" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>
      <circle cx="-15" cy="-4" r="4" fill="#24160c"/><circle cx="15" cy="-4" r="4" fill="#24160c"/><circle cx="-16.2" cy="-5.4" r="1.3" fill="#fff"/><circle cx="13.8" cy="-5.4" r="1.3" fill="#fff"/>
      <ellipse cx="-26" cy="8" rx="5" ry="3.2" fill="#ff7a9a" opacity=".4"/><ellipse cx="26" cy="8" rx="5" ry="3.2" fill="#ff7a9a" opacity=".4"/>
    </symbol>
    <symbol id="pl-mouse" viewBox="-50 -50 100 100">
      <g fill="currentColor" stroke="rgba(0,0,0,.3)" stroke-width="1.5"><circle cx="-30" cy="-24" r="20"/><circle cx="30" cy="-24" r="20"/></g>
      <g style="fill:var(--acc)" opacity=".8"><circle cx="-30" cy="-24" r="12"/><circle cx="30" cy="-24" r="12"/></g>
      <ellipse cx="0" cy="8" rx="34" ry="32" fill="currentColor" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/>
      <ellipse cx="0" cy="17" rx="19" ry="13" fill="#f3e3d6" opacity=".9"/>
      <circle cx="0" cy="9" r="5" style="fill:var(--acc)"/>
      <path d="M0 14v5M0 19q-5 4-9 0M0 19q5 4 9 0" fill="none" stroke="#5b3a29" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="-14" cy="-3" r="4" fill="#fff"/><circle cx="14" cy="-3" r="4" fill="#fff"/><circle cx="-14" cy="-3" r="2.2" fill="#24160c"/><circle cx="14" cy="-3" r="2.2" fill="#24160c"/>
    </symbol>
  </defs></svg>`);
  const art = (it, cls) => `<svg viewBox="${it.cx - it.r} ${it.cy - it.r} ${it.r * 2} ${it.r * 2}" ${cls ? `class="${cls}"` : ""} role="img" aria-label="${esc(it.n)}"><use href="#vimg"/></svg>`;

  /* ---------- Zona clicable, letrero y puntos sobre cada peluche ---------- */
  stage.insertAdjacentHTML("beforeend",
    `<button id="wz" type="button" aria-label="Ver los peluches de la ventana"></button><div id="wh">🧸 Ver peluches 3D</div>` );
  document.body.insertAdjacentHTML("beforeend", `<div id="vit" aria-hidden="true"><div class="vbox"><svg viewBox="0 0 1024 572" class="vimg" role="img" aria-label="Vitrina de peluches"><use href="#vimg"/></svg>` +
    PELUCHES.map((it, i) =>
      `<button class="vh" type="button" data-i="${i}" style="left:${(it.cx / 1024 * 100).toFixed(2)}%;top:${(it.cy / 572 * 100).toFixed(2)}%" aria-label="${esc(it.n)}"><svg viewBox="0 0 20 20" aria-hidden="true"><text x="10" y="14.3" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" style="font-family:system-ui,sans-serif">${i + 1}</text></svg><b>${esc(it.n)}</b></button>`).join("") + `</div></div>`);

  /* ---------- Panel ---------- */
  document.body.insertAdjacentHTML("beforeend", `<aside id="pp" role="dialog" aria-label="Peluches de la ventana" aria-hidden="true"></aside>`);
  const pp = q("#pp");
  let sel = null, tallaSel = null;

  const top = (title, back) => `<div class="pp-top">${back ? `<button class="btn ghost sm" data-a="list">← Todos</button>` : `<h3>${title}</h3>`}<button class="btn ghost sm" data-a="close">Volver a la fachada</button></div>`;

  function vLista(){
    pp.innerHTML = top("Peluches") + `<div class="pp-body">
      <p class="pp-sub">Toca un peluche de la vitrina o elígelo aquí para verlo solo y darle vuelta.</p>
      <div class="pp-h">Selecciona un modelo</div>
      <div class="pgrid">${PELUCHES.map((it, i) => `<button class="pcard" data-i="${i}">${art(it)}<b>${esc(it.n)}</b><small>desde ${money(desde(it))}</small><i>${it.tallas.length} ${it.tallas.length > 1 ? "tallas" : "talla"}</i></button>`).join("")}</div>
      <p class="pp-note">Los peluches son los de la foto; nombres, tallas y precios son de ejemplo y se editan en <code>PELUCHES</code> y <code>TALLAS</code>, al inicio del script de peluches.</p>
    </div>`;
    pp.scrollTop = 0;
  }
  function vFicha(i){
    const it = PELUCHES[i];
    if(!it.tallas.includes(tallaSel)) tallaSel = it.tallas[0];
    const t = talla(tallaSel), pr = precio(it, tallaSel);
    const msg = `Hola, quiero el peluche "${it.n}" talla ${t.k} (${t.cm}) por ${money(pr)}. ¿Está disponible?`;
    pp.innerHTML = top("", true) + `<div class="pp-body pd">
      <div class="pd-art" style="background:radial-gradient(circle at 50% 40%,#fff,${it.c}40)">${art(it)}</div>
      <h4>${esc(it.n)}</h4><p class="d">${esc(it.desc)}</p>
      <div class="pp-h">Elige el tamaño</div>
      <div class="chips">${it.tallas.map(k => `<button class="chip" data-t="${k}" aria-pressed="${k === tallaSel}">${k}<small>${talla(k).cm}</small></button>`).join("")}</div>
      <div class="price">${money(pr)}<small>Talla ${t.k} · aprox. ${t.cm}</small></div>
      <div class="pp-h">Características</div>
      <ul class="feat">
        <li><span>Material</span><span>${esc(it.material)}</span></li>
        <li><span>Colores</span><span>${esc(it.colores)}</span></li>
        <li><span>Edad</span><span>${esc(it.edad)}</span></li>
        <li><span>Detalle</span><span>${esc(it.detalle)}</span></li>
        <li><span>Cuidado</span><span>${CUIDADO}</span></li>
      </ul>
      <div class="pd-act"><button class="btn" type="button" data-a="gift">🎁 Agregar a mi caja</button><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}">Pedir por WhatsApp</a></div>
    </div>`;
    pp.scrollTop = 0;
  }
  function elegir(i){
    sel = i; qa(".vh").forEach((b, k) => b.classList.toggle("act", k === i));
    vFicha(i);
  }
  function lista(){ sel = null; qa(".vh").forEach(b => b.classList.remove("act")); vLista(); }

  pp.addEventListener("click", e => {
    const b = e.target.closest("button"); if(!b) return;
    if(b.dataset.a === "close") cerrar();
    else if(b.dataset.a === "list") lista();
    else if(b.dataset.a === "gift" && window.Regalo){
      const it = PELUCHES[sel], t = talla(tallaSel);
      Regalo.add({id:"p-" + it.n + "-" + tallaSel, n:it.n, d:`${t.k} · ${t.cm}`, p:precio(it, tallaSel), ico:{t:"v", cx:it.cx, cy:it.cy, r:it.r}});
    }
    else if(b.classList.contains("pcard")) elegir(+b.dataset.i);
    else if(b.classList.contains("chip")){ tallaSel = b.dataset.t; const y = pp.scrollTop; vFicha(sel); pp.scrollTop = y; }
  });
  q("#vit").addEventListener("click", e => {
    const h = e.target.closest(".vh"); if(h){ elegir(+h.dataset.i); pp.classList.add("show"); }
  });

  /* ---------- Zoom hacia la ventana ---------- */
  let abierto = false, ocupado = false;
  const movil = () => matchMedia("(max-width:860px)").matches;
  function transformVentana(){
    // posiciones "en reposo" (sin zoom), calculadas a mano para no depender del zoom actual
    const w = stage.offsetWidth, h = stage.offsetHeight, L = stage.offsetLeft, T0 = stage.offsetTop;
    const navH = q("#nav") ? q("#nav").offsetHeight : 0;
    const k = w / FW;
    const P = {x: L + GLASS.cx * k, y: T0 + GLASS.cy * k};        // centro del cristal
    const O = {x: L + w * .496,     y: T0 + h * .664};            // origen del zoom (centro de la puerta)
    let availW = innerWidth, availH = innerHeight - navH, tx = innerWidth / 2, ty = navH + availH / 2;
    if(movil()){ availH = innerHeight - navH - innerHeight * .46; ty = navH + availH / 2; }
    else { availW = innerWidth - 410; tx = availW / 2; }
    const s = Math.min(availW * .88 / (GLASS.w * k), availH * .92 / (GLASS.h * k));
    const dx = tx - O.x - s * (P.x - O.x), dy = ty - O.y - s * (P.y - O.y);
    return `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${s.toFixed(3)})`;
  }
  function abrir(){
    if(abierto || ocupado) return;
    if(q("#shop.open") || q(".page.open")) return;
    ocupado = true; abierto = true;
    stage.classList.add("win");
    lista();
    setTimeout(() => { pp.classList.add("show"); pp.setAttribute("aria-hidden","false"); q("#vit").classList.add("show"); q("#vit").setAttribute("aria-hidden","false"); }, 60);
    setTimeout(() => { stage.classList.add("on"); ocupado = false; }, 800);
  }
  function cerrar(){
    if(!abierto) return;
    abierto = false; ocupado = true;
    stage.classList.remove("on"); pp.classList.remove("show"); pp.setAttribute("aria-hidden","true");
    qa(".vh").forEach(b => b.classList.remove("act"));
    q("#vit").classList.remove("show");
    stage.style.transform = "";
    setTimeout(() => { stage.classList.remove("win"); ocupado = false; }, 800);
  }
  q("#wz").addEventListener("click", abrir);
  document.addEventListener("keydown", e => {
    if(e.key !== "Escape" || !abierto) return;
    if(sel !== null) lista(); else cerrar();
  });
  // Navegar con la barra superior cierra la vista de peluches
  document.addEventListener("click", e => { if(abierto && e.target.closest("#nav a[data-r]")) cerrar(); }, true);
  
})();
