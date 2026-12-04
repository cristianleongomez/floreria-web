/* ============================================================
   CAJA DE REGALO + RAMOS ETERNOS (capa nueva; no modifica el script original)
   ============================================================ */
(function(){
  "use strict";


  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const DJ = window.DJ || {};
  const SITIO = DJ.SITIO || {nombre:"Floristería D.J", whatsapp:(typeof WHATSAPP !== "undefined" ? WHATSAPP : "573000000000")};
  const priceE = (e, t) => Math.round(TALLAS_E.find(x => x.k === t).p * e.f / 500) * 500;
  const desdeE = e => priceE(e, TALLAS_E[0].k);

  /* ---------- Dibujos ---------- */
  function bq(cols, paper){
    const heads = [[50,31,17],[29,41,14],[71,41,14],[38,19,12.5],[62,19,12.5],[50,52,12]];
    const leaf = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="14" transform="rotate(${r} ${x} ${y})" fill="#3f9a4f" stroke="rgba(0,60,20,.35)" stroke-width="1"/>`;
    let s = leaf(17, 50, -42) + leaf(83, 50, 42) + leaf(26, 28, -25) + leaf(74, 28, 25);
    heads.forEach((h, i) => {
      const c = esc(cols[i % cols.length]), [x, y, r] = h;
      s += `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="rgba(0,0,0,.22)" stroke-width="1"/>` +
           `<circle cx="${x}" cy="${y}" r="${r * .66}" fill="#000" opacity=".13"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="${c}"/>` +
           `<path d="M${x - r * .4} ${y + r * .1}A${r * .42} ${r * .42} 0 1 1 ${x + r * .1} ${y + r * .4}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.2" stroke-linecap="round"/>` +
           `<path d="M${x - r * .75} ${y - r * .3}A${r * .8} ${r * .8} 0 0 1 ${x - r * .2} ${y - r * .75}" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.6" stroke-linecap="round"/></g>`;
    });
    s += `<path d="M50 119L13 56Q50 70 87 56Z" fill="${esc(paper)}" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>` +
         `<path d="M50 119L28 60Q50 72 72 60Z" fill="#fff" opacity=".35"/>` +
         `<path d="M33 88Q50 96 67 88" fill="none" stroke="#e63e55" stroke-width="4.5" stroke-linecap="round"/>` +
         `<circle cx="50" cy="93" r="4.2" fill="#e63e55"/>`;
    return s;
  }
  const heartPath = "M0 36C-52 6-44 -36-18 -36C-8 -36 0 -28 0 -20C0 -28 8 -36 18 -36C44 -36 52 6 0 36Z";
  function ico(i, s){            // devuelve elementos SVG centrados en (0,0), de tamaño s
    const h = s / 2;
    if(i.t === "e") return `<text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-size="${(s * .86).toFixed(1)}">${esc(i.v)}</text>`;
    if(i.t === "p") return `<svg x="${-h}" y="${-h}" width="${s}" height="${s}" viewBox="0 0 100 100" style="color:${esc(i.c)};--acc:${esc(i.acc)}"><use href="#pl-${esc(i.tipo)}" width="100" height="100"/></svg>`;
    if(i.t === "v") return `<svg x="${-h}" y="${-h}" width="${s}" height="${s}" viewBox="${i.cx - i.r} ${i.cy - i.r} ${i.r * 2} ${i.r * 2}" preserveAspectRatio="xMidYMid slice"><use href="#vimg${i.s || ""}"/></svg>`;
    if(i.t === "b") return `<svg x="${-h}" y="${-h}" width="${s}" height="${s}" viewBox="0 0 100 120">${bq(i.cols, i.paper)}</svg>`;
    return `<svg x="${-h}" y="${-h}" width="${s}" height="${s}" viewBox="-50 -50 100 100"><path d="${heartPath}" fill="#7a3f1d" stroke="rgba(0,0,0,.35)" stroke-width="2.5"/><path d="M-30 -16C-27 -26-18 -29-11 -26" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="4" stroke-linecap="round"/><path d="M-24 -26L24 20" stroke="#f3c14a" stroke-width="7" stroke-linecap="round" opacity=".95"/><circle cx="0" cy="-1" r="6" fill="#e63e55"/></svg>`;
  }
  const icoSVG = (i, cls) => `<svg viewBox="-50 -50 100 100" ${cls ? `class="${cls}"` : ""} aria-hidden="true">${ico(i, 96)}</svg>`;

  /* ---------- Estado de la caja (se guarda en este navegador) ---------- */
  const KEY = "floristeria_regalo_v1";
  let items = [];
  try { const r = JSON.parse(localStorage.getItem(KEY) || "[]"); if(Array.isArray(r)) items = r.filter(x => x && x.id && x.ico && +x.q > 0 && +x.p >= 0); } catch(e){}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch(e){} };
  const count = () => items.reduce((a, i) => a + i.q, 0);
  const total = () => items.reduce((a, i) => a + i.q * i.p, 0);

  /* ---------- Botón "Mi caja" en la barra ---------- */
  const nav = q("#nav");
  const giftSVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="2" fill="#d94f7a"/><rect x="2" y="6" width="20" height="5" rx="1.5" fill="#f48fb1"/><rect x="10.5" y="6" width="3" height="15" fill="#fff6e8"/><path d="M12 6C9 1.5 5 3.5 7.5 6M12 6C15 1.5 19 3.5 16.5 6" fill="none" stroke="#fff6e8" stroke-width="1.8" stroke-linecap="round"/></svg>`;
  nav.insertAdjacentHTML("beforeend", `<a id="giftBtn" href="#contacto" data-r="contacto" aria-label="Mi caja de regalo">${giftSVG}<span>Mi caja</span><b id="giftCount" data-n="0">0</b></a>`);
  nav.appendChild(q("#burger"));            // el botón de menú queda al final
  const giftBtn = q("#giftBtn"), giftCount = q("#giftCount");

  /* ---------- Aviso al agregar ---------- */
  document.body.insertAdjacentHTML("beforeend", `<div id="gtoast" role="status" aria-live="polite"><svg class="gt-ico" viewBox="-50 -50 100 100" aria-hidden="true"></svg><span class="gt-txt"><b></b><small>Agregado a tu caja de regalo 🎁</small></span><a href="#contacto" data-r="contacto">Ver mi caja</a></div>`);
  const toastEl = q("#gtoast"); let toastT = 0;
  function toast(it){
    q(".gt-ico", toastEl).innerHTML = ico(it.ico, 90);
    q(".gt-txt b", toastEl).textContent = it.n + (it.d ? " · " + it.d : "");
    toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 3800);
  }
  toastEl.addEventListener("click", e => { if(e.target.closest("a")) toastEl.classList.remove("show"); });

  /* ---------- Dibujo de la caja ---------- */
  function boxSVG(){
    const pos = [[180,64,66,0],[126,76,58,-12],[234,76,58,12],[90,94,48,-20],[270,94,48,20]];
    const peek = items.slice(0, 5).map((it, k) => {
      const [x, y, s, r] = pos[k];
      return `<g transform="translate(${x} ${y}) rotate(${r})"><g class="pk p${k + 1}">${ico(it.ico, s)}</g></g>`;
    }).join("");
    const more = items.length > 5 ? `<g transform="translate(290 54)"><circle r="17" fill="#d94f7a" stroke="#fff" stroke-width="3"/><text text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">+${items.length - 5}</text></g>` : "";
    return `<svg class="gbsvg" viewBox="0 0 360 260" role="img" aria-label="Caja de regalo con ${count()} artículos">
      <defs>
        <linearGradient id="gbBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9a8c6"/><stop offset="1" stop-color="#d94f7a"/></linearGradient>
        <linearGradient id="gbRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd6e6"/><stop offset="1" stop-color="#f48fb1"/></linearGradient>
        <linearGradient id="gbRib" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e8a317"/><stop offset=".5" stop-color="#ffe08a"/><stop offset="1" stop-color="#e8a317"/></linearGradient>
        <pattern id="gbDots" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M11 7C8 3 4 5 6 9C8 12 11 14 11 14C11 14 14 12 16 9C18 5 14 3 11 7Z" fill="#fff" opacity=".16"/></pattern>
      </defs>
      <ellipse cx="180" cy="246" rx="132" ry="10" fill="rgba(80,20,40,.2)"/>
      <path d="M78 130Q96 80 126 112Q150 72 180 110Q210 70 234 112Q264 82 282 130Z" fill="#fff4f8"/>
      <path d="M92 130Q118 98 150 122Q180 92 210 122Q242 98 268 130Z" fill="#ffd0e1"/>
      ${peek}${more}
      <rect x="66" y="124" width="228" height="114" rx="12" fill="url(#gbBody)"/>
      <rect x="66" y="124" width="228" height="114" rx="12" fill="url(#gbDots)"/>
      <rect x="66" y="124" width="228" height="114" rx="12" fill="none" stroke="rgba(120,30,60,.28)"/>
      <rect x="56" y="108" width="248" height="32" rx="10" fill="url(#gbRim)" stroke="rgba(120,30,60,.28)"/>
      <rect x="167" y="108" width="26" height="130" fill="url(#gbRib)"/><rect x="167" y="108" width="26" height="130" fill="none" stroke="rgba(150,90,0,.3)"/>
      <g transform="translate(180 112)">
        <path d="M0 0C-44 -42-70 -6-32 10C-14 16-4 8 0 0Z" fill="url(#gbRib)" stroke="rgba(150,90,0,.4)"/>
        <path d="M0 0C44 -42 70 -6 32 10C14 16 4 8 0 0Z" fill="url(#gbRib)" stroke="rgba(150,90,0,.4)"/>
        <path d="M-6 6L-30 46L-14 42L-2 16Z" fill="url(#gbRib)" stroke="rgba(150,90,0,.4)"/><path d="M6 6L30 46L14 42L2 16Z" fill="url(#gbRib)" stroke="rgba(150,90,0,.4)"/>
        <circle r="10" fill="#f6c85a" stroke="rgba(150,90,0,.45)"/>
      </g>
      <g fill="#ffd978"><path class="sp" d="M40 70l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path class="sp s2" d="M320 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path class="sp s3" d="M318 150l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path class="sp s2" d="M30 160l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g>
    </svg>`;
  }

  /* ---------- Pintar todo ---------- */
  const listEl = q("#gb-list");
  function pintar(){
    const n = count();
    giftCount.textContent = n > 99 ? "99+" : n; giftCount.dataset.n = n;
    giftBtn.setAttribute("aria-label", "Mi caja de regalo (" + n + (n === 1 ? " artículo)" : " artículos)"));
    if(!listEl) return;
    q("#gb-art").innerHTML = boxSVG();
    q("#gb-n").textContent = n ? n + (n === 1 ? " artículo" : " artículos") : "";
    q("#gb-empty").style.display = n ? "none" : "";
    q("#gb-total").textContent = money(total());
    q("#gb-clear").style.display = n ? "" : "none";
    listEl.innerHTML = items.map(it => `<li data-id="${esc(it.id)}"><span class="gi">${icoSVG(it.ico)}</span>
      <span class="gt"><b>${esc(it.n)}</b><small>${esc(it.d || "")}</small></span>
      <span class="gq"><button type="button" data-a="menos" aria-label="Quitar uno">−</button><span>${it.q}</span><button type="button" data-a="mas" aria-label="Agregar uno">+</button></span>
      <span class="gp">${money(it.q * it.p)}</span><button class="gx" type="button" data-a="quitar" aria-label="Quitar de la caja">✕</button></li>`).join("");
  }
  function animar(){
    giftBtn.classList.remove("pop"); void giftBtn.offsetWidth; giftBtn.classList.add("pop");
    const b = q("#gbox"); if(b){ b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
  }
  function add(it){
    const f = items.find(x => x.id === it.id);
    if(f) f.q++; else items.push({id:it.id, n:it.n, d:it.d || "", p:it.p, ico:it.ico, q:1, ...(it.tj ? {tj:it.tj} : {})});   // tj = datos de una tarjeta (la imprime el administrador)
    persist(); pintar(); animar(); toast(it);
  }
  window.Regalo = {add, items:() => items.slice(), abrir:() => { location.hash = "#contacto"; }};

  listEl.addEventListener("click", e => {
    const b = e.target.closest("button[data-a]"); if(!b) return;
    const id = b.closest("li").dataset.id, it = items.find(x => x.id === id); if(!it) return;
    if(b.dataset.a === "mas") it.q++;
    else if(b.dataset.a === "menos") it.q = Math.max(0, it.q - 1);
    else it.q = 0;
    items = items.filter(x => x.q > 0); persist(); pintar();
  });
  q("#gb-clear").addEventListener("click", () => { items = []; persist(); pintar(); q("#rg-ok").classList.remove("show"); });

  /* Detalles extra */
  q("#gb-extras").innerHTML = EXTRAS.map((x, i) => `<button class="xcard" type="button" data-x="${i}">${icoSVG(x.ico)}<b>${esc(x.n)}</b><small>${esc(x.d)}</small><i>${money(x.p)}</i><em>+ Agregar</em></button>`).join("");
  q("#gb-extras").addEventListener("click", e => {
    const b = e.target.closest(".xcard"); if(!b) return;
    const x = EXTRAS[+b.dataset.x]; add({id:x.id, n:x.n, d:x.d, p:x.p, ico:x.ico});
  });

  /* Seguir eligiendo: vuelve a la tienda y abre la puerta o la ventana */
  q(".seguir").addEventListener("click", e => {
    const b = e.target.closest("button[data-go]"); if(!b) return;
    const tiendaAbierta = !!q("#shop.open");
    location.hash = "#inicio";
    setTimeout(() => { const t = b.dataset.go === "peluches" ? q("#wz") : b.dataset.go === "detalles" ? q("#wz2") : q("#door"); if(t) t.click(); }, tiendaAbierta ? 1100 : 700);
  });

  /* ---------- Formulario de entrega ---------- */
  const form = q("#giftForm"), errEl = q("#rg-err"), okEl = q("#rg-ok");
  const dirW = q("#rg-dirw");
  const hoy = new Date(); hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
  q("#rg-f").min = hoy.toISOString().slice(0, 10);
  form.addEventListener("change", e => { if(e.target.name === "entrega") dirW.style.display = e.target.value === "domicilio" ? "" : "none"; });
  const fechaBonita = v => { if(!v) return "Por confirmar"; const [y, m, d] = v.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("es-CO", {weekday:"long", day:"numeric", month:"long"}); };
  const error = m => { errEl.textContent = m; errEl.classList.add("show"); };

  form.addEventListener("submit", e => {
    e.preventDefault(); errEl.classList.remove("show"); okEl.classList.remove("show");
    const f = new FormData(form), nombre = String(f.get("nombre")).trim(), tel = String(f.get("tel")).trim();
    const dom = f.get("entrega") === "domicilio", dir = String(f.get("dir")).trim();
    if(!items.length){ error("Tu caja está vacía. Agrega al menos un detalle para armar tu regalo."); const b = q("#gbox"); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); b.scrollIntoView({behavior:"smooth", block:"center"}); return; }
    if(!nombre){ error("Escribe tu nombre para poder avisarte."); q("#rg-n").focus(); return; }
    if(!tel){ error("Escribe tu teléfono para confirmar el pedido."); q("#rg-t").focus(); return; }
    if(dom && !dir){ error("Escribe la dirección de entrega, o elige recoger en tienda."); q("#rg-d").focus(); return; }

    const lineas = items.map(i => `• ${i.q} × ${i.n}${i.d ? " (" + i.d + ")" : ""} — ${money(i.q * i.p)}`).join("\n");
    const para = String(f.get("para")).trim(), notas = String(f.get("notas")).trim();
    const tarjetas = items.filter(i => i.tj).map(i => ({...i.tj, q:i.q}));
    const texto =
`🎁 *Pedido de regalo — ${SITIO.nombre}*
De: ${nombre} (${tel})${para ? "\nPara: " + para : ""}
Entrega: ${fechaBonita(String(f.get("fecha")))} · ${f.get("hora")}
${dom ? "A domicilio: " + dir : "Recoger en tienda"}
${tarjetas.length ? "\n" + tarjetas.map(t => `Tarjeta${t.q > 1 ? " (×" + t.q + ")" : ""}: “${t.dedicatoria}”${t.de ? " — " + t.de : ""}`).join("\n") + "\n" : ""}
*Mi caja de regalo*
${lineas}
*Total estimado: ${money(total())}*${notas ? "\nNotas: " + notas : ""}`;

    // Guardar el pedido en el panel de administración
    if(DJ.db){
      const db = DJ.db(), n = count();
      db.config = db.config || {}; db.config.seq = Math.max(db.config.seq || 0, ...db.pedidos.map(p => p.num || 0), 0) + 1;
      db.pedidos.unshift({id:DJ.uid(), num:db.config.seq, cliente:nombre, tel, producto:`Caja de regalo (${n} ${n === 1 ? "artículo" : "artículos"})`, cant:1, total:total(), entrega:String(f.get("fecha")), hora:String(f.get("hora")), tipoEntrega:dom ? "domicilio" : "tienda", dir:dom ? dir : "", para, tarjetas, notas, items:items.map(i => ({n:i.n, d:i.d || "", q:i.q, p:i.p})), estado:"Pendiente", creado:Date.now(), origen:"web"});
      db.mensajes.unshift({id:DJ.uid(), nombre, telefono:tel, correo:"", asunto:"Caja de regalo", texto, ts:Date.now(), leido:false});
      DJ.save();
    }
    const url = "https://wa.me/" + SITIO.whatsapp + "?text=" + encodeURIComponent(texto);
    window.open(url, "_blank", "noopener");
    okEl.innerHTML = `¡Listo, ${esc(nombre)}! Registramos tu regalo y abrimos WhatsApp para que nos envíes el pedido. Si no se abrió, <a href="${esc(url)}" target="_blank" rel="noopener">toca aquí</a>.<button type="button" id="rg-nuevo">Armar otro regalo (vaciar la caja)</button>`;
    okEl.classList.add("show");
    q("#rg-nuevo").addEventListener("click", () => { items = []; persist(); pintar(); form.reset(); dirW.style.display = ""; okEl.classList.remove("show"); });
  });

  /* ---------- Botón en la ventana de detalle de flores (código original intacto) ---------- */
  const modalCard = q("#modal .card");
  if(modalCard){
    q("#m-wa").insertAdjacentHTML("afterend", `<button type="button" id="m-gift">🎁 Agregar a mi caja</button>`);
    q("#m-gift").addEventListener("click", () => {
      const nombre = q("#m-name").textContent.trim();
      let flor = null; try { CATALOGO.forEach(s => s.flores.forEach(f => { if(f.n === nombre) flor = f; })); } catch(e){}
      if(!flor) return;
      add({id:"f-" + flor.n, n:flor.n, d:"Flores frescas", p:flor.p, ico:{t:"e", v:flor.e}});
      q("#m-close").click();
    });
  }

  /* ---------- Ramos eternos: estante dentro de la tienda + ficha ---------- */
  const shelves = q("#shelves");
  if(shelves){
    shelves.insertAdjacentHTML("afterbegin", `<section class="shelf eterno" aria-label="Ramos eternos hechos a mano"><h3>Ramos eternos <span class="etag">♾ Hechos a mano · no se marchitan</span></h3><div class="items">` +
      ETERNOS.map((e, i) => `<button class="eitem" type="button" data-e="${i}" style="--i:${i}"><span class="epot"><svg viewBox="0 0 100 120" aria-hidden="true">${bq(e.cols, e.paper)}</svg></span><b>${esc(e.n.replace("Ramo eterno ", "Eterno "))}</b><small>desde ${money(desdeE(e))}</small></button>`).join("") +
      `</div></section>`);
  }
  document.body.insertAdjacentHTML("beforeend", `<div id="em" role="dialog" aria-modal="true" aria-label="Ramo eterno"><div class="ecard">
    <button class="ex" type="button" data-a="x" aria-label="Cerrar">✕</button>
    <div class="e-art" id="e-art"></div><span class="e-tag">♾ Hecho a mano · Eterno</span>
    <h4 id="e-n"></h4><p class="ed" id="e-d"></p>
    <div class="e-h">Elige el tamaño</div><div class="chips" id="e-chips"></div>
    <div class="e-price" id="e-p"></div>
    <div class="e-h">Características</div>
    <ul class="e-feat"><li><span>Duración</span><span>${DUR}</span></li><li><span>Hecho</span><span>A mano, flor por flor</span></li><li><span>Cuidado</span><span>${CUID}</span></li><li><span>A tu gusto</span><span>Colores, tamaño y tarjeta personalizados</span></li></ul>
    <div class="e-act"><button class="btn" type="button" id="e-add">🎁 Agregar a mi caja</button><a class="btn wa" id="e-wa" target="_blank" rel="noopener" href="#">Pedir por WhatsApp</a></div>
    <p class="e-note">Nombres, tamaños y precios son de ejemplo y se editan en <code>ETERNOS</code> y <code>TALLAS_E</code>.</p></div></div>`);
  const em = q("#em"); let ei = 0, et = TALLAS_E[1].k;
  function pintarE(){
    const e = ETERNOS[ei], t = TALLAS_E.find(x => x.k === et), p = priceE(e, et);
    q("#e-art").style.background = `radial-gradient(circle at 50% 40%,#fff,${e.cols[0]}33)`;
    q("#e-art").innerHTML = `<svg viewBox="0 0 100 120" aria-hidden="true">${bq(e.cols, e.paper)}</svg>`;
    q("#e-n").textContent = e.n; q("#e-d").textContent = e.d;
    q("#e-chips").innerHTML = TALLAS_E.map(x => `<button class="chip" type="button" data-t="${x.k}" aria-pressed="${x.k === et}">${x.k}<small>${x.d}</small></button>`).join("");
    q("#e-p").innerHTML = `${money(p)}<small>Tamaño ${t.k} · ${t.d}</small>`;
    q("#e-wa").href = "https://wa.me/" + SITIO.whatsapp + "?text=" + encodeURIComponent(`Hola, quiero el "${e.n}" tamaño ${t.k} (${t.d}) por ${money(p)}. ¿Lo tienen disponible o lo hacen por encargo?`);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest(".eitem"); if(!b) return;
    ei = +b.dataset.e; et = TALLAS_E[1].k; pintarE(); em.classList.add("show");
  });
  em.addEventListener("click", e => {
    if(e.target === em || e.target.closest("[data-a=x]")) { em.classList.remove("show"); return; }
    const c = e.target.closest(".chip"); if(c){ et = c.dataset.t; pintarE(); return; }
    if(e.target.closest("#e-add")){
      const en = ETERNOS[ei], t = TALLAS_E.find(x => x.k === et);
      add({id:"e-" + en.id + "-" + et, n:en.n, d:`${t.k} · ${t.d}`, p:priceE(en, et), ico:{t:"b", cols:en.cols, paper:en.paper}});
      em.classList.remove("show");
    }
  });
  document.addEventListener("keydown", e => { if(e.key === "Escape") em.classList.remove("show"); });
  document.addEventListener("click", e => { if(e.target.closest("#nav a[data-r]")) em.classList.remove("show"); }, true);

  /* ---------- Panel de administración: que conozca los productos nuevos ---------- */
  if(DJ.db){
    const db = DJ.db(); let cambio = false;
    const asegurar = (nombre, categoria, precio, emoji) => { if(!db.productos.some(p => p.nombre === nombre)){ db.productos.push({id:DJ.uid(), nombre, categoria, precio, emoji}); cambio = true; } };
    ETERNOS.forEach(e => asegurar(e.n, "Ramos eternos", desdeE(e), "♾️"));
    EXTRAS.forEach(x => asegurar(x.n + " · " + x.d, "Detalles extra", x.p, x.ico.v || "🍫"));
    if(cambio) DJ.save();
  }

  // al cambiar de sección, el panel de peluches no debe quedarse encima
  window.addEventListener("hashchange", () => { if(location.hash !== "#inicio" && location.hash !== ""){ const pp = q("#pp"); if(pp) pp.classList.remove("show"); } });
  pintar();
})();
