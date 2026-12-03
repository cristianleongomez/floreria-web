/* ============================================================
   CAPA NUEVA (no toca el código original):
   1) Visor 360° en <canvas> para los productos de las vitrinas (giro con arrastre o scroll + LERP).
   2) "Flores en vivo": sección inmersiva con flores dibujadas en <canvas> que se abren con el scroll.
   Rendimiento: devicePixelRatio máx. 2, rAF solo mientras es visible (IntersectionObserver),
   eventos limpiados al cerrar y soporte de prefers-reduced-motion.
   ============================================================ */
(function(){
  "use strict";
  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0) + " COP";
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  const EASE = 0.1;                                   // factor LERP: actual += (objetivo - actual) * EASE


  /* ---------- Estilos ---------- */
  /* Estilos: css/visor-jardin.css */

  /* ======================================================================
     1) VISOR 360°
     ====================================================================== */
  document.body.insertAdjacentHTML("beforeend", `<div id="v360" role="dialog" aria-modal="true" aria-label="Vista giratoria del producto" aria-hidden="true">
    <div class="box"><div class="cv" id="v-cv"><canvas></canvas><button class="x" type="button" aria-label="Cerrar">✕</button><div class="tip">Arrastra o desplaza para girarlo</div></div>
    <div class="info"><h3></h3><p class="d"></p><div class="pr"></div><div><span class="qty"><button type="button" data-q="-1" aria-label="Menos">−</button><b>1</b><button type="button" data-q="1" aria-label="Más">+</button></span></div>
    <button class="btn" type="button" id="v-add">🎁 Agregar a la caja</button></div></div></div>`);
  const V = q("#v360"), vcv = q("#v-cv"), vc = q("canvas", V), vx = vc.getContext("2d");
  const layer = document.createElement("canvas"), lx = layer.getContext("2d");
  let vPanel = null, tex = null, seq = null, vAng = 0, vTar = 0, vAuto = true, vRaf = 0, vVis = false, vQty = 1, vDrag = null, vIO = null, vT0 = 0;

  /* Recorta el producto de la foto de la vitrina (misma foto del <use href="#vimg"> de la ficha). */
  function recorte(svg){
    const vb = (svg.getAttribute("viewBox") || "").split(/\s+/).map(Number), use = svg.querySelector("use");
    if(vb.length !== 4 || !use) return null;
    const im = q((use.getAttribute("href") || use.getAttribute("xlink:href") || "").replace(/^.*#/, "#"));
    if(!im) return null;
    return new Promise(res => {
      const img = new Image(); img.onload = () => {
        const k = img.naturalWidth / (parseFloat(im.getAttribute("width")) || img.naturalWidth), S = 480, c = document.createElement("canvas"), x = c.getContext("2d");
        c.width = c.height = S; x.drawImage(img, vb[0] * k, vb[1] * k, vb[2] * k, vb[3] * k, 0, 0, S, S);
        x.globalCompositeOperation = "destination-in";                       // borde suave y circular
        const g = x.createRadialGradient(S / 2, S / 2, S * .30, S / 2, S / 2, S * .5); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.fillRect(0, 0, S, S); res(c);
      }; img.onerror = () => res(null); img.src = im.getAttribute("href") || im.getAttribute("xlink:href");
    });
  }
  /* Secuencia real (si hay carpeta de frames para este producto). */
  function cargarSecuencia(cfg){
    return new Promise(res => {
      const n = cfg.n || 36, ext = cfg.ext || "webp", arr = new Array(n); let ok = 0, fin = 0;
      for(let i = 0; i < n; i++){ const im = new Image(); im.onload = () => { ok++; if(++fin === n) res(ok === n ? arr : null); }; im.onerror = () => { if(++fin === n) res(null); };
        im.src = cfg.dir + "frame_" + String(i + 1).padStart(3, "0") + "." + ext; arr[i] = im; }
    });
  }
  function medir(){
    const r = vcv.getBoundingClientRect(), d = dpr(), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if(vc.width !== w || vc.height !== h){ vc.width = layer.width = w; vc.height = layer.height = h; }
  }
  /* Giro procedural: la foto se proyecta como una tarjeta que rota sobre el eje vertical con perspectiva. */
  function dibujaGiro(t){
    const W = vc.width, H = vc.height, cx = W / 2, s = Math.min(W, H * 1.05) * .74, half = s / 2, th = vAng, cs = Math.cos(th), sn = Math.sin(th), f = half * 4.2;
    vx.clearRect(0, 0, W, H); lx.clearRect(0, 0, W, H);
    const bob = reduce() ? 0 : Math.sin(t / 900) * H * .008, cy = H * .47 + bob;
    const sh = vx.createRadialGradient(cx, H * .86, 2, cx, H * .86, half * .85);          // sombra en el suelo
    sh.addColorStop(0, "rgba(80,20,80," + (.28 - Math.abs(sn) * .08) + ")"); sh.addColorStop(1, "rgba(80,20,80,0)");
    vx.save(); vx.translate(0, 0); vx.scale(1, .22); vx.fillStyle = sh; vx.beginPath(); vx.arc(cx, H * .86 / .22, half * .85, 0, 7); vx.fill(); vx.restore();
    const STEP = 2, tw = tex.width, th2 = tex.height, cols = tw / STEP;
    for(let i = 0; i < cols; i++){
      const u0 = i / cols * 2 - 1, u1 = (i + 1) / cols * 2 - 1;
      const z0 = u0 * half * sn, z1 = u1 * half * sn, p0 = f / (f + z0), p1 = f / (f + z1);
      const x0 = cx + u0 * half * cs * p0, x1 = cx + u1 * half * cs * p1, hh = s * (p0 + p1) / 2;
      const xa = Math.min(x0, x1), wd = Math.abs(x1 - x0) + .8;
      lx.drawImage(tex, i * STEP, 0, STEP, th2, xa, cy - hh / 2, wd, hh);
    }
    lx.globalCompositeOperation = "source-atop";                                       // luz: más oscuro de canto y por detrás
    lx.fillStyle = "rgba(60,10,70," + (.34 * (1 - Math.abs(cs)) + (cs < 0 ? .16 : 0)).toFixed(3) + ")"; lx.fillRect(0, 0, W, H);
    lx.globalCompositeOperation = "source-over"; vx.drawImage(layer, 0, 0);
  }
  function dibujaSecuencia(){
    const W = vc.width, H = vc.height, n = seq.length, k = ((vAng / (Math.PI * 2)) % 1 + 1) % 1, im = seq[Math.floor(k * n) % n];
    const s = Math.min(W, H) * .9, r = im.naturalWidth / im.naturalHeight, w = r >= 1 ? s : s * r, h = r >= 1 ? s / r : s;
    vx.clearRect(0, 0, W, H); vx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }
  function vLoop(t){
    vRaf = 0; if(!V.classList.contains("show") || !vVis) return;
    if(vAuto && !reduce()) vTar += .006;
    vAng += reduce() ? (vTar - vAng) : (vTar - vAng) * EASE;                           // LERP
    if(seq) dibujaSecuencia(); else if(tex) dibujaGiro(t);
    vRaf = requestAnimationFrame(vLoop);
  }
  const vStart = () => { if(!vRaf && V.classList.contains("show") && vVis) vRaf = requestAnimationFrame(vLoop); };
  async function abrirVisor(panel){
    const art = q(".pd-art svg", panel); if(!art) return;
    vPanel = panel; q("h3", V).textContent = (q("h4", panel) || {}).textContent || "";
    q(".d", V).textContent = (q("p.d", panel) || {}).textContent || "";
    const pe = q(".price", panel); q(".pr", V).textContent = pe ? (pe.firstChild ? pe.firstChild.textContent.trim() : pe.textContent.trim()) : "";
    vQty = 1; q(".qty b", V).textContent = 1; vAng = 0; vTar = 0; vAuto = true; tex = null; seq = null;
    V.classList.add("show"); V.setAttribute("aria-hidden", "false"); medir(); vVis = true; vStart();
    const nombre = q("h3", V).textContent, cfg = FRAMES_PRODUCTOS[nombre];
    if(cfg){ const s = await cargarSecuencia(cfg); if(s) seq = s; }
    if(!seq) tex = await recorte(art);
    vStart();
  }
  function cerrarVisor(){ V.classList.remove("show"); V.setAttribute("aria-hidden", "true"); cancelAnimationFrame(vRaf); vRaf = 0; vVis = false; vPanel = null; tex = null; seq = null; }
  /* Entradas: arrastre horizontal y rueda, ambas suavizadas por el LERP del bucle */
  vcv.addEventListener("pointerdown", e => { if(e.target.closest(".x")) return; vDrag = {x:e.clientX, t:vTar}; vAuto = false; try { vcv.setPointerCapture(e.pointerId); } catch(_){} });
  vcv.addEventListener("pointermove", e => { if(vDrag){ vTar = vDrag.t + (e.clientX - vDrag.x) * .012; vStart(); } });
  const finDrag = () => { vDrag = null; };
  vcv.addEventListener("pointerup", finDrag); vcv.addEventListener("pointercancel", finDrag);
  vcv.addEventListener("wheel", e => { e.preventDefault(); vAuto = false; vTar += (e.deltaY + e.deltaX) * .004; vStart(); }, {passive:false});
  V.addEventListener("click", e => {
    if(e.target === V || e.target.closest(".x")) return cerrarVisor();
    const b = e.target.closest("[data-q]");
    if(b){ vQty = clamp(vQty + +b.dataset.q, 1, 20); q(".qty b", V).textContent = vQty; }
    if(e.target.closest("#v-add") && vPanel){ const g = q('[data-a="gift"]', vPanel); if(g){ for(let i = 0; i < vQty; i++) g.click(); cerrarVisor(); } }
  });
  document.addEventListener("keydown", e => { if(e.key === "Escape" && V.classList.contains("show")){ e.stopPropagation(); cerrarVisor(); } }, true);
  vIO = new IntersectionObserver(es => { vVis = es[0].isIntersecting && V.classList.contains("show"); vVis ? vStart() : (cancelAnimationFrame(vRaf), vRaf = 0); }); vIO.observe(vc);
  addEventListener("resize", () => { if(V.classList.contains("show")) medir(); });
  /* Inyecta el botón "Ver girando" en las fichas de peluches (#pp) y de detalles/regalos (#pp2) */
  ["#pp2"].forEach(sel => {
    const p = q(sel); if(!p) return;
    const poner = () => { const a = q(".pd-art", p); if(a && !(a.nextElementSibling && a.nextElementSibling.classList.contains("v360b"))){
      const b = document.createElement("button"); b.type = "button"; b.className = "v360b"; b.textContent = "🔄 Ver girando (360°)"; b.addEventListener("click", () => abrirVisor(p)); a.after(b); } };
    new MutationObserver(poner).observe(p, {childList:true}); poner();
  });

  /* ======================================================================
     2) FLORES EN VIVO (secuencia floral en <canvas> controlada por scroll)
     ====================================================================== */
  const menu = q("#menu"), adminLink = menu && q('a[data-r="admin"]', menu);
  if(menu){ const a = document.createElement("a"); a.href = "#jardin"; a.dataset.r = "jardin"; a.textContent = "Flores en vivo"; (adminLink || menu.lastElementChild).before(a); }
  document.body.insertAdjacentHTML("beforeend", `<div id="jar" aria-hidden="true" aria-label="Flores en vivo">
    <div class="track"><div class="stick"><canvas></canvas>
      <button class="back" type="button">← Volver a la fachada</button>
      <div class="copy"><h2>Entra al jardín</h2><p>Desliza hacia abajo y mira cómo se abren las flores</p></div><div class="hint">Desliza ↓</div></div></div>
    <section class="shop"><h3>Llévate el jardín a casa</h3><div class="grid">${RAMOS.map((r, i) => `<article class="rc"><div class="em">${r.e}</div><b>${esc(r.n)}</b><small>${esc(r.d)}</small><div class="pr">${money(r.p)}</div>
      <div class="row"><span class="qty"><button type="button" data-q="-1" data-i="${i}" aria-label="Menos">−</button><b id="jq${i}">1</b><button type="button" data-q="1" data-i="${i}" aria-label="Más">+</button></span>
      <button class="btn sm" type="button" data-add="${i}">🎁 Agregar a la caja</button></div></article>`).join("")}</div></section></div>`);
  const J = q("#jar"), jc = q("canvas", J), jx = jc.getContext("2d"), track = q(".track", J), hint = q(".hint", J);
  let jCur = 0, jTar = 0, jRaf = 0, jVis = false, jSeq = null;
  const jq = RAMOS.map(() => 1);

  /* ----- Fuente de frames desacoplada: cada fuente dibuja el cuadro para el progreso p (0..1) ----- */
  const petalo = (x, len, wid, c0, c1) => { const g = x.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g;
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(wid, -len * .28, wid * .85, -len * .9, 0, -len); x.bezierCurveTo(-wid * .85, -len * .9, -wid, -len * .28, 0, 0); x.fill(); };
  function girasol(x, cx, cy, R, b, t){
    if(b <= 0) return; x.save(); x.translate(cx, cy);
    [[24, 1, 0, "#d98a00", "#ffd23a"], [24, .86, Math.PI / 24, "#e59b00", "#ffe15a"]].forEach(([n, sc,off, c0, c1]) => { for(let i = 0; i < n; i++){ x.save(); x.rotate(i * Math.PI * 2 / n + off + Math.sin(t / 1800 + i) * .015); petalo(x, R * sc * (.25 + .75 * b), R * .13 * (.4 + .6 * b), c0, c1); x.restore(); } });
    const cr = R * .44 * (.35 + .65 * b), g = x.createRadialGradient(0, 0, 0, 0, 0, cr); g.addColorStop(0, "#5a3410"); g.addColorStop(.7, "#3c2108"); g.addColorStop(1, "#6b4217");
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, cr, 0, 7); x.fill();
    const N = Math.floor(260 * b); for(let i = 1; i < N; i++){ const a = i * 2.39996, r = cr * Math.sqrt(i / 260) * .96; x.fillStyle = i % 3 ? "rgba(170,110,40,.7)" : "rgba(30,16,4,.7)"; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(.6, R * .014), 0, 7); x.fill(); }
    x.restore();
  }
  function rosa(x, cx, cy, R, b){
    if(b <= 0) return; x.save(); x.translate(cx, cy);
    for(let k = 6; k >= 0; k--){ const n = k > 3 ? 6 : 5, rad = R * (.2 + .13 * k) * (.35 + .65 * b), w = rad * .75;
      for(let i = 0; i < n; i++){ x.save(); x.rotate(i * Math.PI * 2 / n + k * .7); x.translate(0, -rad * .18); const t = k / 6;
        petalo(x, rad, w, `rgb(${120 + 60 * (1 - t)},${8 + 20 * (1 - t)},${34 + 30 * (1 - t)})`, `rgb(${200 + 40 * (1 - t)},${40 + 40 * (1 - t)},${70 + 40 * (1 - t)})`);
        x.strokeStyle = "rgba(60,0,20,.25)"; x.lineWidth = 1; x.stroke(); x.restore(); } }
    x.strokeStyle = "rgba(90,0,25,.5)"; x.lineWidth = R * .02; x.beginPath(); for(let a = 0; a < 9; a += .3){ const r = R * .035 * a * (.4 + b * .6); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke();
    x.restore();
  }
  function peonia(x, cx, cy, R, b){
    if(b <= 0) return; x.save(); x.translate(cx, cy);
    for(let k = 0; k < 5; k++){ const n = 11 - k, rad = R * (1 - k * .15) * (.3 + .7 * b), t = k / 4;
      for(let i = 0; i < n; i++){ x.save(); x.rotate(i * Math.PI * 2 / n + k * .5); petalo(x, rad, rad * .42, `rgb(${236 + 10 * t},${150 + 60 * t},${190 + 40 * t})`, `rgb(255,${222 + 20 * t},${236 + 10 * t})`);
        x.strokeStyle = "rgba(190,70,120,.22)"; x.lineWidth = 1; x.stroke(); x.restore(); } }
    if(b > .75){ x.fillStyle = "#f6c945"; const a = (b - .75) * 4; for(let i = 0; i < 26; i++){ const an = i * 2.4, r = R * .13 * Math.sqrt(i / 26) * 1.6; x.globalAlpha = a; x.beginPath(); x.arc(Math.cos(an) * r, Math.sin(an) * r, R * .018, 0, 7); x.fill(); } x.globalAlpha = 1; }
    x.restore();
  }
  function tallo(x, x0, y0, x1, y1, bx, g, w){
    if(g <= 0) return; const cxp = bx, cyp = (y0 + y1) / 2; x.save(); x.lineCap = "round"; x.lineWidth = w;
    const grad = x.createLinearGradient(x0, y0, x1, y1); grad.addColorStop(0, "#1f5a2a"); grad.addColorStop(1, "#4f9b3b"); x.strokeStyle = grad; x.beginPath();
    for(let i = 0; i <= 24; i++){ const s = i / 24 * g, u = 1 - s; const px = u * u * x0 + 2 * u * s * cxp + s * s * x1, py = u * u * y0 + 2 * u * s * cyp + s * s * y1; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    for(let k = 1; k <= 3; k++){ const s = (k / 4) * g, u = 1 - s, px = u * u * x0 + 2 * u * s * cxp + s * s * x1, py = u * u * y0 + 2 * u * s * cyp + s * s * y1;
      x.save(); x.translate(px, py); x.rotate((k % 2 ? 1 : -1) * 1.0); x.fillStyle = "#3c8a35"; petalo(x, w * 4.5 * g, w * 1.4, "#2c6a2a", "#5cb04a"); x.restore(); }
    x.restore();
  }
  const FuenteCanvas = {
    dibuja(x, W, H, p, t){
      const m = Math.min(W, H * 1.15), vert = W < H * .9, R = m * (vert ? .3 : .2);
      const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, `rgb(${18 + 55 * p},${38 + 82 * p},${25 + 65 * p})`); bg.addColorStop(1, `rgb(${34 + 140 * p},${68 + 105 * p},${52 + 78 * p})`);
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      const glow = x.createRadialGradient(W / 2, H * .35, 0, W / 2, H * .35, m * .9); glow.addColorStop(0, `rgba(255,220,150,${.55 * p})`); glow.addColorStop(1, "rgba(255,220,150,0)"); x.fillStyle = glow; x.fillRect(0, 0, W, H);
      const pos = vert ? [[.5, .36, 1, "g"], [.26, .64, .62, "r"], [.74, .6, .7, "p"]] : [[.5, .4, 1, "g"], [.25, .58, .62, "r"], [.75, .55, .72, "p"]];
      const base = [W / 2, H * 1.02], st = [.12, .28, .38], rr = [.5, .6, .7];
      pos.forEach(([fx, fy, sc], i) => { const g = ease(clamp(p / .35, 0, 1)); tallo(x, base[0] + (i - 1) * W * .02, base[1], W * fx, H * fy + R * sc * .3, W * (fx + (.5 - fx) * .45), g, Math.max(4, R * .07)); });
      pos.forEach(([fx, fy, sc, tp], i) => { const b = ease(clamp((p - st[i]) / rr[i], 0, 1)); const x0 = W * fx, y0 = H * fy + Math.sin(t / 1400 + i * 2) * R * .015; const r = R * sc;
        if(tp === "g") girasol(x, x0, y0, r, b, t); else if(tp === "r") rosa(x, x0, y0, r, b); else peonia(x, x0, y0, r, b); });
      x.fillStyle = "rgba(255,240,200,.85)";                                            // polen flotante
      for(let i = 0; i < 38; i++){ const a = i * 97.3, px = ((Math.sin(a) * .5 + .5) * W + Math.sin(t / 2200 + a) * 18), py = (((Math.cos(a * 1.7) * .5 + .5) * H - t * .012 * (1 + i % 4) + H * 4) % H);
        x.globalAlpha = .18 + .5 * p * ((i % 5) / 5); x.beginPath(); x.arc(px, py, 1 + (i % 3), 0, 7); x.fill(); } x.globalAlpha = 1;
    }
  };
  const FuenteImagenes = {
    dibuja(x, W, H, p){ const im = jSeq[Math.min(jSeq.length - 1, Math.floor(p * (jSeq.length - 1)))]; if(!im || !im.complete) return;
      const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }
  };
  async function elegirFuente(){
    if(FLORES_FUENTE.tipo !== "imagenes") return FuenteCanvas;
    const s = await cargarSecuencia(FLORES_FUENTE); if(s){ jSeq = s; return FuenteImagenes; } return FuenteCanvas;
  }
  let fuente = FuenteCanvas;

  function jMedir(){ const r = q(".stick", J).getBoundingClientRect(), d = dpr(), w = Math.round(r.width * d), h = Math.round(r.height * d); if(jc.width !== w || jc.height !== h){ jc.width = w; jc.height = h; } }
  const progreso = () => { const max = track.offsetHeight - q(".stick", J).offsetHeight; return max > 0 ? clamp(J.scrollTop / max, 0, 1) : 0; };
  function jLoop(t){
    jRaf = 0; if(!J.classList.contains("show") || !jVis) return;
    jTar = progreso(); jCur += reduce() ? (jTar - jCur) : (jTar - jCur) * EASE;                  // LERP del scroll
    fuente.dibuja(jx, jc.width, jc.height, jCur, reduce() ? 0 : t);
    hint.style.opacity = jCur > .04 ? 0 : 1;
    if(!reduce() || Math.abs(jTar - jCur) > 1e-3) jRaf = requestAnimationFrame(jLoop);
  }
  const jStart = () => { if(!jRaf && J.classList.contains("show") && jVis) jRaf = requestAnimationFrame(jLoop); };
  new IntersectionObserver(es => { jVis = es[0].isIntersecting; jVis ? jStart() : (cancelAnimationFrame(jRaf), jRaf = 0); }).observe(jc);
  J.addEventListener("scroll", jStart, {passive:true}); addEventListener("resize", () => { if(J.classList.contains("show")){ jMedir(); jStart(); } });
  q(".back", J).addEventListener("click", () => { location.hash = "#inicio"; });
  J.addEventListener("click", e => {
    const b = e.target.closest("[data-q]"); if(b){ const i = +b.dataset.i; jq[i] = clamp(jq[i] + +b.dataset.q, 1, 20); q("#jq" + i, J).textContent = jq[i]; return; }
    const a = e.target.closest("[data-add]"); if(a && window.Regalo){ const i = +a.dataset.add, r = RAMOS[i]; for(let k = 0; k < jq[i]; k++) Regalo.add({id:r.id, n:r.n, d:r.d, p:r.p, ico:{t:"e", v:r.e}}); }
  });
  async function jRoute(){
    const on = location.hash === "#jardin", was = J.classList.contains("show");
    if(on && !was){ J.classList.add("show"); J.setAttribute("aria-hidden", "false"); J.scrollTop = 0; jCur = jTar = 0; jMedir(); fuente = await elegirFuente(); jVis = true; jStart();
      qa("#menu a").forEach(a => a.removeAttribute("aria-current")); const l = q('#menu a[data-r="jardin"]'); if(l) l.setAttribute("aria-current", "page"); }
    else if(!on && was){ J.classList.remove("show"); J.setAttribute("aria-hidden", "true"); cancelAnimationFrame(jRaf); jRaf = 0; }
  }
  addEventListener("hashchange", jRoute); jRoute();
  document.addEventListener("keydown", e => { if(e.key === "Escape" && J.classList.contains("show") && !V.classList.contains("show")) location.hash = "#inicio"; });
})();
