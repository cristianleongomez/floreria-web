/* ============================================================
   VENTANA DERECHA: regalos, globos, tazas y cajas (capa nueva)
   ============================================================ */
(function(){
  "use strict";
  const W = 846, H = 1024;
  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n);
  const stage = q("#stage"); if(!stage) return;
  const wa = (typeof WHATSAPP !== "undefined") ? WHATSAPP : "573000000000";
  PRODUCTOS_VITRINA.forEach(it => { it.r = Math.min(it.r, it.cx, it.cy, W - it.cx, H - it.cy); });   // el recorte nunca sale de la foto
  const vb = it => `${it.cx - it.r} ${it.cy - it.r} ${it.r * 2} ${it.r * 2}`;
  const art = it => `<svg viewBox="${vb(it)}" role="img" aria-label="${esc(it.n)}"><use href="#vimg2"/></svg>`;

  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><image id="vimg2" href="assets/img/vitrina-regalos.jpg" width="${W}" height="${H}"/></defs></svg>`);

  /* zona clicable sobre la ventana derecha + letrero */
  stage.insertAdjacentHTML("beforeend", `<button id="wz2" type="button" aria-label="Ver los detalles y regalos de la ventana"></button><div id="wh2">🎁 Ver detalles</div>`);
  document.body.insertAdjacentHTML("beforeend", `<div id="vit2" aria-hidden="true"><div class="vbox"><svg viewBox="0 0 ${W} ${H}" class="vimg" role="img" aria-label="Vitrina de regalos"><use href="#vimg2"/></svg>` +
    PRODUCTOS_VITRINA.map((it, i) => `<button class="vh2" type="button" data-i="${i}" style="left:${(it.cx / W * 100).toFixed(2)}%;top:${(it.cy / H * 100).toFixed(2)}%" aria-label="${esc(it.n)}"><i></i><b>${esc(it.n)}</b></button>`).join("") + `</div></div>`);
  document.body.insertAdjacentHTML("beforeend", `<aside id="pp2" role="dialog" aria-label="Detalles y regalos de la ventana" aria-hidden="true"></aside>`);
  const pp = q("#pp2"), vit = q("#vit2");
  let sel = null, abierto = false, ocupado = false;
  const top = (t, back) => `<div class="pp-top">${back ? `<button class="btn ghost sm" data-a="list">← Todos</button>` : `<h3>${t}</h3>`}<button class="btn ghost sm" data-a="close">Volver a la fachada</button></div>`;

  function vLista(){
    const cats = [...new Set(PRODUCTOS_VITRINA.map(x => x.c))];
    pp.innerHTML = top("Detalles y regalos") + `<div class="pp-body"><p class="pp-sub">Toca un producto de la vitrina o elígelo aquí. Puedes agregar lo que quieras a tu caja de regalo.</p>` +
      cats.map(c => `<div class="pp-h">${esc(c)}</div><div class="pgrid">${PRODUCTOS_VITRINA.map((it, i) => it.c !== c ? "" : `<button class="pcard" data-i="${i}">${art(it)}<b>${esc(it.n)}</b><small>${money(it.p)}</small></button>`).join("")}</div>`).join("") +
      `<p class="pp-note">Nombres y precios son de ejemplo y se editan en <code>P</code>, al inicio de este script.</p></div>`;
    pp.scrollTop = 0;
  }
  function vFicha(i){
    const it = PRODUCTOS_VITRINA[i], msg = `Hola, quiero "${it.n}" por ${money(it.p)}. ¿Está disponible?`;
    pp.innerHTML = top("", true) + `<div class="pp-body pd"><div class="pd-art" style="background:radial-gradient(circle at 50% 40%,#fff,#f4c6d655)">${art(it)}</div>
      <h4>${esc(it.n)}</h4><p class="d">${esc(it.d)}. Producto de la vitrina de ${esc(it.c.toLowerCase())}.</p>
      <div class="price">${money(it.p)}<small>Precio por unidad</small></div>
      <div class="pp-h">Características</div>
      <ul class="feat"><li><span>Tipo</span><span>${esc(it.t)}</span></li><li><span>Detalle</span><span>${esc(it.d)}</span></li><li><span>Categoría</span><span>${esc(it.c)}</span></li><li><span>Ideal para</span><span>Combinar con flores, peluches o chocolates</span></li></ul>
      <div class="pd-act"><button class="btn" type="button" data-a="gift">🎁 Agregar a mi caja</button><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}">Pedir por WhatsApp</a></div></div>`;
    pp.scrollTop = 0;
  }
  const elegir = i => { sel = i; qa(".vh2").forEach((b, k) => b.classList.toggle("act", k === i)); vFicha(i); };
  const lista = () => { sel = null; qa(".vh2").forEach(b => b.classList.remove("act")); vLista(); };

  pp.addEventListener("click", e => {
    const b = e.target.closest("button"); if(!b) return;
    if(b.dataset.a === "close") cerrar();
    else if(b.dataset.a === "list") lista();
    else if(b.dataset.a === "gift" && window.Regalo){ const it = PRODUCTOS_VITRINA[sel]; Regalo.add({id:"w2-" + it.n, n:it.n, d:it.t, p:it.p, ico:{t:"v", s:"2", cx:it.cx, cy:it.cy, r:it.r}}); }
    else if(b.classList.contains("pcard")) elegir(+b.dataset.i);
  });
  vit.addEventListener("click", e => { const h = e.target.closest(".vh2"); if(h){ elegir(+h.dataset.i); pp.classList.add("show"); } });

  /* zoom hacia la ventana derecha (misma mecánica que la izquierda) */
  const movil = () => matchMedia("(max-width:860px)").matches;
  function transformV(){
    const w = stage.offsetWidth, h = stage.offsetHeight, L = stage.offsetLeft, T0 = stage.offsetTop;
    const navH = q("#nav") ? q("#nav").offsetHeight : 0;
    const Pc = {x: L + w * .728, y: T0 + h * .647}, O = {x: L + w * .496, y: T0 + h * .664};
    let availW = innerWidth, availH = innerHeight - navH, tx = innerWidth / 2, ty = navH + availH / 2;
    if(movil()){ availH = innerHeight - navH - innerHeight * .46; ty = navH + availH / 2; } else { availW = innerWidth - 410; tx = availW / 2; }
    const s = Math.min(availW * .88 / (w * .118), availH * .92 / (h * .32));
    return `translate(${(tx - O.x - s * (Pc.x - O.x)).toFixed(1)}px,${(ty - O.y - s * (Pc.y - O.y)).toFixed(1)}px) scale(${s.toFixed(3)})`;
  }
  function abrir(){
    if(abierto || ocupado) return;
    if(q("#shop.open") || q(".page.open") || stage.classList.contains("win")) return;
    ocupado = abierto = true;
    stage.classList.add("win");
    lista();
    setTimeout(() => { pp.classList.add("show"); pp.setAttribute("aria-hidden","false"); vit.classList.add("show"); vit.setAttribute("aria-hidden","false"); }, 60);
    setTimeout(() => { ocupado = false; }, 800);
  }
  function cerrar(){
    if(!abierto) return;
    abierto = false; ocupado = true;
    vit.classList.remove("show"); vit.setAttribute("aria-hidden","true"); pp.classList.remove("show"); pp.setAttribute("aria-hidden","true");
    qa(".vh2").forEach(b => b.classList.remove("act"));
    stage.style.transform = "";
    setTimeout(() => { stage.classList.remove("win"); ocupado = false; }, 800);
  }
  q("#wz2").addEventListener("click", abrir);
  document.addEventListener("keydown", e => { if(e.key !== "Escape" || !abierto) return; if(sel !== null) lista(); else cerrar(); });
  document.addEventListener("click", e => { if(abierto && e.target.closest("#nav a[data-r]")) cerrar(); }, true);
  window.addEventListener("hashchange", () => { if(abierto && location.hash !== "#inicio" && location.hash !== "") cerrar(); });

  /* atajo en la caja de regalo */
  const seg = q(".seguir");
  if(seg) seg.insertAdjacentHTML("beforeend", `<button class="btn ghost" type="button" data-go="detalles">🎈 Globos, tazas y cajas</button>`);
})();
