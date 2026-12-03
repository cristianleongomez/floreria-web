/* ============================================================
   PASILLO 3D · interior de la tienda (Three.js r149, vendor/three.min.js)
   Se muestra dentro de #shop. El catálogo en lista sigue debajo: es el respaldo
   sin WebGL y de él salen las fichas (el clic en 3D pulsa su botón .item / .eitem).
   Las texturas se dibujan en canvas: con doble clic (file://) WebGL no puede
   cargar imágenes locales.
   El pasillo es un tramo de LARGO metros repetido; la cámara vuelve atrás un tramo
   exacto, así que el recorrido no tiene fin.
   ============================================================ */
(function(){
  "use strict";
  const shop = document.querySelector("#shop");
  if(!shop || !window.THREE) return;                       // sin Three.js queda la lista
  const T = window.THREE;
  const q = (s, r) => (r || document).querySelector(s);
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LARGO = 24, MURO = 2.75, TECHO = 4.15, TROZO = 6, NIEBLA = 0xe6c6a4;

  shop.insertAdjacentHTML("afterbegin", `
    <div id="pasillo" aria-label="Pasillo de la floristería en 3D">
      <div class="p3-vista" tabindex="0" role="application" aria-label="Pasillo 3D. Flechas arriba y abajo para recorrerlo. Para elegir productos con el teclado usa Ver en lista."></div>
      <div class="p3-tag" aria-hidden="true" hidden><b></b><span></span></div>
      <div class="p3-ayuda">Desliza o usa la rueda para recorrer el pasillo · toca un arreglo para verlo</div>
      <button type="button" class="p3-modo" data-p3="lista">☰ Ver en lista</button>
      <div class="p3-carga" role="status">Abriendo la tienda…</div>
    </div>
    <button type="button" class="p3-volver" data-p3="pasillo">✿ Volver al pasillo 3D</button>`);
  const raiz = q("#pasillo"), vista = q(".p3-vista", raiz), tag = q(".p3-tag", raiz),
        ayuda = q(".p3-ayuda", raiz), carga = q(".p3-carga", raiz), volver = q(".p3-volver", shop);

  /* ---------- Azar con semilla: el pasillo sale igual en cada visita ---------- */
  let semilla = 20261130;
  const azar = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; };
  const entre = (a, b) => a + (b - a) * azar();
  const uno = l => l[Math.floor(azar() * l.length)];

  /* ---------- Texturas dibujadas ---------- */
  function lienzo(w, h, pintar, repetir){
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    pintar(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    if(repetir){ t.wrapS = t.wrapT = T.RepeatWrapping; }
    t.anisotropy = 4;
    return t;
  }
  function grano(x, w, h, n, tonos, r1, r2){
    for(let i = 0; i < n; i++){
      x.fillStyle = uno(tonos); x.beginPath();
      x.arc(azar() * w, azar() * h, entre(r1, r2), 0, 7); x.fill();
    }
  }
  const texturas = () => ({
    ladrillo:lienzo(512, 512, (x, w, h) => {
      x.fillStyle = "#bfae9b"; x.fillRect(0, 0, w, h);
      const alto = h / 16, ancho = w / 6;
      for(let f = 0; f < 16; f++) for(let c = -1; c < 7; c++){
        x.fillStyle = uno(["#a5603f","#93503a","#b57252","#84493a","#ab6a4c","#9c7060","#bd8a68"]);
        x.fillRect(c * ancho + (f % 2) * ancho / 2 + 2, f * alto + 2, ancho - 4, alto - 4);
      }
      grano(x, w, h, 2600, ["rgba(255,235,215,.14)","rgba(50,20,10,.15)"], .6, 2.6);
    }, true),
    yeso:lienzo(256, 256, (x, w, h) => {
      x.fillStyle = "#ece4d7"; x.fillRect(0, 0, w, h);
      grano(x, w, h, 900, ["rgba(255,255,255,.25)","rgba(150,130,105,.08)"], .8, 5);
    }, true),
    concreto:lienzo(512, 512, (x, w, h) => {
      x.fillStyle = "#aaa297"; x.fillRect(0, 0, w, h);
      for(let i = 0; i < 110; i++){
        const cx = azar() * w, cy = azar() * h, r = entre(18, 95), tono = azar() < .5 ? "255,248,236" : "72,64,54";
        /* se repite en los bordes para que la textura no muestre costuras */
        for(let a = -w; a <= w; a += w) for(let b = -h; b <= h; b += h){
          const g = x.createRadialGradient(cx + a, cy + b, 0, cx + a, cy + b, r);
          g.addColorStop(0, `rgba(${tono},.17)`); g.addColorStop(1, `rgba(${tono},0)`);
          x.fillStyle = g; x.fillRect(cx + a - r, cy + b - r, r * 2, r * 2);
        }
      }
      grano(x, w, h, 3600, ["rgba(255,255,255,.13)","rgba(40,32,24,.16)"], .4, 1.5);
    }, true),
    madera:lienzo(512, 512, (x, w, h) => {
      for(let f = 0; f < 6; f++){
        const y = f * h / 6;
        x.fillStyle = uno(["#9a6a41","#8a5c37","#a8774b","#7f5433"]); x.fillRect(0, y, w, h / 6);
        for(let i = 0; i < 26; i++){
          x.strokeStyle = azar() < .5 ? "rgba(55,30,12,.28)" : "rgba(255,220,170,.14)";
          x.lineWidth = entre(.6, 2.2); const yy = y + azar() * h / 6;
          x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(w * .3, yy + entre(-6, 6), w * .7, yy + entre(-6, 6), w, yy); x.stroke();
        }
        x.fillStyle = "rgba(35,18,6,.55)"; x.fillRect(0, y, w, 3);
      }
    }, true),
    mimbre:lienzo(256, 256, (x, w, h) => {
      x.fillStyle = "#6e4a25"; x.fillRect(0, 0, w, h);
      const p = 16;
      for(let f = 0; f < 16; f++) for(let c = 0; c < 16; c++){
        x.fillStyle = (f + c) % 2 ? uno(["#c79455","#b8864a","#d5a666"]) : uno(["#8f6334","#9c6f3d"]);
        if((f + c) % 2) x.fillRect(c * p, f * p + 3, p, p - 6); else x.fillRect(c * p + 3, f * p, p - 6, p);
      }
    }, true),
    kraft:lienzo(256, 256, (x, w, h) => {
      x.fillStyle = "#c19a6b"; x.fillRect(0, 0, w, h);
      grano(x, w, h, 2200, ["rgba(255,240,215,.2)","rgba(90,60,30,.16)"], .5, 1.6);
      x.strokeStyle = "rgba(110,75,40,.22)"; x.lineWidth = 2;
      for(let i = 0; i < 9; i++){ x.beginPath(); x.moveTo(azar() * w, 0); x.lineTo(azar() * w, h); x.stroke(); }
    }, true),
    cortina:lienzo(256, 64, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, 0);
      for(let i = 0; i <= 16; i++) g.addColorStop(i / 16, i % 2 ? "#fffaf0" : "#e7dccb");
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, true),
    sombra:lienzo(128, 128, (x, w) => {
      const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, "rgba(35,22,12,.55)"); g.addColorStop(.55, "rgba(35,22,12,.28)"); g.addColorStop(1, "rgba(35,22,12,0)");
      x.fillStyle = g; x.fillRect(0, 0, w, w);
    }),
    brillo:lienzo(128, 128, (x, w) => {
      const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, "rgba(255,250,232,1)"); g.addColorStop(.22, "rgba(255,213,138,.62)"); g.addColorStop(1, "rgba(255,178,84,0)");
      x.fillStyle = g; x.fillRect(0, 0, w, w);
    })
  });

  /* ---------- Materiales ---------- */
  let TX = null, MAT = null;
  function materiales(){
    TX = texturas();
    const D = T.DoubleSide;
    const lamb = o => new T.MeshLambertMaterial(Object.assign({vertexColors:true, side:D}, o));
    MAT = {
      mate:lamb({emissive:0x16100c}),
      metal:new T.MeshPhongMaterial({vertexColors:true, side:D, shininess:55, specular:0x9a9a9a}),
      ladrillo:lamb({map:TX.ladrillo}),
      yeso:lamb({map:TX.yeso, emissive:0x1c1812}),
      concreto:new T.MeshPhongMaterial({vertexColors:true, map:TX.concreto, shininess:48, specular:0x3a332a}),
      madera:lamb({map:TX.madera}),
      mimbre:lamb({map:TX.mimbre, emissive:0x3a2208}),
      kraft:lamb({map:TX.kraft, emissive:0x140d06}),
      cortina:new T.MeshBasicMaterial({vertexColors:true, map:TX.cortina, side:D}),
      luz:new T.MeshBasicMaterial({vertexColors:true, side:D}),
      sombra:new T.MeshBasicMaterial({map:TX.sombra, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2}),
      vidrio:new T.MeshPhongMaterial({color:0xdfeee9, transparent:true, opacity:.24, shininess:140, specular:0xffffff, depthWrite:false})
    };
  }
  /* Metros que cubre cada textura cuando se proyecta según la posición (el tramo es múltiplo) */
  const ESCALA = {ladrillo:2, yeso:3, concreto:3, madera:1.5, cortina:1};
  const CON_UV = {ladrillo:1, yeso:1, concreto:1, madera:1, cortina:1, mimbre:1, kraft:1, sombra:1};

  /* ---------- Lote: junta muchas piezas en una sola malla por material ---------- */
  const planas = new Map();
  function plana(g){
    let r = planas.get(g);
    if(!r){ r = g.index ? g.toNonIndexed() : g; planas.set(g, r); }
    return r;
  }
  const colores = new Map();
  const color = c => { let r = colores.get(c); if(!r){ r = new T.Color(c); colores.set(c, r); } return r; };
  const _v = new T.Vector3(), _n = new T.Vector3(), _nm = new T.Matrix3();
  class Lote {
    constructor(){ this.partes = {}; }
    add(mat, geo, m, c, tono){ (this.partes[mat] || (this.partes[mat] = [])).push({g:plana(geo), m:m.clone(), c:color(c || "#ffffff"), k:tono || 1}); }
    malla(){
      const grupo = new T.Group();
      Object.keys(this.partes).forEach(mat => {
        const l = this.partes[mat];
        let n = 0; l.forEach(p => n += p.g.attributes.position.count);
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
        const uv = CON_UV[mat] ? new Float32Array(n * 2) : null, esc = ESCALA[mat];
        let i = 0;
        l.forEach(p => {
          const P = p.g.attributes.position, N = p.g.attributes.normal, U = p.g.attributes.uv;
          _nm.getNormalMatrix(p.m);
          for(let k = 0; k < P.count; k++, i++){
            _v.fromBufferAttribute(P, k).applyMatrix4(p.m);
            _n.fromBufferAttribute(N, k).applyMatrix3(_nm).normalize();
            _v.toArray(pos, i * 3); _n.toArray(nor, i * 3);
            col[i * 3] = p.c.r * p.k; col[i * 3 + 1] = p.c.g * p.k; col[i * 3 + 2] = p.c.b * p.k;
            if(!uv) continue;
            if(esc){
              const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
              if(ay >= ax && ay >= az){ uv[i * 2] = _v.z / esc; uv[i * 2 + 1] = _v.x / esc; }
              else if(ax >= az){ uv[i * 2] = _v.z / esc; uv[i * 2 + 1] = _v.y / esc; }
              else { uv[i * 2] = _v.x / esc; uv[i * 2 + 1] = _v.y / esc; }
            } else if(U){ uv[i * 2] = U.getX(k); uv[i * 2 + 1] = U.getY(k); }
          }
        });
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.BufferAttribute(pos, 3));
        g.setAttribute("normal", new T.BufferAttribute(nor, 3));
        g.setAttribute("color", new T.BufferAttribute(col, 3));
        if(uv) g.setAttribute("uv", new T.BufferAttribute(uv, 2));
        g.computeBoundingSphere();
        const mesh = new T.Mesh(g, MAT[mat]);
        if(mat === "sombra") mesh.renderOrder = 1;
        if(mat === "vidrio") mesh.renderOrder = 3;
        grupo.add(mesh);
      });
      return grupo;
    }
  }

  /* ---------- Colocación ---------- */
  const _e = new T.Euler(), _qq = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), ARRIBA = new T.Vector3(0, 1, 0);
  function M(x, y, z, rx, ry, rz, sx, sy, sz){
    _e.set(rx || 0, ry || 0, rz || 0, "YXZ"); _qq.setFromEuler(_e);
    const a = sx === undefined ? 1 : sx;
    return new T.Matrix4().compose(_p.set(x, y, z), _qq, _s.set(a, sy === undefined ? a : sy, sz === undefined ? a : sz));
  }
  const hijo = (padre, m) => new T.Matrix4().multiplyMatrices(padre, m);
  /* Cilindro que une dos puntos: tallos, cuerdas, patas */
  function vara(l, mat, a, b, r, c){
    const d = new T.Vector3().subVectors(b, a), largo = d.length(); if(largo < .001) return;
    const m = new T.Matrix4().compose(new T.Vector3().addVectors(a, b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(ARRIBA, d.normalize()), new T.Vector3(r, largo, r));
    l.add(mat, G.palo, m, c);
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);

  /* ---------- Geometrías base ---------- */
  let G = null;
  /* Pétalo u hoja: sale desde el origen hacia +X (largo 1) y se curva hacia +Y */
  function petalo(ancho, curva, punta){
    const F = 4, pos = [], idx = [];
    for(let f = 0; f <= F; f++){
      const u = f / F, w = ancho * Math.max(.04, Math.sin(Math.PI * Math.min(1, u * (punta ? .96 : .82) + .06)));
      const y = curva * u * u;
      pos.push(u, y, -w / 2,  u, y - ancho * .12, 0,  u, y, w / 2);
    }
    for(let f = 0; f < F; f++) for(let c = 0; c < 2; c++){
      const a = f * 3 + c, b = a + 3;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function geometrias(){
    G = {
      caja:new T.BoxGeometry(1, 1, 1),
      palo:new T.CylinderGeometry(1, 1, 1, 5, 1, true),
      cil:new T.CylinderGeometry(1, 1, 1, 18),
      bola:new T.IcosahedronGeometry(1, 1),
      bolita:new T.IcosahedronGeometry(1, 0),
      copa:new T.SphereGeometry(1, 10, 5, 0, Math.PI * 2, Math.PI * .45, Math.PI * .55),
      domo:new T.SphereGeometry(1, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2),
      tubo:new T.CylinderGeometry(1, 1, 1, 22, 1, true),
      balde:new T.CylinderGeometry(1, .76, 1, 18, 1, true),
      cono:new T.CylinderGeometry(1, .16, 1, 14, 1, true),
      pantalla:new T.LatheGeometry([[.06,.3],[.2,.28],[.31,.14],[.34,-.04],[.27,-.2],[.2,-.24]].map(p => new T.Vector2(p[0], p[1])), 22),
      aro:new T.TorusGeometry(1, .06, 6, 24),
      asa:new T.TorusGeometry(1, .05, 5, 18, Math.PI),
      plano:new T.PlaneGeometry(1, 1),
      capsula:new T.CapsuleGeometry(1, 2.4, 4, 10),
      pAncho:petalo(.72, .24, false),
      pCopa:petalo(.85, .55, false),
      pFino:petalo(.3, .12, true),
      pLirio:petalo(.42, .3, true),
      hoja:petalo(.46, -.18, true)
    };
  }

  /* ---------- Flores (centradas en el origen, mirando hacia +Y; r = radio) ---------- */
  function corona(l, base, g, n, r, alzado, c, giro, y, tono){
    for(let i = 0; i < n; i++){
      const m = hijo(base, M(0, y || 0, 0, 0, giro + i * Math.PI * 2 / n, 0));
      m.multiply(M(0, 0, 0, 0, 0, alzado, r));
      l.add("mate", g, m, c, tono);
    }
  }
  const FLORES = {
    rosa(l, m, r, c){
      l.add("mate", G.bolita, hijo(m, M(0, r * .34, 0, 0, 0, 0, r * .34, r * .42, r * .34)), c, .72);
      corona(l, m, G.pCopa, 3, r * .62, 1.0, c, .2, r * .08, .86);
      corona(l, m, G.pCopa, 4, r * .82, .66, c, 1.1, r * .02, 1);
      corona(l, m, G.pCopa, 5, r, .22, c, .5, -r * .06, 1.1);
    },
    tulipan(l, m, r, c){
      l.add("mate", G.copa, hijo(m, M(0, r * .55, 0, 0, 0, 0, r * .56, r * .72, r * .56)), c, .9);
      corona(l, m, G.pCopa, 3, r * 1.05, .9, c, 0, 0, 1);
      corona(l, m, G.pCopa, 3, r * .95, 1.05, c, 1.05, 0, 1.1);
    },
    girasol(l, m, r, c){
      corona(l, m, G.pFino, 15, r, .14, c, 0, 0, 1);
      corona(l, m, G.pFino, 13, r * .84, .34, c, .22, r * .03, .9);
      l.add("mate", G.bola, hijo(m, M(0, r * .06, 0, 0, 0, 0, r * .4, r * .17, r * .4)), "#5a3410");
      l.add("mate", G.bolita, hijo(m, M(0, r * .17, 0, 0, 0, 0, r * .24, r * .1, r * .24)), "#2f1c08");
    },
    margarita(l, m, r, c){
      corona(l, m, G.pFino, 14, r, .14, c, 0, 0, 1);
      l.add("mate", G.bola, hijo(m, M(0, r * .1, 0, 0, 0, 0, r * .28, r * .18, r * .28)), "#f2b10c");
    },
    lirio(l, m, r, c){
      corona(l, m, G.pLirio, 3, r * 1.1, .42, c, 0, 0, 1);
      corona(l, m, G.pLirio, 3, r, .56, c, 1.05, r * .03, 1.08);
      for(let i = 0; i < 4; i++){
        const a = i * 1.57 + .4, b = V(Math.cos(a) * r * .3, r * .7, Math.sin(a) * r * .3).applyMatrix4(m);
        vara(l, "mate", V(0, 0, 0).applyMatrix4(m), b, r * .018, "#a8b45a");
        l.add("mate", G.bolita, M(b.x, b.y, b.z, 0, 0, 0, r * .065), "#c4641c");
      }
    },
    hortensia(l, m, r, c){
      l.add("mate", G.bola, hijo(m, M(0, 0, 0, 0, 0, 0, r * .72, r * .58, r * .72)), c, .7);
      for(let i = 0; i < 30; i++){
        const y = 1 - (i / 30) * 1.25, a = i * 2.4, k = Math.sqrt(Math.max(0, 1 - y * y));
        const n = V(Math.cos(a) * k, y, Math.sin(a) * k);
        const f = new T.Matrix4().compose(V(n.x * r * .8, n.y * r * .66, n.z * r * .8), new T.Quaternion().setFromUnitVectors(ARRIBA, n), V(1, 1, 1));
        corona(l, hijo(m, f), G.pAncho, 4, r * .27, .18, c, azar() * 3, 0, entre(.9, 1.18));
      }
    }
  };
  const VERDES = ["#3f6b34","#4d7d3c","#35592f","#5c8a45","#6f8f6a","#2f5130"];
  const TIPOS = ["rosa","tulipan","girasol","margarita","hortensia","lirio"];
  function hoja(l, x, y, z, largo, giro, alzado, c){
    l.add("mate", G.hoja, M(x, y, z, 0, giro, alzado, largo), c || uno(VERDES));
  }
  /* Ramillete: flores en cúpula con tallos y hojas. (x,y,z) = boca del recipiente */
  function ramillete(l, x, y, z, o){
    const tipo = o.flor || "rosa", n = o.n || 10, R = o.radio || .2, alto = o.alto || .2, r = o.r || .075, base = V(x, y - .1, z);
    for(let i = 0; i < n; i++){
      const a = i * 2.4 + entre(-.2, .2), k = Math.sqrt((i + .5) / n);
      const px = x + Math.cos(a) * R * k, pz = z + Math.sin(a) * R * k, py = y + alto * (1 - k * k * .55) + entre(-.03, .03);
      const t = tipo === "mixta" ? uno(["rosa","rosa","margarita","lirio","hortensia"]) : tipo;
      const rr = r * (t === "hortensia" ? 1.45 : t === "girasol" ? 1.2 : 1) * entre(.85, 1.15);
      /* la flor se inclina hacia afuera y un poco hacia el pasillo */
      const ix = (pz - z) / R * .5 + entre(-.2, .2), iz = -(px - x) / R * .5 - (o.mira || 0) + entre(-.2, .2);
      FLORES[t](l, M(px, py, pz, ix, azar() * 6, iz), rr, uno(o.cols));
      vara(l, "mate", base, V(px, py, pz), .006, "#41672f");
    }
    for(let i = 0; i < (o.hojas === undefined ? 9 : o.hojas); i++){
      const a = azar() * 6.28;
      hoja(l, x + Math.cos(a) * R * .55, y + entre(-.02, alto * .5), z + Math.sin(a) * R * .55, entre(R * .6, R * 1.15), -a, entre(.15, .9));
    }
  }
  function follaje(l, x, y, z, R, n, tam, c){
    for(let i = 0; i < n; i++){
      const a = azar() * 6.28, k = Math.sqrt(azar()) * R;
      hoja(l, x + Math.cos(a) * k, y + entre(-R * .35, R * .8), z + Math.sin(a) * k, entre(tam * .6, tam * 1.3), -a + entre(-.6, .6), entre(-.35, 1.1), c ? uno(c) : null);
    }
  }
  const sombra = (l, x, y, z, rx, rz) => l.add("sombra", G.plano, M(x, y + .006, z, -Math.PI / 2, 0, 0, rx * 2, (rz || rx) * 2, 1));
  function baldeMetal(l, x, y, z, r, h, c){
    l.add("metal", G.balde, M(x, y + h / 2, z, 0, 0, 0, r, h, r), c || "#a9b0b2");
    l.add("metal", G.aro, M(x, y + h, z, Math.PI / 2, 0, 0, r), "#cdd3d4");
    l.add("metal", G.aro, M(x, y + h * .62, z, Math.PI / 2, 0, 0, r * .91, r * .91, r * .35), "#8c9395");
    l.add("mate", G.cil, M(x, y + h * .86, z, 0, 0, 0, r * .9, .02, r * .9), "#3a4a26");
    sombra(l, x, y, z, r * 1.7);
  }
  function maceta(l, x, y, z, r, h, c){
    l.add("mate", G.balde, M(x, y + h / 2, z, 0, 0, 0, r, h, r), c || "#b5673f");
    l.add("mate", G.aro, M(x, y + h, z, Math.PI / 2, 0, 0, r), c || "#b5673f", 1.12);
    l.add("mate", G.cil, M(x, y + h * .9, z, 0, 0, 0, r * .92, .015, r * .92), "#3b2a1a");
    sombra(l, x, y, z, r * 1.6);
  }
  function canasto(l, x, y, z, r, h){
    l.add("mimbre", G.balde, M(x, y + h / 2, z, 0, 0, 0, r, h, r));
    l.add("mimbre", G.aro, M(x, y + h, z, Math.PI / 2, 0, 0, r, r, r * 1.6));
    sombra(l, x, y, z, r * 1.7);
  }
  function pizarra(l, x, y, z, ry){
    l.add("mate", G.caja, M(x, y + .07, z, -.18, ry, 0, .17, .11, .012), "#22251f");
    l.add("mate", G.caja, M(x, y + .082, z, -.18, ry, 0, .12, .008, .016), "#e9e4d6");
    l.add("mate", G.caja, M(x, y + .058, z, -.18, ry, 0, .08, .008, .016), "#e9e4d6");
  }
  /* Cúpula de cristal con rosas eternas */
  function cupula(l, x, y, z, r, h, cols){
    sombra(l, x, y, z, r * 1.9);
    l.add("madera", G.cil, M(x, y + .035, z, 0, 0, 0, r * 1.14, .07, r * 1.14), "#8a6040");
    const rojo = "#c2102d";
    l.add("metal", G.aro, M(x, y + .075, z, Math.PI / 2, 0, 0, r * 1.06, r * 1.06, r * .9), rojo);
    [-1, 1].forEach(s => {
      l.add("metal", G.aro, M(x + s * r * .24, y + .09, z + r * 1.1, 0, 0, s * .5, r * .22, r * .11, r * .22), rojo);
      l.add("metal", G.caja, M(x + s * r * .2, y + .01, z + r * 1.14, 0, 0, s * .45, r * .13, r * .55, .008), rojo);
    });
    follaje(l, x, y + .13, z, r * .5, 14, r * .6);
    const lugares = [[0,.5,0],[.42,.34,.18],[-.4,.36,.2],[.15,.33,-.43],[-.2,.3,-.38],[.05,.28,.48]];
    lugares.forEach((p, i) => {
      const px = x + p[0] * r, py = y + p[1] * h, pz = z + p[2] * r;
      FLORES.rosa(l, M(px, py, pz, p[2] * .6, i, -p[0] * .6), r * .43, cols[i % cols.length]);
      vara(l, "mate", V(x, y + .08, z), V(px, py, pz), .007, "#41672f");
    });
    const rc = r * 1.02, cuerpo = h - rc * .7;
    l.add("vidrio", G.tubo, M(x, y + .07 + cuerpo / 2, z, 0, 0, 0, rc, cuerpo, rc));
    l.add("vidrio", G.domo, M(x, y + .07 + cuerpo, z, 0, 0, 0, rc, rc * .85, rc));
    l.add("vidrio", G.bola, M(x, y + .09 + cuerpo + rc * .85, z, 0, 0, 0, r * .12));
    l.add("luz", G.caja, M(x - rc * .62, y + .07 + cuerpo * .55, z + rc * .76, 0, -.68, 0, .006, cuerpo * .72, .002), "#fffaf0");
  }

  /* ---------- Modelos de los productos. (0,0,0) = apoyo. Devuelven {alto, radio} ---------- */
  const MODELOS = {
    kraft(l, o){
      sombra(l, 0, 0, 0, .3);
      l.add("mate", G.balde, M(0, .07, 0, 0, 0, 0, .12, .14, .12), "#e8ddca");
      l.add("kraft", G.cono, M(0, .31, 0, 0, 0, 0, .25, .44, .22));
      l.add("kraft", G.cono, M(0, .33, 0, .1, 1.1, 0, .27, .4, .2), "#f4e3c9");
      l.add("mate", G.aro, M(0, .22, 0, Math.PI / 2, 0, 0, .12, .11, .3), "#b81c3c");
      [-1, 1].forEach(s => l.add("mate", G.caja, M(s * .035, .13, .14, -.2, 0, s * .4, .028, .17, .008), "#b81c3c"));
      ramillete(l, 0, .5, 0, {flor:o.flor, cols:o.cols, n:o.flor === "hortensia" ? 7 : 13, radio:.22, alto:.17, r:.078, hojas:12});
      return {alto:.78, radio:.34};
    },
    balde(l, o){
      baldeMetal(l, 0, 0, 0, .2, .36);
      const n = o.flor === "hortensia" ? 7 : o.flor === "girasol" ? 10 : 14;
      ramillete(l, 0, .44, 0, {flor:o.flor, cols:o.cols, n, radio:.25, alto:.27, r:o.flor === "girasol" ? .082 : .08, hojas:16});
      return {alto:.84, radio:.34};
    },
    cupula(l, o){
      cupula(l, 0, 0, 0, .21, .62, o.cols);
      return {alto:.72, radio:.27};
    },
    orquidea(l, o){
      maceta(l, 0, 0, 0, .15, .22, "#eee7da");
      for(let i = 0; i < 5; i++) hoja(l, 0, .22, 0, .27, i * 1.3, entre(.1, .4), "#3d6b35");
      [-1, 1].forEach(s => {
        const curva = new T.QuadraticBezierCurve3(V(s * .02, .2, 0), V(s * .04, 1.02, 0), V(s * .32, .64, .08));
        let ant = curva.getPoint(0);
        for(let i = 1; i <= 10; i++){ const p = curva.getPoint(i / 10); vara(l, "mate", ant, p, .008, "#5d7a35"); ant = p; }
        for(let i = 0; i < 6; i++){
          const p = curva.getPoint(.48 + i * .1), f = M(p.x, p.y, p.z, 1.3, -s * .35 + entre(-.3, .3), 0);
          corona(l, f, G.pAncho, 3, .072, .1, o.cols[i % o.cols.length], 1.57, 0, 1.05);
          corona(l, f, G.pLirio, 2, .066, .16, o.cols[i % o.cols.length], 0, .004, 1);
          l.add("mate", G.bolita, hijo(f, M(0, .018, 0, 0, 0, 0, .017)), "#c4337a");
        }
      });
      return {alto:.84, radio:.36};
    },
    canasta(l, o){
      canasto(l, 0, 0, 0, .23, .2);
      l.add("mimbre", G.asa, M(0, .2, 0, 0, .25, 0, .22, .42, .35));
      ramillete(l, 0, .24, 0, {flor:o.flor, cols:o.cols, n:15, radio:.23, alto:.2, r:.072, hojas:16});
      return {alto:.66, radio:.32};
    },
    loto(l, o){
      sombra(l, 0, 0, 0, .34);
      l.add("metal", G.balde, M(0, .07, 0, 0, 0, 0, .25, .14, .25), "#2f6f6a");
      l.add("metal", G.cil, M(0, .13, 0, 0, 0, 0, .235, .012, .235), "#7fb5ac");
      [0, 1, 2].forEach(i => hoja(l, 0, .15, 0, .23, i * 2.1 + .5, .05, "#4f8a4a"));
      const f = M(0, .17, 0);
      corona(l, f, G.pAncho, 9, .22, .28, o.cols[0], 0, 0, 1);
      corona(l, f, G.pCopa, 7, .17, .62, o.cols[1], .4, .02, 1.04);
      corona(l, f, G.pCopa, 5, .13, .98, o.cols[1], .1, .03, 1.1);
      l.add("mate", G.bola, hijo(f, M(0, .08, 0, 0, 0, 0, .045, .04, .045)), "#f2c230");
      return {alto:.46, radio:.3};
    },
    suculenta(l){
      maceta(l, 0, 0, 0, .17, .17, "#c4764b");
      const f = M(0, .17, 0);
      corona(l, f, G.pLirio, 9, .2, .28, "#6f9c86", 0, 0, 1);
      corona(l, f, G.pLirio, 7, .16, .6, "#85b09a", .35, .02, 1);
      corona(l, f, G.pCopa, 5, .11, .85, "#9cc3ac", .15, .03, 1);
      return {alto:.38, radio:.25};
    },
    cactus(l){
      maceta(l, 0, 0, 0, .15, .17, "#d9c7ad");
      const verde = "#4c7a48";
      l.add("mate", G.capsula, M(0, .36, 0, 0, 0, 0, .072, .09, .072), verde);
      [-1, 1].forEach(s => {
        l.add("mate", G.capsula, M(s * .1, .31 + s * .03, 0, 0, 0, Math.PI / 2, .034, .028, .034), verde, .92);
        l.add("mate", G.capsula, M(s * .14, .39 + s * .03, 0, 0, 0, 0, .037, .045, .037), verde);
      });
      FLORES.margarita(l, M(0, .53, 0), .055, "#ef5d8f");
      return {alto:.58, radio:.23};
    }
  };

  /* ---------- Lista de exhibición: une pasillo.js con CATALOGO y ETERNOS ---------- */
  function exhibicion(){
    const flores = CATALOGO.flatMap(s => s.flores), usados = new Set(), lista = [];
    PASILLO_PRODUCTOS.forEach(c => {
      if(c.eterno){
        const i = ETERNOS.findIndex(e => e.id === c.n); if(i < 0) return;
        const e = ETERNOS[i], desde = Math.round(TALLAS_E[0].p * e.f / 500) * 500;
        lista.push(Object.assign({}, c, {nombre:e.n, precio:"desde " + money(desde), cols:e.cols, abre:`.eitem[data-e="${i}"]`}));
      } else {
        const f = flores.find(x => x.n === c.n); if(!f) return;
        usados.add(f.n);
        lista.push(Object.assign({}, c, {nombre:f.n, precio:money(f.p), abre:`.item[data-n="${CSS.escape(f.n)}"]`}));
      }
    });
    flores.filter(f => !usados.has(f.n)).forEach((f, i) => lista.push({lado:i % 2 ? "der" : "izq", apoyo:"alto", modelo:"kraft", flor:"mixta", cols:["#e8476b","#ffb02e","#f7f1e6"], nombre:f.n, precio:money(f.p), abre:`.item[data-n="${CSS.escape(f.n)}"]`}));
    /* reparte cada lado a lo largo del tramo; el derecho va medio paso adelantado */
    ["izq","der"].forEach(lado => {
      const l = lista.filter(p => p.lado === lado), paso = LARGO / Math.max(1, l.length);
      l.forEach((p, i) => {
        const s = lado === "izq" ? -1 : 1, alto = p.apoyo !== "piso";
        p.z = -((paso * i + (lado === "izq" ? paso * .55 : paso * .95) + 2.1) % LARGO);
        p.x = s * (alto ? (s < 0 ? 1.8 : 1.98) : 1.17);
        p.y = alto ? (s < 0 ? .82 : .945) : 0;
        p.paso = paso;
      });
    });
    return lista;
  }

  /* ---------- Escenario: un tramo dividido en trozos para no dibujar lo que no se ve ---------- */
  function tramo(prods){
    const trozos = [], halos = [], focos = [];
    const lotes = Array.from({length:LARGO / TROZO}, () => new Lote());
    const en = z => lotes[clamp(Math.floor(-z / TROZO), 0, lotes.length - 1)];
    const caja = (l, mat, x, y, z, a, b, c, col) => l.add(mat, G.caja, M(x, y, z, 0, 0, 0, a, b, c), col);

    /* Piso, techo, muros */
    lotes.forEach((l, i) => {
      const zc = -(i * TROZO + TROZO / 2);
      l.add("concreto", G.plano, M(0, 0, zc, -Math.PI / 2, 0, 0, MURO * 2, TROZO, 1), "#e6ddd0");
      l.add("luz", G.plano, M(0, TECHO, zc, Math.PI / 2, 0, 0, MURO * 2, TROZO, 1), "#e9e1d3");
      [-1, 1].forEach(s => {
        caja(l, "yeso", s * (MURO - .06), TECHO - .12, zc, .14, .24, TROZO, "#f6f0e6");
        caja(l, "mate", s * (MURO - .03), .05, zc, .06, .1, TROZO, "#8d8073");
        /* sombra suave en el encuentro del piso con el muro */
        sombra(l, s * (MURO - .18), 0, zc, .75, TROZO * .8);
      });
    });
    const panel = (s, z0, z1, mat, col) => { const zc = (z0 + z1) / 2; en(zc).add(mat, G.plano, M(s * MURO, TECHO / 2, zc, 0, -s * Math.PI / 2, 0, z0 - z1, TECHO, 1), col); };
    for(let z = 0; z > -LARGO; z -= 8){
      panel(-1, z, z - 5, "ladrillo", "#f4e7dc"); panel(-1, z - 5, z - 8, "yeso", "#f3ece0");
      panel(1, z, z - 3, "yeso", "#f5efe4");      panel(1, z - 3, z - 8, "ladrillo", "#fbeee2");
      caja(en(z - 5), "yeso", -(MURO - .09), TECHO / 2, z - 5, .2, TECHO, .3, "#e9e0d2");
    }
    /* Ventanales con cortina a la derecha */
    for(let z = -1.5; z > -LARGO; z -= 4){
      const l = en(z);
      l.add("luz", G.plano, M(MURO - .03, 2.38, z, 0, -Math.PI / 2, 0, 1.25, 2.15, 1), "#fff6e0");
      caja(l, "mate", MURO - .05, 2.38, z, .04, 2.15, .05, "#6d5a45");
      caja(l, "mate", MURO - .05, 2.62, z, .04, .05, 1.25, "#6d5a45");
      caja(l, "mate", MURO - .06, 3.49, z, .08, .09, 1.46, "#6d5a45");
      [-1, 1].forEach(s => l.add("cortina", G.plano, M(MURO - .13, 2.2, z + s * .62, 0, -Math.PI / 2 + s * .18, 0, .34, 2.55, 1)));
    }

    /* Mesas rústicas a la izquierda y estanterías metálicas a la derecha */
    function mesa(z, largo){
      const l = en(z), x = -2.02;
      caja(l, "madera", x, .78, z, .82, .08, largo, "#e9c9a4");
      caja(l, "madera", x, .67, z, .72, .09, largo - .14, "#b98f6b");
      caja(l, "madera", x, .26, z, .7, .05, largo - .18, "#c9a07c");
      [-1, 1].forEach(a => [-1, 1].forEach(b => caja(l, "madera", x + a * .33, .39, z + b * (largo / 2 - .12), .09, .76, .09, "#a87c58")));
      sombra(l, x, 0, z, .62, largo * .62);
      [-.45, .1, .5].forEach(k => {
        const zz = z + k * largo * .8;
        if(azar() < .5) canasto(l, x - .05, .3, zz, .16, .2); else baldeMetal(l, x - .05, .3, zz, .14, .2, "#8e9597");
        follaje(l, x - .05, .5, zz, .17, 20, .15);
      });
    }
    function estante(z, ancho, tablas, hueco){
      const l = en(z), x = 2.31;
      [-1, 1].forEach(a => [-1, 1].forEach(b => caja(l, "metal", x + a * .29, 1.14, z + b * ancho / 2, .035, 2.28, .035, "#25282a")));
      [-1, 1].forEach(b => vara(l, "metal", V(x + .29, .1, z + b * ancho / 2), V(x + .29, 2.2, z - b * ancho / 2), .009, "#25282a"));
      tablas.forEach(y => {
        caja(l, "madera", x, y, z, .66, .045, ancho + .05, "#d9b08a");
        caja(l, "metal", x - .32, y - .02, z, .022, .03, ancho, "#25282a");
        if(y === hueco) return;
        for(let k = -ancho / 2 + .18; k < ancho / 2 - .1; k += entre(.3, .38)){
          const px = x + entre(-.12, .05), zz = z + k, py = y + .023, t = azar();
          if(t < .4){ maceta(l, px, py, zz, .09, .13, uno(["#b5673f","#c4764b","#e6dccb","#7d8a80"])); ramillete(l, px, py + .15, zz, {flor:uno(["rosa","margarita","tulipan","lirio"]), cols:[uno(["#f29bb2","#f7f1e6","#e8476b","#ffd166","#b678d6","#ff8f5a"])], n:6, radio:.11, alto:.1, r:.048, hojas:6}); }
          else if(t < .75){ maceta(l, px, py, zz, .085, .12); follaje(l, px, py + .2, zz, .13, 22, .13); }
          else { canasto(l, px, py, zz, .11, .12); follaje(l, px, py + .15, zz, .1, 12, .1, ["#8aa886","#6f8f6a"]); for(let h = 0; h < 5; h++) hoja(l, px - .09, py + .1, zz + entre(-.08, .08), entre(.18, .34), Math.PI + entre(-.8, .8), entre(-1.35, -.6)); }
        }
      });
    }
    const izq = prods.filter(p => p.lado === "izq"), der = prods.filter(p => p.lado === "der");
    izq.forEach(p => mesa(p.z, Math.min(2.1, p.paso - .35)));
    der.forEach(p => {
      const alto = p.apoyo !== "piso";
      estante(p.z, 1.15, alto ? [.43, .92, 2.2] : [.43, .95, 1.5, 2.05], alto ? .92 : null);
      estante(p.z - p.paso / 2, Math.max(.7, p.paso - 1.5), [.36, .86, 1.36, 1.86], null);
    });
    /* Arreglos decorativos sobre las mesas, a los lados del producto */
    izq.forEach(p => [-1, 1].forEach(s => {
      const z = p.z + s * Math.min(.72, p.paso / 2 - .5), l = en(z);
      canasto(l, -2.05, .82, z, .13, .14);
      ramillete(l, -2.05, 1.0, z, {flor:uno(TIPOS), cols:[uno(["#f7f1e6","#f29bb2","#c8102e","#ff8f5a","#e9c6f0","#ffd166"])], n:7, radio:.15, alto:.14, r:.056, mira:-.2});
    }));

    /* Baldes en el piso, a ambos lados del pasillo */
    const PALETA = {rosa:["#d61f45","#f29bb2","#fbe9e4","#ff7a6b"], tulipan:["#ef5d8f","#ffcf3f","#c94bb0"], girasol:["#ffc414"], margarita:["#fffaf0","#ffd9ec","#ffe27a"], hortensia:["#8fb0ea","#b9a3e6","#f0b3cc","#e9efe2"], lirio:["#f5a9c0","#ffb27a","#fdf1e7"]};
    [-1, 1].forEach(s => {
      for(let z = -.3; z > -LARGO + .3; z -= entre(.44, .56)){
        const cerca = prods.filter(p => (p.lado === "izq") === (s < 0)).find(p => Math.abs(p.z - z) < (p.apoyo === "piso" ? .62 : .5));
        if(cerca && cerca.apoyo === "piso") continue;
        const l = en(z), bajo = !!cerca, x = s * (bajo ? entre(1.5, 1.62) : entre(1.34, 1.6)), h = bajo ? .17 : entre(.2, .36), r = entre(.12, .17);
        if(azar() < .26){
          canasto(l, x, 0, z, r + .04, h * .8); follaje(l, x, h * .8 + .08, z, r + .07, bajo ? 22 : 38, .17, ["#7fa18a","#93b29c","#5d8466","#a9c0ac"]);
        } else {
          const t = uno(TIPOS);
          baldeMetal(l, x, 0, z, r, h, uno(["#a9b0b2","#98a0a2","#bcc0bd","#7f8789"]));
          ramillete(l, x, h + .07, z, {flor:t, cols:[uno(PALETA[t])], n:t === "hortensia" ? 5 : 9, radio:r * 1.15, alto:bajo ? .08 : entre(.14, .27), r:.062, mira:0});
        }
        /* segunda hilera, pegada al mueble */
        if(!bajo && azar() < .85) follaje(l, s * entre(1.72, 1.86), .26, z + .2, .22, 34, .18);
        if(!cerca && azar() < .55){ const t = uno(TIPOS), xx = s * entre(1.78, 1.9), zz = z - .22; baldeMetal(l, xx, 0, zz, .11, .44, "#9aa1a3"); ramillete(l, xx, .52, zz, {flor:t, cols:[uno(PALETA[t])], n:t === "hortensia" ? 4 : 7, radio:.15, alto:.2, r:.055, hojas:8}); }
      }
    });
    /* Floreros altos con ramas florecidas y follaje al fondo de los muebles */
    for(let i = 0; i < 6; i++){
      const z = -(i * 4 + entre(.8, 2.8)), s = i % 2 ? 1 : -1, l = en(z), x = s * 2.46;
      follaje(l, s * 2.5, entre(1.15, 1.5), z - 1.1, .3, 80, .2);
      follaje(l, s * 2.56, entre(2.1, 2.5), z + .7, .19, 45, .17);
      if(s < 0){
        maceta(l, x, .82, z, .13, .3, "#4d5b55");
        for(let r = 0; r < 7; r++){
          const fin = V(x + entre(-.1, .35), entre(1.75, 2.35), z + entre(-.45, .45));
          vara(l, "mate", V(x, 1.05, z), fin, .009, "#5b4030");
          for(let k = 0; k < 11; k++){ const u = entre(.4, 1.05); FLORES.margarita(l, M(x + (fin.x - x) * u + entre(-.07, .07), 1.05 + (fin.y - 1.05) * u + entre(-.05, .05), z + (fin.z - z) * u + entre(-.07, .07), entre(-1, 1), azar() * 6, entre(-1.4, 0)), entre(.03, .048), uno(["#fff5f7","#fbd9e4","#ffffff"])); }
        }
      }
    }
    /* Pequeñas cúpulas de rosas rojas decorativas en primer plano, como en la foto */
    [[-.82,-3.1],[-.98,-3.55],[-.74,-3.95],[-.9,-15.4]].forEach(p => cupula(en(p[1]), p[0], 0, p[1], .1, .29, ["#c8102e","#a80c26"]));

    /* Lámparas colgantes de mimbre en el eje central */
    for(let z = -2; z > -LARGO; z -= 4){
      const l = en(z), y = 3.2;
      l.add("mimbre", G.pantalla, M(0, y, z, 0, 0, 0, 1.02, 1.02, 1.02), "#ffe0ae");
      l.add("mimbre", G.aro, M(0, y - .03, z, Math.PI / 2, 0, 0, .35, .35, .22), "#c99660");
      l.add("luz", G.bola, M(0, y - .2, z, 0, 0, 0, .12, .1, .12), "#fff0c2");
      [0, 2.09, 4.18].forEach(a => vara(l, "mate", V(Math.cos(a) * .3, y + .17, z + Math.sin(a) * .3), V(0, TECHO - .22, z), .006, "#6d5334"));
      vara(l, "mate", V(0, TECHO - .22, z), V(0, TECHO, z), .008, "#4a3a28");
      halos.push(0, y - .22, z);
      focos.push([0, z]);
    }
    /* Guirnaldas de bombillos cálidos */
    const cable = (a, b, caida, n) => {
      let ant = a;
      for(let i = 1; i <= n; i++){
        const u = i / n, p = V(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - caida * 4 * u * (1 - u), a.z + (b.z - a.z) * u);
        const l = en(clamp((ant.z + p.z) / 2, -LARGO + .01, -.01));
        vara(l, "mate", ant, p, .0045, "#4a3b2b");
        if(i < n){
          l.add("luz", G.bolita, M(p.x, p.y - .05, p.z, 0, 0, 0, .028, .036, .028), "#fff2c4");
          halos.push(p.x, p.y - .05, p.z);
        }
        ant = p;
      }
    };
    for(let z = -.2, i = 0; z > -LARGO + 2.5; z -= 3, i++){
      const s = i % 2 ? 1 : -1;
      cable(V(-MURO + .12, 3.62, z), V(MURO - .12, 3.62, z - s * .9 - .9), .52, 17);
    }
    /* Helechos colgantes */
    [[-1.85,-1.8,2.85],[-2.15,-5.2,2.6],[1.95,-6.6,3.0],[-1.8,-10.4,2.95],[2.05,-13.8,2.8],[-2.05,-15.6,2.7],[-1.75,-20.5,2.9],[1.9,-21.8,2.95]].forEach(p => {
      const [x, z, y] = p, l = en(z);
      maceta(l, x, y, z, .15, .18, "#8a5a36");
      l.partes.sombra.pop();                                    // una maceta colgante no proyecta sombra de apoyo
      [0, 2.09, 4.18].forEach(a => vara(l, "mate", V(x + Math.cos(a) * .15, y + .18, z + Math.sin(a) * .15), V(x, TECHO, z), .004, "#c8b894"));
      for(let f = 0; f < 17; f++){
        const a = f * 2.4, alc = entre(.35, .62), c = uno(["#4c7f35","#5f9441","#3d6b2c","#71a24f"]);
        const curva = new T.QuadraticBezierCurve3(V(x, y + .18, z), V(x + Math.cos(a) * alc * .6, y + .18 + entre(.18, .38), z + Math.sin(a) * alc * .6), V(x + Math.cos(a) * alc, y - entre(.05, .42), z + Math.sin(a) * alc));
        let ant = curva.getPoint(0);
        for(let k = 1; k <= 9; k++){
          const pt = curva.getPoint(k / 9); vara(l, "mate", ant, pt, .004, c);
          [-1, 1].forEach(s => hoja(l, pt.x, pt.y, pt.z, .13 * (1 - k / 13), -a + s * 1.25, -.25, c));
          ant = pt;
        }
      }
    });

    /* Productos: cada uno es su propio grupo para poder resaltarlo */
    const modelos = prods.map(p => {
      const l = new Lote(), cuerpo = new Lote();
      const o = {flor:p.flor || "rosa", cols:p.cols || ["#e8476b"]};
      const medida = (MODELOS[p.modelo] || MODELOS.kraft)(cuerpo, o);
      pizarra(l, p.x - Math.sign(p.x) * (medida.radio + .03), p.y, p.z + .2, -Math.sign(p.x) * .75);
      en(p.z).add("mate", G.cil, M(p.x, p.y + .004, p.z, 0, 0, 0, medida.radio * .8, .008, medida.radio * .8), "#cdb892");
      const grupo = cuerpo.malla();
      const tag = l.malla(); while(tag.children.length) trozos.push({obj:tag.children[0], z:p.z}), tag.remove(tag.children[0]);
      return {p, grupo, medida};
    });
    lotes.forEach((l, i) => trozos.push({obj:l.malla(), z:-(i * TROZO + TROZO / 2)}));

    const nube = (arr, tam, op) => {
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
      const o = new T.Points(g, new T.PointsMaterial({map:TX.brillo, size:tam, transparent:true, opacity:op, depthWrite:false, blending:T.AdditiveBlending}));
      o.renderOrder = 2; return o;
    };
    const lamparas = []; focos.forEach(f => lamparas.push(f[0], 2.96, f[1]));
    trozos.push({obj:nube(halos, .24, .8), z:-LARGO / 2, todo:true});
    trozos.push({obj:nube(lamparas, 1.5, .42), z:-LARGO / 2, todo:true});
    return {trozos, modelos};
  }

  /* ---------- Escena ---------- */
  let renderer = null, escena, camara, rayo, luzFondo, aura, anillo;
  const piezas = [], tocables = [], cajas = [];             // piezas: lo que se puede ocultar por distancia
  let ancho = 1, alto = 1, construido = false, fallo = false;

  function construir(){
    if(construido || fallo) return construido;
    try {
      renderer = new T.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
      const movil = matchMedia("(pointer:coarse)").matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 2));
      vista.appendChild(renderer.domElement);
      renderer.domElement.addEventListener("webglcontextlost", e => { e.preventDefault(); fallo = true; usarLista(); volver.hidden = true; });
      geometrias(); materiales();
      escena = new T.Scene(); escena.background = new T.Color(NIEBLA); escena.fog = new T.Fog(NIEBLA, 5.5, 27);
      camara = new T.PerspectiveCamera(58, 1, .1, 60);
      escena.add(new T.HemisphereLight(0xfff4e4, 0x86654a, .8));
      const sol = new T.DirectionalLight(0xffdcb0, .42); sol.position.set(2.5, 3.2, 1.5); escena.add(sol);
      const rel = new T.DirectionalLight(0xfff1dd, .2); rel.position.set(-2, 2.5, 3); escena.add(rel);
      const calida = new T.PointLight(0xffb866, .5, 11, 1.6); calida.position.set(0, 2.9, -3.2); camara.add(calida); escena.add(camara);

      const t = tramo(exhibicion());
      for(let k = -1; k <= 2; k++){
        const dz = -k * LARGO;
        t.trozos.forEach(tr => {
          const obj = tr.obj.clone(); obj.position.z = dz; escena.add(obj);
          piezas.push({obj, z:tr.z + dz, margen:tr.todo ? LARGO / 2 : TROZO / 2});
        });
        t.modelos.forEach(m => {
          const g = m.grupo.clone(); g.position.set(m.p.x, m.p.y, m.p.z + dz); escena.add(g);
          piezas.push({obj:g, z:m.p.z + dz, margen:1});
          const r = m.medida.radio, h = m.medida.alto;
          const zona = new T.Mesh(G.caja, MAT.mate);
          zona.position.set(m.p.x, m.p.y + h / 2, m.p.z + dz); zona.scale.set(r * 1.9, h, r * 1.9); zona.updateMatrixWorld();
          zona.userData = {p:m.p, grupo:g, medida:m.medida};
          tocables.push(zona); cajas.push(zona);
        });
      }

      const brillo = (op, niebla) => new T.Sprite(new T.SpriteMaterial({map:TX.brillo, transparent:true, opacity:op, depthWrite:false, blending:T.AdditiveBlending, fog:niebla}));
      luzFondo = brillo(.5, false); luzFondo.scale.set(9, 8, 1); luzFondo.renderOrder = 2; escena.add(luzFondo);
      aura = brillo(0, false); aura.renderOrder = 4; escena.add(aura);
      anillo = new T.Mesh(G.aro, new T.MeshBasicMaterial({color:0xffdf8e, transparent:true, opacity:0, depthWrite:false}));
      anillo.rotation.x = Math.PI / 2; escena.add(anillo);
      rayo = new T.Raycaster(); rayo.far = 11;
      construido = true; medir();
    } catch(e){
      console.warn("Pasillo 3D no disponible; se muestra el catálogo en lista.", e);
      fallo = true; if(renderer && renderer.domElement.parentNode) renderer.domElement.remove();
    }
    return construido;
  }

  function medir(){
    if(!construido) return;
    ancho = vista.clientWidth || innerWidth; alto = vista.clientHeight || innerHeight;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    camara.fov = camara.aspect < .75 ? 76 : camara.aspect < 1.25 ? 68 : 58;
    camara.updateProjectionMatrix(); sucio = true;
  }

  /* ---------- Movimiento con inercia ---------- */
  let dist = 0, meta = 0, giro = 0, metaGiro = 0, cursorX = 0, raf = 0, antes = 0, sucio = true, primera = true;
  let puntero = null, sobre = null, brilloK = 0, ultimoBrillo = null;
  const mouse = new T.Vector2();

  function avanzar(m){ meta += m; if(Math.abs(meta - dist) > 14) meta = dist + 14 * Math.sign(meta - dist); ayuda.classList.add("ida"); pedir(); }

  function elegir(cx, cy){
    const r = vista.getBoundingClientRect();
    mouse.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(mouse, camara);
    const z = camara.position.z;
    const hit = rayo.intersectObjects(cajas.filter(c => c.position.z < z + .5 && c.position.z > z - 12), false)[0];
    return hit ? hit.object : null;
  }
  function marcar(o){
    if(o === sobre) return;
    sobre = o;
    vista.classList.toggle("toca", !!o);
    if(o){
      tag.firstElementChild.textContent = o.userData.p.nombre; tag.lastElementChild.textContent = o.userData.p.precio; tag.hidden = false;
      if(ultimoBrillo !== o){ if(ultimoBrillo) ultimoBrillo.userData.grupo.scale.setScalar(1); ultimoBrillo = o; brilloK = 0; }
    } else tag.hidden = true;
    sucio = true; pedir();
  }
  const _pr = new T.Vector3();
  function rotular(){
    if(!sobre) return;
    const o = sobre;
    _pr.set(o.position.x, o.userData.p.y + o.userData.medida.alto + .08, o.position.z).project(camara);
    const w = tag.offsetWidth, h = tag.offsetHeight;
    const x = clamp((_pr.x + 1) / 2 * ancho, w / 2 + 8, ancho - w / 2 - 8);
    const y = clamp((1 - _pr.y) / 2 * alto, h + 10, alto - 10);
    tag.style.transform = `translate(${Math.round(x - w / 2)}px,${Math.round(y - h)}px)`;
  }

  function activo(){
    return construido && !fallo && shop.classList.contains("open") && shop.classList.contains("p3d-on") && !document.hidden &&
      !document.querySelector(".page.open, #modal.show, #em.show, #ps.show, #pp2.show, .dj-capa") && location.hash !== "#jardin";
  }
  function pedir(){ if(!raf && activo()){ antes = 0; raf = requestAnimationFrame(cuadro); } }
  function cuadro(t){
    raf = 0; if(!activo()) return;
    const dt = antes ? Math.min(.05, (t - antes) / 1000) : .016; antes = t;
    const k = quieto() ? 1 : 1 - Math.exp(-dt * 4.2);
    const dd = (meta - dist) * k, dg = (metaGiro + cursorX - giro) * k;
    const mueve = Math.abs(meta - dist) > .0015 || Math.abs(metaGiro + cursorX - giro) > .0008;
    if(mueve){ dist += dd; giro += dg; sucio = true; }
    const z = -(((dist % LARGO) + LARGO) % LARGO);
    const paso = quieto() ? 0 : Math.sin(dist * 3.4) * .012 * Math.min(1, Math.abs(meta - dist));
    camara.position.set(0, 1.68 + paso, z);
    camara.lookAt(Math.sin(giro) * 6, 1.4, z - Math.cos(giro) * 6);
    luzFondo.position.set(0, 1.9, z - 25);
    if(mueve && puntero && puntero.tipo === "mouse" && !puntero.abajo){ camara.updateMatrixWorld(); marcar(elegir(puntero.x, puntero.y)); }

    /* Resalte del arreglo bajo el cursor */
    const objetivo = sobre ? 1 : 0;
    if(ultimoBrillo && (Math.abs(objetivo - brilloK) > .005 || sobre)){
      if(Math.abs(objetivo - brilloK) > .005) sucio = true;
      brilloK += (objetivo - brilloK) * (quieto() ? 1 : Math.min(1, dt * 11));
      const u = ultimoBrillo.userData, h = u.medida.alto, p = ultimoBrillo.position;
      u.grupo.scale.setScalar(1 + .075 * brilloK);
      const hacia = _pr.set(camara.position.x - p.x, camara.position.y - p.y, camara.position.z - p.z).normalize().multiplyScalar(u.medida.radio);
      aura.position.set(p.x + hacia.x, p.y + hacia.y, p.z + hacia.z); aura.scale.set(u.medida.radio * 3.6, h * 1.7, 1); aura.material.opacity = .34 * brilloK;
      anillo.position.set(p.x, u.p.y + .018, p.z); anillo.scale.set(u.medida.radio, u.medida.radio, u.medida.radio * .5); anillo.material.opacity = .95 * brilloK;
    }
    if(sucio){
      piezas.forEach(p => { const d = z - p.z; p.obj.visible = d > -p.margen - 1.5 && d < 29 + p.margen; });
      renderer.render(escena, camara);
      rotular(); sucio = false;
      pedir_();
    } else if(mueve) pedir_();
  }
  const pedir_ = () => { if(!raf) raf = requestAnimationFrame(cuadro); };

  /* ---------- Entradas: rueda, arrastre, toque y teclado ---------- */
  raiz.addEventListener("wheel", e => {
    if(e.ctrlKey) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? alto : 1);
    avanzar(clamp(d * .0065, -1.3, 1.3));
  }, {passive:false});
  vista.addEventListener("pointerdown", e => {
    if(e.button > 0) return;
    puntero = {tipo:e.pointerType, abajo:true, x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, t:e.timeStamp, vel:0, arrastre:false};
    try { vista.setPointerCapture(e.pointerId); } catch(x){}
    if(construido && e.pointerType !== "mouse") marcar(elegir(e.clientX, e.clientY));
  });
  vista.addEventListener("pointermove", e => {
    if(!construido) return;
    if(puntero && puntero.abajo){
      const dx = e.clientX - puntero.x, dy = e.clientY - puntero.y, dtm = Math.max(1, e.timeStamp - puntero.t);
      if(!puntero.arrastre && Math.hypot(e.clientX - puntero.x0, e.clientY - puntero.y0) > 8){ puntero.arrastre = true; marcar(null); vista.classList.add("arrastra"); }
      if(puntero.arrastre){
        avanzar(-dy * .016);                                  // deslizar hacia arriba avanza
        metaGiro = clamp(metaGiro + dx * .0022, -.5, .5);
        puntero.vel = puntero.vel * .5 + (-dy / dtm) * .5;
      }
      puntero.x = e.clientX; puntero.y = e.clientY; puntero.t = e.timeStamp;
    } else if(e.pointerType === "mouse"){
      puntero = {tipo:"mouse", abajo:false, x:e.clientX, y:e.clientY};
      const r = vista.getBoundingClientRect();
      cursorX = quieto() ? 0 : ((e.clientX - r.left) / r.width - .5) * .2;
      marcar(elegir(e.clientX, e.clientY)); pedir();
    }
  });
  const soltar = e => {
    if(!puntero || !puntero.abajo) return;
    puntero.abajo = false; vista.classList.remove("arrastra");
    if(puntero.arrastre){
      if(!quieto() && e.timeStamp - puntero.t < 90) avanzar(clamp(puntero.vel * 3.2, -5, 5));   // impulso al soltar
      metaGiro = 0; pedir();
    }
  };
  vista.addEventListener("pointerup", soltar);
  vista.addEventListener("pointercancel", e => { soltar(e); marcar(null); });
  vista.addEventListener("pointerleave", () => { if(puntero && puntero.abajo) return; puntero = null; cursorX = 0; marcar(null); });
  /* El detalle se abre con "click" (no con pointerup) para que el toque no cierre la ventana recién abierta */
  vista.addEventListener("click", e => {
    if(!construido || (puntero && puntero.arrastre)) return;
    const o = elegir(e.clientX, e.clientY); if(!o) return;
    const boton = q(o.userData.p.abre); if(!boton) return;
    marcar(null); boton.click();
  });
  vista.addEventListener("keydown", e => {
    const m = {ArrowUp:1.2, w:1.2, ArrowDown:-1.2, s:-1.2, PageUp:4, PageDown:-4, " ":2.4}[e.key];
    if(m === undefined) return;
    e.preventDefault(); marcar(null); avanzar(m);
  });

  /* ---------- Encendido, apagado y modo lista ---------- */
  function encender(){
    if(fallo) return;
    shop.classList.add("p3d-on"); shop.scrollTop = 0;
    if(!construir()){ usarLista(); volver.hidden = true; return; }
    carga.hidden = true; medir(); sucio = true;
    if(primera){ primera = false; if(!quieto()){ dist = -1.6; meta = 0; } }
    pedir();
  }
  function usarLista(){ shop.classList.remove("p3d-on"); marcar(null); volver.hidden = false; }
  let enLista = false, abierta = false;
  function evaluar(){
    const ahora = shop.classList.contains("open");
    if(ahora && !abierta){
      abierta = true;
      if(!enLista && !fallo){ shop.classList.add("p3d-on"); shop.scrollTop = 0; setTimeout(() => { if(shop.classList.contains("open") && !enLista) encender(); }, 30); }
    } else if(!ahora && abierta){ abierta = false; marcar(null); }
    if(ahora){ sucio = true; pedir(); }
  }
  shop.addEventListener("click", e => {
    const b = e.target.closest("[data-p3]"); if(!b) return;
    enLista = b.dataset.p3 === "lista";
    if(enLista){ usarLista(); shop.scrollTop = 0; } else encender();
  });
  const vigia = new MutationObserver(evaluar);
  [shop, ...document.querySelectorAll(".page, #modal, #em, #ps, #pp2")].forEach(el => vigia.observe(el, {attributes:true, attributeFilter:["class"]}));
  new MutationObserver(evaluar).observe(document.body, {childList:true});     // la búsqueda se agrega y quita de <body>
  addEventListener("hashchange", evaluar);
  document.addEventListener("visibilitychange", evaluar);
  addEventListener("resize", () => { medir(); pedir(); });
  /* Se arma mientras dura el zoom de la puerta, para que el pasillo esté listo al cruzar */
  const puerta = q("#door");
  if(puerta) puerta.addEventListener("click", () => setTimeout(() => { if(!enLista && construir()){ medir(); carga.hidden = true; } }, 60));

  window.DJPasillo = Object.freeze({
    avanzar,
    estado:() => ({listo:construido, fallo, activo:activo(), distancia:+dist.toFixed(2), llamadas:renderer ? renderer.info.render.calls : 0, triangulos:renderer ? renderer.info.render.triangles : 0}),
    /* posición en pantalla de los arreglos visibles (útil para pruebas) */
    visibles:() => !construido ? [] : cajas.filter(c => c.position.z < camara.position.z - 1.5 && c.position.z > camara.position.z - 8).map(c => {
      const v = c.position.clone().project(camara), r = vista.getBoundingClientRect();
      return {nombre:c.userData.p.nombre, x:Math.round(r.left + (v.x + 1) / 2 * r.width), y:Math.round(r.top + (1 - v.y) / 2 * r.height)};
    }).filter(p => p.x > 0 && p.x < innerWidth && p.y > 0 && p.y < innerHeight)
  });
  evaluar();                                                   // por si se entró directo con #catalogo
})();
