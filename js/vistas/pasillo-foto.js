/* ============================================================
   PASILLO CON FOTO · interior de la tienda (WebGL sin librerías)
   La foto se proyecta sobre una "caja" (piso, techo, muros y fondo) vista desde el mismo
   punto en que se tomó: quieta se ve igual que el original y al avanzar gana profundidad.
   Para que el recorrido no termine, al final de cada tramo se funde con el comienzo.
   El catálogo en lista sigue debajo: es el respaldo sin WebGL y de él salen las fichas
   (tocar una flor pulsa su botón .item / .eitem).
   Datos: datos/pasillo-foto.js y datos/pasillo-imagen.js.
   ============================================================ */
(function(){
  "use strict";
  const shop = document.querySelector("#shop");
  if(!shop || typeof PASILLO_FOTO === "undefined" || typeof PASILLO_IMAGEN === "undefined") return;   // queda la lista
  const F = PASILLO_FOTO;
  const q = (s, r) => (r || document).querySelector(s);
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const suave = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const TRAMO = 2.6,            // metros que se avanza antes de volver a empezar
        FUNDIDO = TRAMO * .64;   // desde aquí se mezcla con el comienzo del siguiente tramo
  const NL = F.luces.length, NZ = 4;

  shop.insertAdjacentHTML("afterbegin", `
    <div id="pasillo" aria-label="Pasillo de la floristería">
      <div class="p3-vista" tabindex="0" role="application" aria-label="Pasillo. Flechas arriba y abajo para recorrerlo. Con Tab se eligen las flores marcadas; el catálogo completo está en Ver en lista."></div>
      <canvas class="p3-aire" aria-hidden="true"></canvas>
      <div class="p3-puntos"></div>
      <div class="p3-tag" aria-hidden="true" hidden><b></b><span></span></div>
      <div class="p3-ayuda">Desliza o usa la rueda para recorrer el pasillo · toca una flor para verla</div>
      <button type="button" class="p3-modo" data-p3="lista">☰ Ver en lista</button>
      <div class="p3-carga" role="status">Abriendo la tienda…</div>
    </div>
    <button type="button" class="p3-volver" data-p3="pasillo">✿ Volver al pasillo</button>`);
  const raiz = q("#pasillo"), vista = q(".p3-vista", raiz), aire = q(".p3-aire", raiz), capa = q(".p3-puntos", raiz),
        tag = q(".p3-tag", raiz), ayuda = q(".p3-ayuda", raiz), carga = q(".p3-carga", raiz), volver = q(".p3-volver", shop);

  /* ---------- Productos: une los datos de la foto con CATALOGO y ETERNOS ---------- */
  const productos = (() => {
    const flores = CATALOGO.flatMap(s => s.flores);
    return F.productos.map(p => {
      if(p.eterno){
        const i = ETERNOS.findIndex(e => e.id === p.n); if(i < 0) return null;
        const e = ETERNOS[i];
        return {zonas:p.zonas, nombre:e.n, precio:"desde " + money(Math.round(TALLAS_E[0].p * e.f / 500) * 500), abre:`.eitem[data-e="${i}"]`};
      }
      const f = flores.find(x => x.n === p.n);
      return f ? {zonas:p.zonas, nombre:f.n, precio:money(f.p), abre:`.item[data-n="${CSS.escape(f.n)}"]`} : null;
    }).filter(Boolean);
  })();
  function abrir(p){ const b = q(p.abre); if(b){ marcar(null); b.click(); } }
  productos.forEach(p => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "p3-punto"; b.setAttribute("aria-label", p.nombre + ", " + p.precio);
    b.addEventListener("click", () => abrir(p));
    b.addEventListener("focus", () => marcar(p));
    b.addEventListener("pointerenter", () => marcar(p));
    b.addEventListener("pointerleave", () => marcar(null));
    b.addEventListener("blur", () => marcar(null));
    capa.appendChild(b); p.punto = b;
  });

  /* ---------- Sombreadores ---------- */
  const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
  const FRAG = `
  precision highp float;
  uniform sampler2D foto;
  uniform vec2 lienzo, medida, fuga, niebla, ventana, ojo;
  uniform float foco, escala, tiempo, vivo, avanceA, avanceB, mezcla, brillo;
  uniform vec4 caja;            /* piso, techo, izq, der */
  uniform float fondo;
  uniform vec4 luces[${NL}];
  uniform vec4 zonas[${NZ}];

  float azar(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(azar(i), azar(i + vec2(1,0)), f.x), mix(azar(i + vec2(0,1)), azar(i + vec2(1,1)), f.x), f.y);
  }
  /* Rayo desde la cámara hasta la caja; devuelve el punto de la foto que cae ahí.
     La norma de potencia redondea las esquinas para que no se vean los pliegues. */
  vec2 proyectar(vec3 d, float avance){
    vec3 o = vec3(ojo, -avance);
    float a = max(0.0, -d.y / (caja.x + o.y));
    float b = max(0.0,  d.y / (caja.y - o.y));
    float c = max(0.0, -d.x / (caja.z + o.x));
    float e = max(0.0,  d.x / (caja.w - o.x));
    float g = 1.0 / (fondo - avance);
    float inv = pow(pow(a, 7.0) + pow(b, 7.0) + pow(c, 7.0) + pow(e, 7.0) + pow(g, 7.0), 1.0 / 7.0);
    vec3 P = o + d / inv;
    return fuga + vec2(P.x, -P.y) * foco / max(0.25, -P.z);
  }
  /* Fuera de la foto (pantallas anchas) se refleja y se desenfoca, como fondo de cámara */
  vec3 muestra(vec2 p, float extra){
    float fx = max(0.0, max(-p.x, p.x - medida.x));
    float fy = max(0.0, max(-p.y, p.y - medida.y));
    /* el desenfoque empieza un poco antes del borde para que no se note la unión */
    float orilla = max(0.0, max(26.0 - p.x, p.x - medida.x + 26.0));
    vec2 u = p / medida;
    u = 1.0 - abs(1.0 - mod(u, 2.0));
    float sesgo = extra + min(3.0, (orilla + fy) / 34.0);
    u = clamp(u, 0.001, 0.999);
    vec2 r = vec2(sesgo * sesgo * 0.75) / medida;
    vec3 col = (texture2D(foto, u, sesgo * 0.8).rgb * 2.0
              + texture2D(foto, u + r, sesgo * 0.8).rgb + texture2D(foto, u - r, sesgo * 0.8).rgb
              + texture2D(foto, u + vec2(r.x, -r.y), sesgo * 0.8).rgb + texture2D(foto, u - vec2(r.x, -r.y), sesgo * 0.8).rgb) / 6.0;
    return col * (1.0 - 0.34 * smoothstep(0.0, 170.0, fx));
  }
  vec3 capaFoto(vec2 p, float extra){
    vec3 col = muestra(p, extra);
    /* bombillos: halo que titila, pegado a la foto */
    for(int i = 0; i < ${NL}; i++){
      vec4 l = luces[i];
      vec2 v = (p - l.xy) / l.z;
      float d2 = dot(v, v);
      if(d2 < 12.0){
        float t = 1.0 + vivo * (0.16 * sin(tiempo * (1.3 + azar(l.xy) * 2.2) + azar(l.yx) * 6.28));
        col += vec3(1.0, 0.74, 0.40) * (exp(-d2 * 1.5) * 0.42 + exp(-d2 * 0.35) * 0.14) * l.w * t;
      }
    }
    /* bruma cálida que se mueve al fondo del pasillo */
    vec2 n = (p - niebla) / vec2(62.0, 80.0);
    float bruma = exp(-dot(n, n) * 1.6);
    float humo = ruido(p * 0.035 + vec2(tiempo * 0.09 * vivo, -tiempo * 0.04 * vivo)) * 0.65 + ruido(p * 0.09 - vec2(tiempo * 0.13 * vivo, 0.0)) * 0.35;
    col = mix(col, vec3(0.98, 0.83, 0.68), bruma * (0.08 + 0.26 * humo));
    /* resalte de la flor señalada */
    if(brillo > 0.001){
      float dentro = 0.0, borde = 0.0;
      for(int i = 0; i < ${NZ}; i++){
        vec4 z = zonas[i];
        if(z.z <= 0.0) continue;
        float r = length((p - z.xy) / z.zw);
        dentro = max(dentro, 1.0 - smoothstep(0.7, 1.15, r));
        borde = max(borde, exp(-pow((r - 1.08) * 11.0, 2.0)));
      }
      float gris = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, mix(vec3(gris), col, 1.3) * 1.2, dentro * brillo);
      col += vec3(1.0, 0.84, 0.48) * borde * 0.4 * brillo * (0.85 + 0.15 * sin(tiempo * 4.0) * vivo);
    }
    return col;
  }
  void main(){
    vec2 s = vec2(gl_FragCoord.x, lienzo.y - gl_FragCoord.y);
    vec2 enFoto = (s - lienzo * 0.5) / escala + ventana;
    vec3 d = vec3((enFoto.x - fuga.x) / foco, -(enFoto.y - fuga.y) / foco, -1.0);
    float velo = 4.0 * mezcla * (1.0 - mezcla);
    vec3 col = capaFoto(proyectar(d, avanceA), velo * 0.45);
    if(mezcla > 0.001) col = mix(col, capaFoto(proyectar(d, avanceB), velo * 0.45), mezcla);
    /* luz de las ventanas que entra por la derecha */
    vec2 uv = s / lienzo;
    float haz = uv.x * 0.9 - uv.y * 0.52;
    float rayos = ruido(vec2(haz * 13.0, tiempo * 0.07 * vivo)) * ruido(vec2(haz * 29.0 + 7.0, -tiempo * 0.05 * vivo));
    col += vec3(1.0, 0.86, 0.62) * rayos * smoothstep(0.28, 1.0, uv.x) * (1.0 - smoothstep(0.35, 1.0, uv.y)) * 0.2;
    /* viñeta y grano de película */
    vec2 v = uv - 0.5;
    col *= 1.0 - dot(v, v) * 0.42;
    col += (azar(s + fract(tiempo) * 91.0 * vivo) - 0.5) * 0.022;
    gl_FragColor = vec4(col, 1.0);
  }`;

  /* ---------- WebGL ---------- */
  let gl = null, lienzoGL = null, U = {}, construido = false, fallo = false, fotoLista = false;

  function compilar(tipo, codigo){
    const s = gl.createShader(tipo); gl.shaderSource(s, codigo); gl.compileShader(s);
    if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function sinPasillo(e){
    console.warn("Pasillo no disponible; se muestra el catálogo en lista.", e);
    fallo = true; if(lienzoGL) lienzoGL.remove();
    usarLista(); volver.hidden = true;
  }
  function construir(){
    if(construido || fallo) return construido;
    try {
      lienzoGL = document.createElement("canvas");
      /* WebGL 2 admite mipmaps con medidas que no son potencia de 2 (para el desenfoque) */
      gl = lienzoGL.getContext("webgl2", {antialias:false, powerPreference:"high-performance"}) || lienzoGL.getContext("webgl", {antialias:false});
      if(!gl) throw new Error("sin WebGL");
      const prog = gl.createProgram();
      gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, "a");
      gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ["foto","lienzo","medida","fuga","niebla","ventana","ojo","foco","escala","tiempo","vivo","avanceA","avanceB","mezcla","brillo","caja","fondo","luces","zonas"]
        .forEach(n => U[n] = gl.getUniformLocation(prog, n));
      gl.uniform2f(U.medida, F.ancho, F.alto);
      gl.uniform2f(U.fuga, F.fuga[0], F.fuga[1]);
      gl.uniform2f(U.niebla, F.niebla[0], F.niebla[1]);
      gl.uniform1f(U.foco, F.foco);
      gl.uniform4f(U.caja, F.caja.piso, F.caja.techo, F.caja.izq, F.caja.der);
      gl.uniform1f(U.fondo, F.caja.fondo);
      gl.uniform4fv(U.luces, new Float32Array(F.luces.flat()));
      gl.uniform1i(U.foto, 0);

      const img = new Image();
      img.onload = () => {
        const tx = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        const dos = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, dos ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        if(dos) gl.generateMipmap(gl.TEXTURE_2D);
        fotoLista = true; carga.hidden = true; sucio = true; pedir();
      };
      img.onerror = () => sinPasillo(new Error("no se pudo leer la foto"));
      img.src = PASILLO_IMAGEN;

      lienzoGL.addEventListener("webglcontextlost", e => { e.preventDefault(); sinPasillo(new Error("contexto perdido")); });
      vista.appendChild(lienzoGL);
      construido = true; medir();
    } catch(e){ sinPasillo(e); }
    return construido;
  }

  /* ---------- Encuadre ---------- */
  let ancho = 1, alto = 1, dpr = 1, escala = 1;
  const ventana = [F.ancho / 2, F.alto / 2];       // punto de la foto que queda en el centro de la pantalla
  function medir(){
    if(!construido) return;
    ancho = vista.clientWidth || innerWidth; alto = vista.clientHeight || innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, matchMedia("(pointer:coarse)").matches ? 1.25 : 1.5);
    lienzoGL.width = aire.width = Math.round(ancho * dpr);
    lienzoGL.height = aire.height = Math.round(alto * dpr);
    const cubrir = Math.max(ancho / F.ancho, alto / F.alto);
    /* En pantallas anchas no se amplía hasta cubrir: se recortaría casi toda la foto vertical */
    escala = Math.min(cubrir, Math.max(alto / 465, ancho / 660));
    sucio = true;
  }

  /* ---------- Cámara ---------- */
  let dist = 0, meta = 0, raf = 0, antes = 0, reloj = 0, ultimo = 0, sucio = true, primera = true, ultimaEntrada = 0;
  let puntero = null, sobre = null, brilloK = 0, ultimoBrillo = null;
  const mira = {x:0, y:0, mx:0, my:0};
  const estadoCam = {a:0, b:0, mezcla:0, ox:0, oy:0};

  function calcularCamara(){
    const s = ((dist % TRAMO) + TRAMO) % TRAMO;
    estadoCam.a = s; estadoCam.b = s - TRAMO;
    estadoCam.mezcla = suave(FUNDIDO, TRAMO, s);
    const paso = quieto() ? 0 : Math.sin(dist * 5.2) * .014 * Math.min(1, Math.abs(meta - dist) * 1.6);
    const respira = quieto() ? 0 : Math.sin(reloj * .35) * .012;
    estadoCam.ox = mira.x * .09 + respira;
    estadoCam.oy = -mira.y * .05 + paso;
    const vis = alto / escala;
    ventana[0] = F.ancho / 2 + mira.x * Math.max(8, (F.ancho - ancho / escala) / 2);
    ventana[1] = vis >= F.alto ? F.alto / 2 : clamp(272 + mira.y * 70, vis / 2, F.alto - vis / 2);
  }

  /* Distancia inversa a la caja: la misma cuenta del sombreador */
  function inversa(dx, dy, ox, oy, avance){
    const c = F.caja, a = Math.max(0, -dy / (c.piso + oy)), b = Math.max(0, dy / (c.techo - oy)),
          i = Math.max(0, -dx / (c.izq + ox)), d = Math.max(0, dx / (c.der - ox)), g = 1 / (c.fondo - avance);
    return Math.pow(a ** 7 + b ** 7 + i ** 7 + d ** 7 + g ** 7, 1 / 7);
  }
  const dominante = () => estadoCam.mezcla < .5 ? estadoCam.a : estadoCam.b;
  /* pantalla -> foto */
  function aFoto(px, py){
    const fx = (px - ancho / 2) / escala + ventana[0], fy = (py - alto / 2) / escala + ventana[1];
    const dx = (fx - F.fuga[0]) / F.foco, dy = -(fy - F.fuga[1]) / F.foco, av = dominante();
    const inv = inversa(dx, dy, estadoCam.ox, estadoCam.oy, av);
    const X = estadoCam.ox + dx / inv, Y = estadoCam.oy + dy / inv, Z = av + 1 / inv, k = F.foco / Math.max(.25, Z);
    return [F.fuga[0] + X * k, F.fuga[1] - Y * k];
  }
  /* foto -> pantalla; null si ya quedó detrás de la cámara */
  function aPantalla(fx, fy){
    const dx = (fx - F.fuga[0]) / F.foco, dy = -(fy - F.fuga[1]) / F.foco;
    const inv = inversa(dx, dy, 0, 0, 0), av = dominante();
    const X = dx / inv, Y = dy / inv, hondo = 1 / inv - av;
    if(hondo < .6) return null;
    const vx = F.fuga[0] + (X - estadoCam.ox) / hondo * F.foco, vy = F.fuga[1] - (Y - estadoCam.oy) / hondo * F.foco;
    return [(vx - ventana[0]) * escala + ancho / 2, (vy - ventana[1]) * escala + alto / 2];
  }

  function avanzar(m){
    meta += m; if(Math.abs(meta - dist) > TRAMO * 2) meta = dist + TRAMO * 2 * Math.sign(meta - dist);
    ultimaEntrada = performance.now(); ayuda.classList.add("ida"); pedir();
  }

  function elegir(cx, cy){
    const r = vista.getBoundingClientRect(), p = aFoto(cx - r.left, cy - r.top);
    let mejor = null, d = 1.12;
    productos.forEach(prod => prod.zonas.forEach(z => {
      const v = Math.hypot((p[0] - z[0]) / z[2], (p[1] - z[1]) / z[3]);
      if(v < d){ d = v; mejor = prod; }
    }));
    return mejor;
  }
  function marcar(p){
    if(p === sobre) return;
    sobre = p;
    vista.classList.toggle("toca", !!p);
    if(p){
      tag.firstElementChild.textContent = p.nombre; tag.lastElementChild.textContent = p.precio; tag.hidden = false;
      if(ultimoBrillo !== p){ ultimoBrillo = p; brilloK = 0; }
    } else tag.hidden = true;
    sucio = true; pedir();
  }

  function colocarMarcas(){
    const ver = estadoCam.mezcla < .02 || estadoCam.mezcla > .98;
    capa.classList.toggle("fundiendo", !ver);
    productos.forEach(p => {
      const z = p.zonas[0], s = aPantalla(z[0], z[1]);
      const hay = !!s && s[0] > 14 && s[0] < ancho - 14 && s[1] > 14 && s[1] < alto - 14;
      p.punto.style.visibility = hay ? "visible" : "hidden";
      if(hay) p.punto.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`;
    });
    if(!sobre) return;
    /* la etiqueta va sobre la zona de la flor que se está señalando */
    let s = null;
    if(puntero && puntero.tipo === "mouse") s = [puntero.x - vista.getBoundingClientRect().left, puntero.y - vista.getBoundingClientRect().top - 26];
    if(!s){ const z = sobre.zonas[0]; s = aPantalla(z[0], z[1] - z[3]) || [ancho / 2, alto / 2]; }
    const w = tag.offsetWidth, h = tag.offsetHeight;
    const x = clamp(s[0], w / 2 + 8, ancho - w / 2 - 8), y = clamp(s[1], h + 10, alto - 10);
    tag.style.transform = `translate(${Math.round(x - w / 2)}px,${Math.round(y - h)}px)`;
  }

  /* ---------- Aire: motas de polvo y pétalos cayendo (lienzo 2D encima) ---------- */
  const ctx = aire.getContext("2d");
  const motas = Array.from({length:70}, () => ({x:Math.random(), y:Math.random(), r:.5 + Math.random() * 1.9, v:.004 + Math.random() * .012, f:Math.random() * 6.28, z:.3 + Math.random()}));
  const petalos = Array.from({length:9}, () => ({x:Math.random(), y:Math.random(), t:3 + Math.random() * 5, v:.022 + Math.random() * .03, f:Math.random() * 6.28, c:["#f3a9bd","#fbe3e8","#d9344f","#ffd9a0"][Math.floor(Math.random() * 4)]}));
  function pintarAire(dt){
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, ancho, alto);
    if(quieto()) return;
    ctx.globalCompositeOperation = "lighter";
    motas.forEach(m => {
      m.y -= m.v * dt * .8; m.x += Math.sin(reloj * .4 + m.f) * dt * .006;
      if(m.y < -.02){ m.y = 1.02; m.x = Math.random(); }
      /* al caminar, las motas se abren desde el centro */
      const e = 1 + ((dist * .22 * m.z) % 1) * .35;
      const x = ((m.x - .5) * e + .5) * ancho, y = ((m.y - .45) * e + .45) * alto;
      const a = .12 + .3 * Math.max(0, Math.sin(reloj * .9 + m.f * 3));
      ctx.fillStyle = `rgba(255,232,190,${(a * .35).toFixed(3)})`; ctx.beginPath(); ctx.arc(x, y, m.r * 2.6, 0, 6.29); ctx.fill();
      ctx.fillStyle = `rgba(255,244,220,${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(x, y, m.r * .8, 0, 6.29); ctx.fill();
    });
    ctx.globalCompositeOperation = "source-over";
    petalos.forEach(p => {
      p.y += p.v * dt; p.x += Math.sin(reloj * .8 + p.f) * dt * .03;
      if(p.y > 1.04){ p.y = -.04; p.x = Math.random(); }
      ctx.save(); ctx.translate(p.x * ancho, p.y * alto); ctx.rotate(reloj * .7 + p.f);
      ctx.scale(1, .35 + .65 * Math.abs(Math.sin(reloj * 1.4 + p.f)));
      ctx.globalAlpha = .78; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.moveTo(-p.t, 0); ctx.quadraticCurveTo(-p.t * .2, -p.t * .85, p.t, 0); ctx.quadraticCurveTo(-p.t * .2, p.t * .85, -p.t, 0); ctx.fill();
      ctx.restore();
    });
  }

  /* ---------- Bucle ---------- */
  function activo(){
    return construido && !fallo && shop.classList.contains("open") && shop.classList.contains("p3d-on") && !document.hidden &&
      !document.querySelector(".page.open, #modal.show, #em.show, #ps.show, #pp2.show, .dj-capa") && location.hash !== "#jardin";
  }
  const seguir = () => { if(!raf) raf = requestAnimationFrame(cuadro); };
  function pedir(){ if(!raf && activo()){ antes = 0; seguir(); } }
  function cuadro(t){
    raf = 0; if(!activo() || !fotoLista) return;
    const dt = antes ? Math.min(.05, (t - antes) / 1000) : .016; antes = t;
    const sinMov = quieto(), k = sinMov ? 1 : 1 - Math.exp(-dt * 3.6);

    /* Si se detiene a mitad del fundido se verían dos fotos: completa hasta el extremo más cercano */
    if(!(puntero && puntero.abajo) && t - ultimaEntrada > 260){
      const m = ((meta % TRAMO) + TRAMO) % TRAMO;
      if(m > FUNDIDO) meta += m > (FUNDIDO + TRAMO) / 2 ? TRAMO - m : FUNDIDO - m;
    }
    const mueve = Math.abs(meta - dist) > .001 || Math.abs(mira.mx - mira.x) > .001 || Math.abs(mira.my - mira.y) > .001;
    if(mueve){ dist += (meta - dist) * k; mira.x += (mira.mx - mira.x) * k; mira.y += (mira.my - mira.y) * k; sucio = true; }

    const objetivo = sobre ? 1 : 0;
    if(Math.abs(objetivo - brilloK) > .004){ brilloK += (objetivo - brilloK) * (sinMov ? 1 : Math.min(1, dt * 10)); sucio = true; }

    /* en reposo, los efectos se dibujan a unos 30 cuadros por segundo */
    if(sucio || (!sinMov && t - ultimo > 31)){
      const paso = ultimo ? Math.min(.05, (t - ultimo) / 1000) : .016; ultimo = t;
      if(!sinMov) reloj += paso;
      calcularCamara();
      if(mueve && puntero && puntero.tipo === "mouse" && !puntero.abajo) marcar(elegir(puntero.x, puntero.y));
      gl.viewport(0, 0, lienzoGL.width, lienzoGL.height);
      gl.uniform2f(U.lienzo, lienzoGL.width, lienzoGL.height);
      gl.uniform1f(U.escala, escala * dpr);
      gl.uniform2f(U.ventana, ventana[0], ventana[1]);
      gl.uniform2f(U.ojo, estadoCam.ox, estadoCam.oy);
      gl.uniform1f(U.avanceA, estadoCam.a);
      gl.uniform1f(U.avanceB, estadoCam.b);
      gl.uniform1f(U.mezcla, estadoCam.mezcla);
      gl.uniform1f(U.tiempo, reloj);
      gl.uniform1f(U.vivo, sinMov ? 0 : 1);
      gl.uniform1f(U.brillo, brilloK);
      const zonas = new Float32Array(NZ * 4);
      if(ultimoBrillo) ultimoBrillo.zonas.slice(0, NZ).forEach((z, i) => zonas.set(z, i * 4));
      gl.uniform4fv(U.zonas, zonas);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      pintarAire(paso);
      colocarMarcas();
      sucio = false;
    }
    if(!sinMov || mueve || sucio) seguir();
    else if(t - ultimaEntrada <= 260) seguir();
  }

  /* ---------- Entradas: rueda, arrastre, toque y teclado ---------- */
  raiz.addEventListener("wheel", e => {
    if(e.ctrlKey) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? alto : 1);
    avanzar(clamp(d * .0035, -.7, .7));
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
        avanzar(-dy * .008);                                  // deslizar hacia arriba avanza
        mira.mx = clamp(mira.mx - dx * .006, -1, 1);
        puntero.vel = puntero.vel * .5 + (-dy / dtm) * .5;
      }
      puntero.x = e.clientX; puntero.y = e.clientY; puntero.t = e.timeStamp;
    } else if(e.pointerType === "mouse"){
      puntero = {tipo:"mouse", abajo:false, x:e.clientX, y:e.clientY};
      const r = vista.getBoundingClientRect();
      if(!quieto()){
        mira.mx = clamp(((e.clientX - r.left) / r.width - .5) * 2, -1, 1);
        mira.my = clamp(((e.clientY - r.top) / r.height - .5) * 2, -1, 1);
      }
      marcar(elegir(e.clientX, e.clientY)); sucio = true; pedir();
    }
  });
  const soltar = e => {
    if(!puntero || !puntero.abajo) return;
    puntero.abajo = false; vista.classList.remove("arrastra"); ultimaEntrada = performance.now();
    if(puntero.arrastre){
      if(!quieto() && e.timeStamp - puntero.t < 90) avanzar(clamp(puntero.vel * 1.6, -2.4, 2.4));   // impulso al soltar
      pedir();
    }
  };
  vista.addEventListener("pointerup", soltar);
  vista.addEventListener("pointercancel", e => { soltar(e); marcar(null); });
  vista.addEventListener("pointerleave", e => {
    if(puntero && puntero.abajo) return;
    if(e.relatedTarget && capa.contains(e.relatedTarget)) return;
    puntero = null; marcar(null);
  });
  /* El detalle se abre con "click" (no con pointerup) para que el toque no cierre la ventana recién abierta */
  vista.addEventListener("click", e => {
    if(!construido || (puntero && puntero.arrastre)) return;
    const p = elegir(e.clientX, e.clientY); if(p) abrir(p);
  });
  vista.addEventListener("keydown", e => {
    const m = {ArrowUp:.65, w:.65, ArrowDown:-.65, s:-.65, PageUp:TRAMO, PageDown:-TRAMO, " ":1.3}[e.key];
    if(m === undefined) return;
    e.preventDefault(); marcar(null); avanzar(m);
  });

  /* ---------- Encendido, apagado y modo lista ---------- */
  function encender(){
    if(fallo) return;
    shop.classList.add("p3d-on"); shop.scrollTop = 0;
    if(!construir()) return;
    carga.hidden = fotoLista; medir();
    if(primera){ primera = false; if(!quieto()){ dist = 0; meta = .45; } }    // unos pasos al entrar, sin llegar al fundido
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
  if(puerta) puerta.addEventListener("click", () => setTimeout(() => { if(!enLista) construir(); }, 60));

  window.DJPasillo = Object.freeze({
    avanzar,
    estado:() => ({listo:construido && fotoLista, fallo, activo:activo(), distancia:+dist.toFixed(2)}),
    /* posición en pantalla de las flores marcadas (útil para pruebas) */
    visibles:() => productos.filter(p => p.punto.style.visibility === "visible").map(p => {
      const r = p.punto.getBoundingClientRect();
      return {nombre:p.nombre, x:Math.round(r.left + r.width / 2), y:Math.round(r.top + r.height / 2)};
    })
  });
  evaluar();                                                   // por si se entró directo con #catalogo
})();
