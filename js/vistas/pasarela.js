/* ============================================================
   PELUCHES · PASARELA 3D (neón / holográfica) conectada a la CAJA DE REGALO
   - 22 peluches de la vitrina (lista PELUCHES del script de peluches: id, repisa, cx, cy, r, tallas…).
   - Plataforma circular luminosa, siluetas holográficas del anterior y el siguiente, partículas de pétalos y corazones.
   - Giro 360° estilo iPhone en <canvas>: LERP + arrastre + rueda + inercia + rebote elástico en los topes.
   - Simulación 3D a partir de la foto de la vitrina; si hay fotos reales (frame_001.webp …) las usa solas.
   - Tarjeta inferior derecha: "Ver detalles" / "Personalizar" (tamaño y dedicatoria) y "Agregar a la Caja de regalo".
   ============================================================ */
(function(){
  "use strict";
  const D = window.DJ_PELUCHES; if(!D) return;
  const {PELUCHES, TALLAS, talla, precio} = D, N = PELUCHES.length;
  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const cop = n => "$ " + new Intl.NumberFormat("es-CO",{maximumFractionDigits:0}).format(n || 0);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
  const mod = (i, n) => ((i % n) + n) % n;

  const REPISAS = ["Superior", "Media", "Inferior"];

  /* ---------- Estilos ---------- */
  /* Estilos: css/pasarela.css */

  document.body.insertAdjacentHTML("beforeend", `<div id="ps" role="dialog" aria-modal="true" aria-label="Pasarela 3D de peluches" aria-hidden="true">
    <div class="stage"><div class="floor"></div><canvas></canvas><div class="badge">3D · 360°</div><button class="back" type="button" data-a="back">← Volver</button><div class="rd"></div><div class="hint">Desliza o arrastra para girar</div>
      <button class="nv p" type="button" data-a="prev" aria-label="Anterior"><b>‹</b><span>Anterior</span></button><button class="nv n" type="button" data-a="next" aria-label="Siguiente"><span>Siguiente</span><b>›</b></button>
      <div class="nm"><b></b><span></span></div>
      <div class="dock"><div class="tabs"></div><div class="thumbs"></div><div class="dots"></div></div></div>
    <aside class="card"></aside></div>`);
  const P = q("#ps"), stage = q(".stage", P), cv = q("canvas", P), cx = cv.getContext("2d"), card = q(".card", P), thumbs = q(".thumbs", P), tabs = q(".tabs", P), dots = q(".dots", P), hint = q(".hint", P), rd = q(".rd", P), nmB = q(".nm b", P), nmS = q(".nm span", P);
  const lyr = document.createElement("canvas"), lx = lyr.getContext("2d");

  /* ---------- Estado ---------- */
  let cur = 0, tallaSel = null, qty = 1, modo = "det", mensaje = "", seq = null, token = 0, vis = false, raf = 0, last = 0;
  let th = 0, v = 0, raw = 0, drag = null, intro = true, pos = 0, tiempo = 0;
  const TEX = new Array(N), SEQ = {};
  const limite = () => seq ? Infinity : FISICA.limite;

  /* ---------- Texturas: recorte de cada peluche desde la foto de la vitrina ---------- */
  function recorte(i){
    if(TEX[i]) return TEX[i];
    const it = PELUCHES[i], im = q("#vimg"); if(!im) return (TEX[i] = Promise.resolve(null));
    return (TEX[i] = new Promise(res => {
      const img = new Image(); img.onload = () => {
        const k = img.naturalWidth / (parseFloat(im.getAttribute("width")) || img.naturalWidth), side = it.r * 2 * k, S = clamp(Math.round(side * dpr()), 220, 760);
        const c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
        x.drawImage(img, (it.cx - it.r) * k, (it.cy - it.r) * k, side, side, 0, 0, S, S);
        x.globalCompositeOperation = "destination-in"; const g = x.createRadialGradient(S / 2, S / 2, S * .36, S / 2, S / 2, S * .5); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, S, S);
        const tint = (col, op) => { const d = document.createElement("canvas"); d.width = d.height = S; const y = d.getContext("2d"); y.drawImage(c, 0, 0); y.globalCompositeOperation = "source-atop"; y.fillStyle = col; y.fillRect(0, 0, S, S); return d; };
        const holo = document.createElement("canvas"); holo.width = holo.height = S; const h = holo.getContext("2d");           // silueta holográfica
        h.drawImage(c, 0, 0); h.globalCompositeOperation = "source-atop"; h.fillStyle = "rgba(25,243,255,.62)"; h.fillRect(0, 0, S, S);
        h.globalCompositeOperation = "source-over"; h.globalAlpha = .55; h.drawImage(c, 0, 0);
        res({c, d:tint("rgba(20,170,255,.5)"), h:holo});
      }; img.onerror = () => res(null); img.src = im.getAttribute("href") || im.getAttribute("xlink:href");
    }));
  }
  function secuencia(id){
    if(SEQ[id]) return SEQ[id];
    return (SEQ[id] = new Promise(res => { const a = []; let ok = 0, fin = 0;
      for(let i = 0; i < FRAMES_N; i++){ const im = new Image(); im.onload = () => { ok++; if(++fin === FRAMES_N) res(ok === FRAMES_N ? a : null); }; im.onerror = () => { if(++fin === FRAMES_N) res(null); };
        im.src = FRAMES_DIR + id + "/frame_" + String(i + 1).padStart(3, "0") + "." + FRAMES_EXT; a.push(im); } }));
  }

  /* ---------- Física estilo iPhone ---------- */
  const goma = (x, L) => { const o = Math.abs(x) - L; if(o <= 0) return x; const R = FISICA.resistencia; return Math.sign(x) * (L + (1 - 1 / (o * .55 / R + 1)) * R); };
  function paso(dt){
    pos += (0 - pos) * (reduce() ? 1 : 1 - Math.pow(1 - FISICA.lerpCambio, dt * 60));                   // LERP del carrusel
    if(Math.abs(pos) < .001) pos = 0;
    if(drag) return;
    const L = limite(), K = FISICA.rigidez, C = 2 * Math.sqrt(K) * FISICA.amort;
    if(reduce()){ v = 0; if(isFinite(L)) th = clamp(th, -L, L); if(intro) th = 0; intro = false; return; }
    if(intro){ const a = -40 * th - 2 * Math.sqrt(40) * .8 * v; v += a * dt; th += v * dt; if(Math.abs(th) < .002 && Math.abs(v) < .02){ th = 0; v = 0; intro = false; } return; }
    if(isFinite(L) && Math.abs(th) > L){ const e = th - Math.sign(th) * L; v += (-K * e - C * v) * dt; th += v * dt; }   // rebote elástico
    else { th += v * dt; v *= Math.exp(-FISICA.friccion * dt); }                                                         // inercia
  }

  /* ---------- Dibujo ---------- */
  function medir(){ const r = stage.getBoundingClientRect(), d = dpr(), w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d)); if(cv.width !== w || cv.height !== h){ cv.width = lyr.width = w; cv.height = lyr.height = h; } }
  /* Proyecta una textura plana como tarjeta que gira sobre el eje vertical, con perspectiva (tiras verticales) */
  function proyecta(t, img, X, Y, s, ang, zo, f){
    const half = s / 2, cs = Math.cos(ang), sn = Math.sin(ang), n = clamp(Math.round(s / 3), 60, 200), tw = img.width, th2 = img.height;
    for(let i = 0; i < n; i++){
      const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, z0 = u0 * half * sn + zo * s * cs, z1 = u1 * half * sn + zo * s * cs, p0 = f / (f + z0), p1 = f / (f + z1);
      const x0 = X + (u0 * half * cs - zo * s * sn) * p0, x1 = X + (u1 * half * cs - zo * s * sn) * p1, hh = s * (p0 + p1) / 2;
      t.drawImage(img, i * tw / n, 0, tw / n, th2, Math.min(x0, x1), Y - hh / 2, Math.abs(x1 - x0) + .8, hh);
    }
  }
  const PART = Array.from({length:30}, (_, i) => ({x:Math.random(), y:Math.random(), s:.5 + Math.random(), p:Math.random() * 6.28, k:i % 3}));
  function particulas(W, H, dt){
    cx.save();
    PART.forEach(p => { if(!reduce()){ p.y -= dt * .025 * p.s; p.x += Math.sin(tiempo / 1800 + p.p) * dt * .01; if(p.y < -.05){ p.y = 1.05; p.x = Math.random(); } }
      const x = p.x * W, y = p.y * H, z = (7 + p.s * 9) * dpr(); cx.globalAlpha = .16 + .22 * p.s * .6; cx.translate(x, y); cx.rotate(Math.sin(tiempo / 1500 + p.p) * .8);
      if(p.k === 0){ cx.fillStyle = "#ff2bd6"; cx.beginPath(); cx.moveTo(0, z * .35); cx.bezierCurveTo(-z, -z * .3, -z * .5, -z, 0, -z * .4); cx.bezierCurveTo(z * .5, -z, z, -z * .3, 0, z * .35); cx.fill(); }          // corazón
      else { cx.fillStyle = p.k === 1 ? "#8a5cff" : "#19f3ff"; cx.beginPath(); cx.ellipse(0, 0, z * .55, z * .28, 0, 0, 7); cx.fill(); }                                                         // pétalo
      cx.setTransform(1, 0, 0, 1, 0, 0); });
    cx.restore();
  }
  /* Base CIBERPUNK: dos discos de neón con rejilla hexagonal, radar, pilares emisores, LEDs, glitch cromático y anillo de escaneo */
  let GL = 0;                                                                   // desfase del "glitch" cromático (px) — ocurre unos instantes cada pocos segundos
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  function disco(X, y, rad, h, rim, banda, cima){
    const ry = rad * .2, d = dpr();
    cx.save();                                                                  // pared lateral
    cx.beginPath(); cx.moveTo(X - rad, y); cx.lineTo(X - rad, y + h); cx.ellipse(X, y + h, rad, ry, 0, Math.PI, 0, true); cx.lineTo(X + rad, y); cx.ellipse(X, y, rad, ry, 0, 0, Math.PI, false); cx.closePath();
    const gv = cx.createLinearGradient(0, y, 0, y + h + ry); gv.addColorStop(0, "#2a1670"); gv.addColorStop(.5, "#110a35"); gv.addColorStop(1, "#05030f");
    cx.fillStyle = gv; cx.fill();
    const gh = cx.createLinearGradient(X - rad, 0, X + rad, 0); gh.addColorStop(0, "rgba(0,0,0,.6)"); gh.addColorStop(.2, "rgba(255,255,255,.14)"); gh.addColorStop(.5, "rgba(255,255,255,0)"); gh.addColorStop(.85, "rgba(0,0,0,.4)"); gh.addColorStop(1, "rgba(0,0,0,.65)");
    cx.fillStyle = gh; cx.fill();
    cx.clip();                                                                  // líneas de circuito dentro de la pared
    cx.strokeStyle = banda; cx.globalAlpha = .28; cx.lineWidth = 1 * d;
    for(let i = 1; i < 4; i++){ const yy = y + h * i / 4; cx.beginPath(); cx.ellipse(X, yy, rad * .999, ry * .999, 0, 0, Math.PI, false); cx.stroke(); }
    cx.restore();
    cx.save();                                                                  // franja de neón del canto inferior (+ doble trazo cromático en el glitch)
    cx.strokeStyle = banda; cx.lineWidth = 2.6 * d; cx.shadowColor = banda; cx.shadowBlur = 22 * d; cx.globalAlpha = .95;
    cx.beginPath(); cx.ellipse(X, y + h, rad, ry, 0, 0, Math.PI, false); cx.stroke();
    if(GL){ cx.shadowBlur = 0; cx.globalCompositeOperation = "lighter"; cx.lineWidth = 1.6 * d; cx.strokeStyle = "#19f3ff"; cx.beginPath(); cx.ellipse(X - GL, y + h, rad, ry, 0, 0, Math.PI, false); cx.stroke(); cx.strokeStyle = "#ff2bd6"; cx.beginPath(); cx.ellipse(X + GL, y + h, rad, ry, 0, 0, Math.PI, false); cx.stroke(); }
    cx.restore();
    cx.save();                                                                  // cara superior (cristal oscuro)
    const gt = cx.createRadialGradient(X, y - ry * .2, rad * .05, X, y, rad); gt.addColorStop(0, cima[0]); gt.addColorStop(.55, cima[1]); gt.addColorStop(1, cima[2]);
    cx.beginPath(); cx.ellipse(X, y, rad, ry, 0, 0, 7); cx.fillStyle = gt; cx.fill();
    cx.strokeStyle = rim; cx.lineWidth = 2.4 * d; cx.shadowColor = rim; cx.shadowBlur = 20 * d; cx.stroke();
    if(GL){ cx.shadowBlur = 0; cx.globalCompositeOperation = "lighter"; cx.lineWidth = 1.4 * d; cx.strokeStyle = "#19f3ff"; cx.beginPath(); cx.ellipse(X - GL, y, rad, ry, 0, 0, 7); cx.stroke(); cx.strokeStyle = "#ff2bd6"; cx.beginPath(); cx.ellipse(X + GL, y, rad, ry, 0, 0, 7); cx.stroke(); }
    cx.restore();
  }
  function pilar(X, y2, R2, R, ang, t, d, delante){
    const ry2 = R2 * .2, px = X + R2 * .96 * Math.cos(ang), py = y2 + ry2 * .96 * Math.sin(ang), hp = R * .42, on = reduce() ? 1 : .65 + .35 * Math.sin(t / 380 + ang * 3);
    cx.save();
    cx.globalCompositeOperation = "lighter";                                    // haz de luz del pilar
    const gb = cx.createLinearGradient(0, py - hp, 0, py); gb.addColorStop(0, "rgba(25,243,255,0)"); gb.addColorStop(1, `rgba(255,43,214,${(.5 * on).toFixed(3)})`);
    cx.fillStyle = gb; cx.fillRect(px - 3 * d, py - hp, 6 * d, hp);
    cx.fillStyle = `rgba(25,243,255,${(.1 * on).toFixed(3)})`; cx.beginPath(); cx.moveTo(px - 2 * d, py - hp); cx.lineTo(px + 2 * d, py - hp); cx.lineTo(px + 15 * d, py); cx.lineTo(px - 15 * d, py); cx.closePath(); cx.fill();
    cx.restore();
    cx.save();
    cx.fillStyle = "#0b0720"; cx.strokeStyle = "#19f3ff"; cx.lineWidth = 1.4 * d; cx.shadowColor = "#19f3ff"; cx.shadowBlur = 10 * d;       // base del pilar
    cx.beginPath(); cx.moveTo(px - 9 * d, py + 3 * d); cx.lineTo(px - 6 * d, py - 14 * d); cx.lineTo(px + 6 * d, py - 14 * d); cx.lineTo(px + 9 * d, py + 3 * d); cx.closePath(); cx.fill(); cx.stroke();
    cx.shadowColor = "#ff2bd6"; cx.shadowBlur = 16 * d; cx.fillStyle = `rgba(255,43,214,${on.toFixed(3)})`; cx.fillRect(px - 2.5 * d, py - 12 * d, 5 * d, 10 * d);   // led
    cx.fillStyle = "#fff"; cx.shadowColor = "#19f3ff"; cx.beginPath(); cx.arc(px, py - hp * .98, 2.2 * d, 0, 7); cx.fill();                              // punta
    cx.restore();
  }
  function plataforma(X, gy, R, s){
    const d = dpr(), t = tiempo, R2 = R * 1.34, h1 = R * .36, h2 = R * .12, y2 = gy + h1 * .8, ry1 = R * .2, ry2 = R2 * .2, T = Math.PI * 2;
    GL = reduce() ? 0 : ((t % 4300) < 130 ? (3 + 3 * Math.sin(t)) * d : 0);
    cx.save();
    /* resplandor sobre el piso */
    cx.save(); cx.translate(X, y2 + h2 + R2 * .06); cx.scale(1, .24);
    const gp = cx.createRadialGradient(0, 0, R2 * .2, 0, 0, R2 * 1.5); gp.addColorStop(0, "rgba(255,43,214,.5)"); gp.addColorStop(.45, "rgba(138,92,255,.25)"); gp.addColorStop(1, "rgba(25,243,255,0)");
    cx.fillStyle = gp; cx.beginPath(); cx.arc(0, 0, R2 * 1.5, 0, 7); cx.fill(); cx.restore();
    /* haz de luz que sube desde la base */
    cx.save(); cx.globalCompositeOperation = "lighter";
    const top = gy - s * 1.0, gc = cx.createLinearGradient(0, top, 0, gy); gc.addColorStop(0, "rgba(138,92,255,0)"); gc.addColorStop(.7, "rgba(138,92,255,.17)"); gc.addColorStop(1, "rgba(255,43,214,.32)");
    cx.fillStyle = gc; cx.beginPath(); cx.moveTo(X - R * .5, top); cx.lineTo(X + R * .5, top); cx.lineTo(X + R * .95, gy); cx.ellipse(X, gy, R * .95, R * .19, 0, 0, Math.PI, false); cx.lineTo(X - R * .95, gy); cx.closePath(); cx.fill(); cx.restore();
    /* pilares traseros */
    pilar(X, y2, R2, R, -2.45, t, d); pilar(X, y2, R2, R, -.7, t, d);
    /* disco inferior */
    disco(X, y2, R2, h2, "#19f3ff", "#19f3ff", ["rgba(60,40,140,.9)", "rgba(20,12,62,.95)", "rgba(6,4,22,.98)"]);
    /* anillo exterior: tics + arcos tipo "visor" giratorios */
    cx.save(); cx.shadowBlur = 12 * d;
    cx.strokeStyle = "#19f3ff"; cx.shadowColor = "#19f3ff"; cx.globalAlpha = .75; cx.lineWidth = 5 * d; cx.setLineDash([2 * d, 9 * d]); cx.lineDashOffset = reduce() ? 0 : t * .012;
    cx.beginPath(); cx.ellipse(X, y2, R2 * .9, ry2 * .9, 0, 0, 7); cx.stroke(); cx.setLineDash([]);
    cx.strokeStyle = "#ff2bd6"; cx.shadowColor = "#ff2bd6"; cx.globalAlpha = .95; cx.lineWidth = 3 * d;
    const rot = reduce() ? 0 : t * .00045;
    for(let i = 0; i < 6; i++){ const a0 = rot + i * T / 6; cx.beginPath(); cx.ellipse(X, y2, R2 * .96, ry2 * .96, 0, a0, a0 + .42); cx.stroke(); }
    cx.restore();
    /* LEDs y marcas de peligro en la pared frontal del disco inferior */
    for(let i = 0; i < 26; i++){
      const a = .18 + i * (Math.PI - .36) / 25, sn = Math.sin(a), x = X + R2 * Math.cos(a), yy = y2 + ry2 * sn + h2 * .22, w = Math.max(2 * d, R2 * .05 * Math.abs(sn)), k = rnd(i, Math.floor(reduce() ? 0 : t / 260));
      if(i % 5 === 2){ cx.fillStyle = "rgba(247,255,61,.85)"; cx.fillRect(x - w * .6, yy, w * 1.2, h2 * .5); continue; }
      cx.save(); cx.fillStyle = k > .72 ? "#ff2bd6" : k > .42 ? "#19f3ff" : "rgba(25,243,255,.18)"; cx.shadowColor = cx.fillStyle; cx.shadowBlur = k > .42 ? 8 * d : 0; cx.fillRect(x - w / 2, yy, w, h2 * .5); cx.restore();
    }
    /* disco superior */
    disco(X, gy, R, h1, "#ff2bd6", "#ff2bd6", ["rgba(255,255,255,.5)", "rgba(100,60,220,.55)", "rgba(12,7,40,.96)"]);
    /* superficie del disco superior: rejilla hexagonal con onda de pulso + radar */
    cx.save(); cx.beginPath(); cx.ellipse(X, gy, R * .985, ry1 * .985, 0, 0, 7); cx.clip();
    const a = R * .16, hh = Math.sqrt(3) * a, wave = reduce() ? .5 * R : ((t * .00045) % 1.25) * R;
    cx.lineWidth = 1.1 * d;
    for(let c = -7; c <= 7; c++){ for(let r = -7; r <= 7; r++){
      const hx = c * 1.5 * a, hy = r * hh + (c & 1 ? hh / 2 : 0), dist = Math.hypot(hx, hy); if(dist > R * 1.1) continue;
      const pulso = Math.exp(-Math.pow((dist - wave) / (R * .13), 2)), al = .16 + .7 * pulso;
      cx.strokeStyle = pulso > .35 ? `rgba(255,43,214,${al.toFixed(3)})` : `rgba(25,243,255,${al.toFixed(3)})`;
      cx.beginPath(); for(let k = 0; k < 6; k++){ const ang = k * T / 6, px = X + hx + a * .94 * Math.cos(ang), py = gy + (hy + a * .94 * Math.sin(ang)) * .2; k ? cx.lineTo(px, py) : cx.moveTo(px, py); } cx.closePath(); cx.stroke();
    } }
    if(cx.createConicGradient){                                                    // barrido de radar
      cx.save(); cx.translate(X, gy); cx.scale(1, .2); const ang = reduce() ? 0 : t * .0013, g = cx.createConicGradient(ang, 0, 0);
      g.addColorStop(0, "rgba(25,243,255,0)"); g.addColorStop(.7, "rgba(25,243,255,0)"); g.addColorStop(.99, "rgba(25,243,255,.5)"); g.addColorStop(1, "rgba(255,255,255,.7)");
      cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, R, 0, 7); cx.fill(); cx.restore();
    }
    cx.restore();
    /* anillos luminosos concéntricos */
    [[.86, "#19f3ff", 1.6, 0], [.64, "#ff2bd6", 2, 1], [.42, "#8a5cff", 1.6, 0], [.22, "#19f3ff", 1.2, 1]].forEach(([k, col, lw, dash], i) => {
      cx.strokeStyle = col; cx.lineWidth = lw * d * .75; cx.shadowColor = col; cx.shadowBlur = 14 * d * .8; cx.globalAlpha = .9;
      cx.setLineDash(dash ? [18 * d, 12 * d] : []); cx.lineDashOffset = reduce() ? 0 : -t * .02 * (i % 2 ? -1 : 1);
      cx.beginPath(); cx.ellipse(X, gy, R * k, R * k * .2, 0, 0, 7); cx.stroke(); });
    cx.setLineDash([]); cx.shadowBlur = 0; cx.globalAlpha = 1;
    /* pilares delanteros */
    pilar(X, y2, R2, R, .62, t, d); pilar(X, y2, R2, R, 2.52, t, d);
    /* anillo de escaneo que sube alrededor del peluche */
    if(!reduce()){ const u = (t % 3200) / 3200, yy = gy - u * s * .95, rr = R * (.8 + .12 * Math.sin(u * T)); cx.save(); cx.globalCompositeOperation = "lighter"; cx.globalAlpha = Math.sin(u * Math.PI) * .75;
      cx.strokeStyle = "#19f3ff"; cx.shadowColor = "#19f3ff"; cx.shadowBlur = 18 * d; cx.lineWidth = 2.2 * d; cx.beginPath(); cx.ellipse(X, yy, rr, rr * .2, 0, 0, 7); cx.stroke(); cx.restore(); }
    cx.restore();
  }
  /* En pantalla vertical el cuadro de datos va debajo de la base; en escritorio lo ubica el CSS a la izquierda */
  const BAJO_BASE = .676;                            // del centro del disco superior al borde inferior de la base, en radios: .36*.8 + .12 + 1.34*.2
  let _ub = "";
  function ubicaBase(X, gy, R){
    const d = dpr(), cw = cv.width / d, bw = Math.min(cw - 16, 340);
    const bx = X / d - bw / 2, by = (gy + R * BAJO_BASE) / d + 8, bh = clamp(cv.height / d - by - 24, 110, 190);      // 24 px: puntos de abajo
    const fs = clamp(bw / 31, 10.5, 14), k = [bx, by, bw, bh, fs].map(n => Math.round(n)).join();
    if(k === _ub) return; _ub = k;
    card.style.setProperty("--bx", bx.toFixed(1) + "px"); card.style.setProperty("--by", by.toFixed(1) + "px"); card.style.setProperty("--bw", bw.toFixed(1) + "px");
    card.style.setProperty("--bh", bh.toFixed(1) + "px"); card.style.setProperty("--fs", fs.toFixed(1) + "px"); card.classList.toggle("sm", bh < 128);
  }
  function dibuja(dt){
    const W = cv.width, H = cv.height, mob = W < H * .9, d = dpr();
    cx.clearRect(0, 0, W, H); particulas(W, H, dt);
    P.classList.toggle("movil", mob);
    const izq = mob ? 0 : (card.offsetLeft + card.offsetWidth) * d, libre = W - izq;      // ancho que ocupa el cuadro de la izquierda
    /* en vertical, si la pantalla es baja, el peluche y la base se achican para dejarle sitio al cuadro (unos 190 px) */
    const cabe = mob ? Math.max(H * .2, (H * .7 - 190 * d) / (.47 + .56 * BAJO_BASE)) : Infinity;
    const s = Math.min(libre * (mob ? .62 : .34), H * (mob ? .36 : .46), cabe), X = izq + libre / 2, Y = H * (mob ? .3 : .41), gy = Y + s * .47, R = s * (mob ? .56 : .8), f = s * 3.4, D = s * (mob ? .95 : 1.05);
    plataforma(X, gy, R, s); if(mob) ubicaBase(X, gy, R);
    /* siluetas holográficas: anterior y siguiente (y la que sale, durante la transición) */
    for(const k of [-2, -1, 1, 2]){
      const rel = k + pos, a = Math.abs(rel); if(a > 2.1) continue;
      const i = mod(cur + k, N), T = TEX[i]; if(!T) continue; TEX[i].then || 0;
      const ss = s * (.62 - .12 * (a - 1)), x = X + rel * D, y = Y + s * (.1 + .05 * a);
      cx.save(); cx.globalAlpha = clamp(.62 - .3 * (a - 1), 0, .62); const t = TEXC[i]; if(t) proyecta(cx, t.h, x, y, ss, -Math.sign(rel) * .55, 0, f); cx.restore();
    }
    /* peluche activo */
    const cs = Math.cos(th), sn = Math.sin(th), bob = reduce() ? 0 : Math.sin(tiempo / 1100) * H * .006, ex = X + pos * D, ey = Y + bob;
    if(seq){ const n = seq.length, k = ((th / (Math.PI * 2)) % 1 + 1) % 1, im = seq[Math.floor(k * n) % n], r = im.naturalWidth / im.naturalHeight, w = r >= 1 ? s : s * r, h = r >= 1 ? s / r : s; cx.drawImage(im, ex - w / 2, ey - h / 2, w, h); return; }
    const T = TEXC[cur]; if(!T) return;
    lx.clearRect(0, 0, W, H);
    [-.045, -.033, -.021, -.01, 0].forEach((zo, li) => proyecta(lx, li === 4 ? T.c : T.d, ex, ey, s, th, zo, f));
    lx.globalCompositeOperation = "source-atop";
    lx.fillStyle = `rgba(6,6,36,${(.3 * (1 - Math.abs(cs)) + (cs < 0 ? .14 : 0)).toFixed(3)})`; lx.fillRect(0, 0, W, H);
    const bx = ex + sn * s * .55, gr = lx.createRadialGradient(bx, ey - s * .15, 0, bx, ey - s * .15, s * .5); gr.addColorStop(0, `rgba(255,255,255,${(.22 * Math.abs(cs)).toFixed(3)})`); gr.addColorStop(1, "rgba(255,255,255,0)"); lx.fillStyle = gr; lx.fillRect(0, 0, W, H);
    lx.globalCompositeOperation = "source-over";
    cx.save(); cx.shadowColor = "rgba(25,243,255,.55)"; cx.shadowBlur = 26 * d * .6; cx.drawImage(lyr, 0, 0); cx.restore();                                   // brillo ambiental
    cx.save(); cx.globalAlpha = .35; cx.translate(0, 0); cx.beginPath(); cx.restore();
  }
  const TEXC = new Array(N);                                                               // texturas ya resueltas (síncronas para el dibujo)
  function carga(i){ return recorte(i).then(t => { TEXC[i] = t; despierta(); }); }
  function bucle(now){
    raf = 0; if(!P.classList.contains("show") || !vis) return;
    const dt = Math.min(.034, (now - (last || now)) / 1000 || .016); last = now; tiempo = now;
    paso(dt); dibuja(dt);
    rd.innerHTML = `ROT <i>${String(Math.round(th * 180 / Math.PI)).padStart(4, " ")}°</i><br>VEL <i>${Math.abs(v).toFixed(2)}</i> rad/s<br>MODO <i>${seq ? "FOTOS 360" : "SIM 3D"}</i>`;
    hint.style.opacity = (Math.abs(th) > .08 || drag || !intro && last > 0 && tiempo > 6000) ? 0 : 1;
    raf = requestAnimationFrame(bucle);
  }
  const despierta = () => { if(!raf && P.classList.contains("show") && vis){ last = 0; raf = requestAnimationFrame(bucle); } };

  /* ---------- Entradas ---------- */
  stage.addEventListener("pointerdown", e => { if(e.target.closest("button,.dock")) return;
    intro = false; drag = {x:e.clientX, y:e.clientY, raw:th, pt:performance.now()}; raw = th; v = 0; stage.classList.add("g"); try { stage.setPointerCapture(e.pointerId); } catch(_){} despierta(); });
  stage.addEventListener("pointermove", e => { if(!drag) return; const now = performance.now(), dx = (e.clientX - drag.x) + (e.clientY - drag.y) * .6, prev = th;
    raw = drag.raw + dx * FISICA.arrastre; const L = limite(); th = isFinite(L) ? goma(raw, L) : raw; const dt = Math.max(.001, (now - drag.pt) / 1000); v = .6 * v + .4 * ((th - prev) / dt); drag.pt = now; });
  const suelta = () => { if(!drag) return; drag = null; stage.classList.remove("g"); if(reduce()) v = 0; };
  stage.addEventListener("pointerup", suelta); stage.addEventListener("pointercancel", suelta);
  stage.addEventListener("wheel", e => { if(e.target.closest(".dock")) return; e.preventDefault(); intro = false; const d = e.deltaY + e.deltaX * 1.2;
    if(reduce()) th = clamp(th - d * FISICA.rueda, -limite(), limite()); else { th -= d * FISICA.rueda * (Math.abs(th) > limite() ? .3 : 1); v -= d * FISICA.impulso; } }, {passive:false});
  addEventListener("keydown", e => { if(!P.classList.contains("show") || e.target.closest("textarea")) return;
    if(e.key === "Escape"){ e.stopImmediatePropagation(); cerrar(); }
    else if(e.key === "ArrowLeft"){ e.preventDefault(); ir(mod(cur - 1, N), -1); } else if(e.key === "ArrowRight"){ e.preventDefault(); ir(mod(cur + 1, N), 1); }
    else if(e.key === "ArrowUp"){ v += 2.2; } else if(e.key === "ArrowDown"){ v -= 2.2; } }, true);

  /* ---------- Tarjeta flotante + conexión con la CAJA DE REGALO ---------- */
  const art = it => `<svg viewBox="${it.cx - it.r} ${it.cy - it.r} ${it.r * 2} ${it.r * 2}" aria-hidden="true"><use href="#vimg"/></svg>`;
  function pinta(){
    const it = PELUCHES[cur]; if(!it.tallas.includes(tallaSel)) tallaSel = it.tallas[0]; const t = talla(tallaSel), pr = precio(it, tallaSel);
    card.innerHTML = `<div class="bm"><div class="bl"><h3>${esc(it.n)}</h3>
        <div class="tags"><span>${esc(it.material)}</span><span>${esc(it.colores)}</span><span>${esc(it.edad)}</span><span>${esc(it.detalle)}</span></div>
        <div class="chips">${it.tallas.map(k => `<button type="button" data-t="${esc(k)}" aria-pressed="${k === tallaSel}">${esc(k)}<small>${esc(talla(k).cm)}</small></button>`).join("")}</div>
        <textarea rows="1" maxlength="80" placeholder="Dedicatoria (opcional)" data-m>${esc(mensaje)}</textarea></div>
      <div class="br"><div class="pr">${cop(pr)}<small>COP · ${esc(t.k)} ${esc(t.cm)}</small></div>
        <div class="buy"><span class="qty"><button type="button" data-q="-1" aria-label="Menos">−</button><b>${qty}</b><button type="button" data-q="1" aria-label="Más">+</button></span><button class="go" type="button" data-a="add">Agregar a la caja de regalo</button></div></div></div>`;
    P.style.setProperty("--cardh", card.offsetHeight + "px");
    nmB.textContent = it.n; nmS.textContent = `REPISA ${it.repisa.toUpperCase()} · ${String(cur + 1).padStart(2, "0")}/${N}`;
    qa("button", thumbs).forEach((b, i) => b.setAttribute("aria-pressed", i === cur)); qa("i", dots).forEach((d, i) => d.classList.toggle("on", i === cur));
    qa("button[data-r]", tabs).forEach(b => b.setAttribute("aria-pressed", b.dataset.r === it.repisa));
    const a = q('.thumbs button[aria-pressed="true"]', P); if(a) thumbs.scrollTo({left:a.offsetLeft - thumbs.clientWidth / 2 + a.offsetWidth / 2, behavior:reduce() ? "auto" : "smooth"});
  }
  card.addEventListener("click", e => {
    const b = e.target.closest("button"); if(!b) return;
    if(b.dataset.m) { modo = b.dataset.m; pinta(); }
    else if(b.dataset.t){ tallaSel = b.dataset.t; pinta(); }
    else if(b.dataset.q){ qty = clamp(qty + +b.dataset.q, 1, 20); q(".qty b", card).textContent = qty; }
    else if(b.dataset.a === "add" && window.Regalo){
      /* ====== CONEXIÓN CON LA CAJA DE REGALO (mismo formato que usa Regalo.add en tu index.html) ====== */
      const it = PELUCHES[cur], t = talla(tallaSel), msg = mensaje.trim(), clave = msg ? "-" + [...msg].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7).toString(36) : "";
      for(let i = 0; i < qty; i++) Regalo.add({id:"p-" + it.id + "-" + tallaSel + clave, n:it.n, d:`${t.k} · ${t.cm}${msg ? ` · Dedicatoria: “${msg}”` : ""}`, p:precio(it, tallaSel), ico:{t:"v", cx:it.cx, cy:it.cy, r:it.r}});
      b.textContent = "✓ Agregado a la caja"; setTimeout(() => { if(b.isConnected) b.textContent = "Agregar a la Caja de regalo"; }, 1600);
    }
  });
  card.addEventListener("input", e => { if(e.target.matches("textarea")) mensaje = e.target.value; });

  /* ---------- Tarjeta oculta: aparece con el cursor sobre el oso; se mantiene mientras el cursor esté sobre la tarjeta ---------- */
  const conMouse = matchMedia("(hover:hover) and (pointer:fine)");
  let tOculta = 0;
  const muestraTarjeta = on => { clearTimeout(tOculta); if(on) P.classList.add("hv"); else tOculta = setTimeout(() => P.classList.remove("hv"), 450); };
  P.addEventListener("pointermove", e => {
    if(!conMouse.matches) return;
    const r = P.getBoundingClientRect(), c = card.getBoundingClientRect();
    /* el oso: círculo centrado (la plataforma queda debajo); radio proporcional a la pantalla */
    const mob = r.width < r.height * .9, rad = Math.min(r.width * (mob ? .62 : .27), r.height * (mob ? .36 : .46)) / 2 * 1.08, dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * (mob ? .3 : .35));
    const sobrePeluche = dx * dx + dy * dy <= rad * rad;
    /* la tarjeta solo se mantiene si ya estaba visible (para poder llegar a sus botones); no la abre por sí sola */
    const sobreTarjeta = P.classList.contains("hv") && e.clientX >= c.left - 14 && e.clientX <= c.right + 14 && e.clientY >= c.top - 14 && e.clientY <= c.bottom + 14;
    muestraTarjeta(sobrePeluche || sobreTarjeta);
  });
  P.addEventListener("pointerleave", () => muestraTarjeta(false));

  /* ---------- Navegación entre peluches ---------- */
  tabs.innerHTML = REPISAS.map(r => `<button type="button" data-r="${r}" aria-pressed="false">${r}</button>`).join("") + `<span class="ct">${N} peluches</span>`;
  thumbs.innerHTML = PELUCHES.map((it, i) => `<button type="button" data-i="${i}" aria-label="${esc(it.n)}" title="${esc(it.n)}" aria-pressed="false">${art(it)}</button>`).join("");
  dots.innerHTML = PELUCHES.map(() => "<i></i>").join("");
  function ir(i, dir){
    if(i === cur) return; const prev = cur; cur = i; pos = (dir || (i > prev ? 1 : -1)) * Math.min(Math.abs(i - prev), 1) ; if(Math.abs(i - prev) > 1) pos = dir || (i > prev ? 1 : -1);
    qty = 1; tallaSel = null; mensaje = ""; th = reduce() ? 0 : -.7; v = 0; intro = true; seq = null; const my = ++token;
    pinta(); [cur - 1, cur, cur + 1].forEach(k => carga(mod(k, N))); despierta();
    if(CON_FRAMES.includes(PELUCHES[cur].id)) secuencia(PELUCHES[cur].id).then(s => { if(my === token && s) seq = s; });
  }
  P.addEventListener("click", e => {
    const n = e.target.closest(".nv"), t = e.target.closest(".thumbs button"), r = e.target.closest(".tabs button[data-r]");
    if(e.target.closest(".back")) cerrar();
    else if(n) ir(mod(cur + (n.dataset.a === "next" ? 1 : -1), N), n.dataset.a === "next" ? 1 : -1);
    else if(t) ir(+t.dataset.i);
    else if(r) ir(PELUCHES.findIndex(p => p.repisa === r.dataset.r));
  });

  /* ---------- Abrir / cerrar ---------- */
  async function abrir(i){
    const my = ++token; cur = i; qty = 1; tallaSel = null; mensaje = ""; modo = "det"; th = reduce() ? 0 : -.9; v = 0; intro = true; pos = 0; seq = null;
    P.classList.add("show"); P.setAttribute("aria-hidden", "false"); medir(); vis = true; pinta(); despierta();
    await Promise.all([cur, cur - 1, cur + 1].map(k => carga(mod(k, N)))); pinta();
    if(CON_FRAMES.includes(PELUCHES[cur].id)){ const s = await secuencia(PELUCHES[cur].id); if(my === token && s) seq = s; }
    PELUCHES.forEach((_, k) => setTimeout(() => carga(k), 250 + k * 40));                    // el resto se prepara en segundo plano
  }
  function cerrar(){ P.classList.remove("show"); P.setAttribute("aria-hidden", "true"); cancelAnimationFrame(raf); raf = 0; vis = false; token++; drag = null; stage.classList.remove("g"); }
  new IntersectionObserver(es => { vis = es[0].isIntersecting && P.classList.contains("show"); vis ? despierta() : (cancelAnimationFrame(raf), raf = 0); }).observe(cv);
  addEventListener("resize", () => { if(P.classList.contains("show")){ medir(); pinta(); despierta(); } });

  /* ---------- Conexión con la vitrina: cada hotspot / tarjeta abre la pasarela en SU peluche ---------- */
  const vit = q("#vit"), pp = q("#pp");
  if(vit) vit.addEventListener("click", e => { const h = e.target.closest(".vh"); if(!h) return; e.stopPropagation(); e.preventDefault(); abrir(+h.dataset.i); }, true);
  if(pp) pp.addEventListener("click", e => { const c = e.target.closest(".pcard"); if(!c) return; e.stopPropagation(); e.preventDefault(); abrir(+c.dataset.i); }, true);
  /* El encabezado ORIGINAL de la página sigue visible: al usarlo se cierra la pasarela */
  addEventListener("hashchange", () => { if(P.classList.contains("show")) cerrar(); });
  document.addEventListener("click", e => { if(P.classList.contains("show") && e.target.closest("#nav a")) cerrar(); }, true);
  window.PelucheSolo = {abrir, cerrar};
})();
