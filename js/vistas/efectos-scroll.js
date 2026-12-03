/* ============================================================
   EFECTO DE SCROLL EN TODOS LOS PRODUCTOS (capa nueva, no toca el código original)
   A) Tarjetas de producto (flores, ramos eternos, peluches, regalos, extras de la caja, ramos del jardín):
      parallax, inclinación 3D y zoom según su posición al desplazarse, suavizado con LERP.
   B) Vitrinas (peluches y regalos): al desplazar la rueda o arrastrar sobre la foto, la vitrina se acerca
      y recorre los productos de izquierda a derecha; los puntos de selección siguen a cada producto.
   Usa solo propiedades individuales (translate / scale / rotate), así que no choca con los hover ni las
   animaciones existentes. Respeta prefers-reduced-motion y solo anima mientras hay movimiento.
   ============================================================ */
(function(){
  "use strict";
  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const EASE = 0.14;                                              // actual += (objetivo - actual) * EASE

  /* ---------- Para agregar más productos al efecto: añade su selector aquí ---------- */
  const TARJETAS = "#shop .item, #shop .eitem, #pp .pcard, #pp2 .pcard, #jar .rc, .xcard";
  const GIROS    = ".pot, .em, svg";                              // elemento interno que además gira un poco

  /* Estilos: css/efectos-scroll.css */

  /* ======================= A) TARJETAS ======================= */
  const estado = new WeakMap(); let padres = new WeakMap();
  let sucio = true, raf = 0;
  const scroller = el => {
    let r = padres.get(el); if(r) return r;
    for(r = el.parentElement; r && r !== document.body; r = r.parentElement){ const o = getComputedStyle(r).overflowY; if((o === "auto" || o === "scroll") && r.scrollHeight > r.clientHeight + 2) break; }
    r = (r && r !== document.body) ? r : null; padres.set(el, r); return r;
  };
  function tarjetas(){
    let mueve = false, n = 0;
    const vh = innerHeight;
    qa(TARJETAS).forEach((el, k) => {
      const r = el.getBoundingClientRect(); if(!r.width) return;
      const sp = scroller(el), box = sp ? sp.getBoundingClientRect() : {top:0, height:vh};
      if(r.bottom < box.top - 120 || r.top > box.top + box.height + 120){ return; }          // fuera de pantalla: no se toca
      const d = clamp(((r.top + r.height / 2) - (box.top + box.height / 2)) / (box.height / 2), -1.4, 1.4);
      const idx = el.dataset.sci || (el.dataset.sci = String(k)), col = (+idx) % 3;
      const t = {ty:d * (5 + col * 3), sc:1 - clamp(Math.abs(d) - .5, 0, 1) * .14, rx:d > 0 ? d * 16 : d * 6, sp:d * 38};
      let s = estado.get(el); if(!s){ s = {ty:t.ty, sc:t.sc, rx:t.rx, sp:t.sp}; estado.set(el, s); }
      ["ty", "sc", "rx", "sp"].forEach(p => { const dd = t[p] - s[p]; if(Math.abs(dd) > .002) mueve = true; s[p] += dd * EASE; });
      el.style.translate = "0 " + s.ty.toFixed(2) + "px"; el.style.scale = s.sc.toFixed(4); el.style.rotate = "1 0 0 " + s.rx.toFixed(2) + "deg";
      const ic = q(GIROS, el); if(ic){ ic.style.rotate = (s.sp * .6).toFixed(2) + "deg"; }
      n++;
    });
    return mueve;
  }
  function limpiar(){ qa(TARJETAS).forEach(el => { el.style.translate = el.style.scale = el.style.rotate = ""; const ic = q(GIROS, el); if(ic) ic.style.rotate = ""; }); }
  function bucle(){
    raf = 0; if(reduce()) return;
    const mueve = tarjetas(); sucio = false;
    if(mueve) raf = requestAnimationFrame(bucle);
  }
  const arranca = () => { sucio = true; if(!raf && !reduce()) raf = requestAnimationFrame(bucle); };
  document.addEventListener("scroll", arranca, {capture:true, passive:true});
  addEventListener("resize", () => { padres = new WeakMap(); arranca(); });
  /* Cuando se abre una sección o se vuelve a pintar un panel, se recalcula */
  new MutationObserver(() => { padres = new WeakMap(); arranca(); }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:["class"]});
  if(reduce()) limpiar();
  arranca();

  /* ======================= B) VITRINAS ======================= */
  function vitrina(sel, hot){
    const root = q(sel), box = root && q(".vbox", root), img = box && q(".vimg", box); if(!box || !img) return;
    const hs = qa(hot, box).map(h => ({el:h, x:parseFloat(h.style.left) / 100, y:parseFloat(h.style.top) / 100}));
    const hint = document.createElement("div"); hint.className = "sc-hint"; hint.textContent = "Desplaza o arrastra para recorrer la vitrina"; box.appendChild(hint);
    let p = 0, tar = 0, vr = 0, drag = null, movido = false;
    const aplica = () => {
      const W = box.clientWidth, H = box.clientHeight, z = ease(clamp(p / .15, 0, 1)), u = clamp((p - .15) / .85, 0, 1), s = 1 + .75 * z;
      const fx = lerp(.5, lerp(.22, .78, u), z), fy = .5, fxs = fx + (.5 - fx) * z;
      const tx = clamp((fxs - fx * s) * W, W - W * s, 0), ty = clamp((.5 - fy * s) * H, H - H * s, 0);        // la foto nunca deja huecos
      img.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
      hs.forEach(h => { h.el.style.translate = `${(h.x * (s - 1) * W + tx).toFixed(1)}px ${(h.y * (s - 1) * H + ty).toFixed(1)}px`; });
      hint.style.opacity = p > .02 ? 0 : 1;
    };
    const reset = () => { p = tar = 0; img.style.transform = ""; hs.forEach(h => h.el.style.translate = ""); hint.style.opacity = 1; };
    const loop = () => { vr = 0; if(!root.classList.contains("show")) return reset();
      p = reduce() ? tar : lerp(p, tar, EASE); aplica(); if(Math.abs(tar - p) > .0008) vr = requestAnimationFrame(loop); };
    const go = () => { if(!vr) vr = requestAnimationFrame(loop); };
    box.addEventListener("wheel", e => { if(!root.classList.contains("show")) return; e.preventDefault(); tar = clamp(tar + (e.deltaY + e.deltaX) * .0014, 0, 1); go(); }, {passive:false});
    box.addEventListener("pointerdown", e => { if(!root.classList.contains("show")) return; drag = {x:e.clientX, t:tar}; movido = false; });
    box.addEventListener("pointermove", e => { if(!drag) return; const dx = e.clientX - drag.x; if(Math.abs(dx) > 6){ movido = true; } if(movido){ tar = clamp(drag.t - dx / box.clientWidth * 1.1 + (drag.t < .15 ? .15 : 0) * 0, 0, 1); go(); } });
    const fin = () => { drag = null; }; box.addEventListener("pointerup", fin); box.addEventListener("pointercancel", fin);
    box.addEventListener("click", e => { if(movido){ e.stopPropagation(); e.preventDefault(); movido = false; } }, true);   // un arrastre no abre producto
    new MutationObserver(() => { if(!root.classList.contains("show")) reset(); }).observe(root, {attributes:true, attributeFilter:["class"]});
    addEventListener("resize", () => { if(p > 0) aplica(); });
  }
  vitrina("#vit2", ".vh2");   // la vitrina de peluches ya no se mueve en conjunto: cada peluche tiene su vista
})();
