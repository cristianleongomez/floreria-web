/* ============================================================
   DJLayout · layout compartido de todas las interfaces
   Amplía la cabecera fija #nav (no la reemplaza): píldoras de navegación,
   búsqueda, distintivo DJ y una barra contextual que cambia según la vista.
   Es el último script: necesita el menú y los botones que otros inyectan.
   ============================================================ */
(function(){
  "use strict";
  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const ico = window.DJIconos, nav = q("#nav"), menu = q("#menu");
  if(!nav || !menu || !ico) return;
  const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const adminAbierto = () => { try { return sessionStorage.getItem("adm_ok2") === "1"; } catch(e){ return window.__adm2 === 1; } };

  /* ---------- Menú en píldoras ---------- */
  const ENLACES = [
    ["inicio","Inicio","casa"], ["catalogo","Catálogo","tienda"], ["jardin","Flores en vivo","flor"], ["promos","Promos","etiqueta"],
    ["tarjetas","Tarjetas","carta"], ["quienes","Nosotros","corazon"], ["historia","Historia","libro"], ["admin","Panel","panel"]
  ];
  ENLACES.forEach(([r, texto, icono]) => {
    let a = q(`a[data-r="${r}"]`, menu);
    if(!a){ a = document.createElement("a"); a.href = "#" + r; a.dataset.r = r; }
    const extra = q("#promo-badge", a);                      // el contador de promos se conserva
    a.innerHTML = ico(icono) + `<span class="dj-t">${esc(texto)}</span>`;
    if(extra) a.appendChild(extra);
    menu.appendChild(a);                                     // quedan en el orden de ENLACES
  });
  menu.insertAdjacentHTML("afterbegin", `<span id="dj-pill" aria-hidden="true"></span>`);
  const pill = q("#dj-pill");
  function moverPill(){
    const a = q('a[aria-current="page"]', menu);
    if(!a || !a.offsetWidth){ pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.width = a.offsetWidth + "px"; pill.style.height = a.offsetHeight + "px";
    pill.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`;
  }

  /* ---------- Búsqueda y distintivo DJ ---------- */
  const burger = q("#burger");
  burger.insertAdjacentHTML("beforebegin", `
    <button id="dj-buscar" type="button" aria-label="Buscar en la floristería" aria-haspopup="dialog">${ico("lupa")}<span>Buscar…</span><kbd>Ctrl K</kbd></button>`);
  const gift = q("#giftBtn");
  if(gift) nav.insertBefore(gift, burger);
  burger.insertAdjacentHTML("beforebegin", `<a id="dj-yo" href="#admin" data-r="admin" aria-label="Panel de Floristería D.J" title="Panel de la tienda">DJ</a>`);
  nav.insertAdjacentHTML("beforeend", `<div id="dj-sub"><div class="dj-ctx" aria-live="polite"></div><div class="dj-acc"></div></div>`);
  const sub = q("#dj-sub"), ctx = q(".dj-ctx", sub), acc = q(".dj-acc", sub);

  /* ---------- Acciones compartidas ---------- */
  const ir = r => { if((location.hash || "#inicio") !== "#" + r) location.hash = "#" + r; };
  /* Las ventanas de peluches y regalos están en la fachada: primero se vuelve a ella */
  function enFachada(selector){
    const adentro = !!q("#shop.open"), otra = !!location.hash && location.hash !== "#inicio";
    if(otra) location.hash = "#inicio"; else if(adentro) q("#exit").click();
    setTimeout(() => { const b = q(selector); if(b) b.click(); }, adentro ? 800 : otra ? 150 : 0);
  }
  function enPanel(tab, preparar){
    if(vista() !== "panel" || !window.AdminDJ) return false;
    AdminDJ.irTab(tab); preparar(); return true;
  }
  function enfocar(el){ if(!el) return; el.scrollIntoView({block:"center", behavior:sinMovimiento() ? "auto" : "smooth"}); el.focus({preventScroll:true}); }
  function nuevoPedido(){
    if(!enPanel("pedidos", () => { const f = q("#f-ped"); if(f){ f.closest("details").open = true; enfocar(q('[name="cliente"]', f)); } })) ir("tarjetas");
  }
  function nuevoArreglo(){
    if(!enPanel("inventario", () => enfocar(q('#f-inv [name="nombre"]')))) ir("tarjetas");
  }
  const clic = sel => () => { const b = q(sel); if(b) b.click(); };

  /* ---------- Barra contextual ---------- */
  const A = (texto, icono, run, principal) => ({texto, icono, run, principal});
  const pedido = A("Nuevo pedido", "mas", nuevoPedido, true);
  const catalogo = A("Ver catálogo", "tienda", () => ir("catalogo"));
  const miCaja = A("Mi caja", "caja", () => ir("contacto"));
  const VISTAS = {
    inicio:  {icono:"casa", titulo:"La fachada", nota:"Toca la puerta o una vitrina", acciones:[A("Entrar a la tienda","puerta",() => ir("catalogo")), A("Peluches","corazon",clic("#wz")), A("Regalos","caja",clic("#wz2"))]},
    catalogo:{icono:"tienda", titulo:"Catálogo y ramos", nota:"Flores frescas y ramos eternos", acciones:[A("Salir a la calle","volver",clic("#exit")), A("Peluches","corazon",() => enFachada("#wz")), A("Regalos","caja",() => enFachada("#wz2"))]},
    pasarela:{icono:"corazon", titulo:"Pasarela de peluches", nota:"Gira, elige talla y agrégalo", acciones:[catalogo, miCaja]},
    regalos: {icono:"caja", titulo:"Globos, tazas y cajas", nota:"Detalles de la vitrina", acciones:[catalogo, miCaja]},
    jardin:  {icono:"flor", titulo:"Flores en vivo", nota:"Desplázate para verlas abrir", acciones:[catalogo, miCaja]},
    promos:  {icono:"etiqueta", titulo:"Promos de temporada", nota:"Unidades limitadas", acciones:[A("Gestionar promos","ajustes",clic('[data-promo="gestionar"]')), catalogo]},
    tarjetas:{icono:"carta", titulo:"Tarjetas y pedidos", nota:"Diseña tu tarjeta", acciones:[catalogo, miCaja]},
    contacto:{icono:"caja", titulo:"Mi caja y contacto", nota:"Arma tu regalo", acciones:[catalogo, A("Diseñar tarjeta","carta",() => ir("tarjetas"))]},
    quienes: {icono:"corazon", titulo:"Quiénes somos", nota:"Nuestro taller floral", acciones:[catalogo]},
    historia:{icono:"libro", titulo:"Nuestra historia", nota:"De la esquina a tus momentos", acciones:[catalogo]},
    acceso:  {icono:"panel", titulo:"Acceso al panel", nota:"Solo para la tienda", acciones:[catalogo]},
    panel:   {icono:"panel", titulo:"Panel de la tienda", nota:"", acciones:[
      A("Resumen","panel",() => window.AdminDJ && AdminDJ.irTab("resumen")),
      A("Clientes","usuarios",() => window.AdminDJ && AdminDJ.irTab("pedidos")),
      A("Nuevo arreglo","flor",nuevoArreglo), pedido]}
  };
  const NOMBRE_TAB = {resumen:"Resumen", pedidos:"Pedidos y clientes", inventario:"Inventario", frescura:"Frescura y stock", promos:"Promos flash", galeria:"Galería", mensajes:"Mensajes", config:"Configuración"};

  function vista(){
    if(q("#ps.show")) return "pasarela";
    if(q("#pp2.show")) return "regalos";
    if(location.hash === "#jardin") return "jardin";
    const p = q(".page.open");
    if(p){ const r = p.id.replace("pg-", ""); return r === "admin" ? (q("#adm.show") ? "panel" : "acceso") : r; }
    return q("#shop.open") ? "catalogo" : "inicio";
  }
  const RUTA_MENU = {pasarela:"catalogo", regalos:"catalogo", acceso:"admin", panel:"admin"};
  let ultima = "";
  function pintar(){
    const v = vista(), tab = v === "panel" ? q('#tabs [aria-selected="true"]') : null;
    const firma = v + (tab ? tab.dataset.t : "");
    const activa = RUTA_MENU[v] || v;
    qa("a", menu).forEach(a => {
      const si = a.dataset.r === activa, ya = a.getAttribute("aria-current") === "page";
      if(si && !ya) a.setAttribute("aria-current", "page"); else if(!si && ya) a.removeAttribute("aria-current");
    });
    if(gift) gift.classList.toggle("act", v === "contacto");
    moverPill();
    if(firma === ultima) return;
    ultima = firma; document.body.dataset.vista = v;
    const c = VISTAS[v] || VISTAS.inicio;
    const nota = tab ? NOMBRE_TAB[tab.dataset.t] : c.nota;
    ctx.innerHTML = `<span class="dj-ctx-ico">${ico(c.icono)}</span><b>${esc(c.titulo)}</b><small>${esc(nota)}</small>`;
    acc.innerHTML = c.acciones.map((x, i) => `<button type="button" class="dj-accion${x.principal ? " principal" : ""}" data-i="${i}" style="--i:${i}">${ico(x.icono)}<span>${esc(x.texto)}</span></button>`).join("");
    acc.scrollLeft = 0;
  }
  let pendiente = 0;
  const refrescar = () => { if(!pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; pintar(); }); };
  acc.addEventListener("click", e => {
    const b = e.target.closest("[data-i]"); if(!b) return;
    const c = VISTAS[vista()] || VISTAS.inicio, x = c.acciones[+b.dataset.i];
    if(nav.classList.contains("open")) burger.click();
    if(x) x.run();
  });
  const vigia = new MutationObserver(refrescar);
  qa("#shop, .page, #adm, #ps, #pp2, #jar").forEach(el => vigia.observe(el, {attributes:true, attributeFilter:["class"]}));
  vigia.observe(menu, {subtree:true, attributes:true, attributeFilter:["aria-current"]});
  const tabs = q("#tabs");
  if(tabs) vigia.observe(tabs, {subtree:true, attributes:true, attributeFilter:["aria-selected"]});
  addEventListener("hashchange", refrescar);
  addEventListener("resize", moverPill);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(moverPill);
  if(window.ResizeObserver) new ResizeObserver(moverPill).observe(menu);

  /* Botones del tablero del panel */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-dj]"); if(!b) return;
    if(b.dataset.dj === "pedido") nuevoPedido(); else if(b.dataset.dj === "arreglo") nuevoArreglo();
  });

  /* ---------- Búsqueda global ---------- */
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function indice(){
    const L = [];
    const meter = (grupo, titulo, nota, icono, run, claves) => L.push({grupo, titulo, nota, icono, run, txt:norm([titulo, nota, grupo, claves].join(" "))});
    [["inicio","Inicio","La fachada"],["catalogo","Catálogo","Flores y ramos eternos"],["jardin","Flores en vivo","Ramos del jardín"],["promos","Promos","Combos de temporada"],["tarjetas","Tarjetas y pedidos","Pedir por WhatsApp"],["contacto","Mi caja y contacto","Dirección, horario y teléfono"],["quienes","Quiénes somos","Nosotros"],["historia","Historia","Cómo empezamos"],["admin","Panel","Administración"]]
      .forEach(s => meter("Secciones", s[1], s[2], "flecha", () => ir(s[0])));
    /* En la tienda se abre la ficha del producto pulsando su botón del estante */
    const enTienda = sel => () => { ir("catalogo"); setTimeout(() => { const b = q(sel); if(b) b.click(); }, 250); };
    CATALOGO.forEach(s => s.flores.forEach(f => meter("Flores", f.n, money(f.p), "flor", enTienda(`.item[data-n="${CSS.escape(f.n)}"]`), s.estante)));
    ETERNOS.forEach((e, i) => meter("Ramos eternos", e.n, "Hecho a mano", "flor", enTienda(`.eitem[data-e="${i}"]`)));
    RAMOS.forEach(r => meter("Flores en vivo", r.n, money(r.p), "flor", () => ir("jardin")));
    PELUCHES.forEach((p, i) => meter("Peluches", p.n, p.colores, "corazon", () => { if(window.PelucheSolo) PelucheSolo.abrir(i); }, "peluche"));
    PRODUCTOS_VITRINA.forEach(p => meter("Regalos", p.n, money(p.p), "caja", () => enFachada("#wz2"), p.c));
    /* Pedidos y clientes: solo con la sesión del panel abierta */
    if(adminAbierto() && window.DJ){
      DJ.db().pedidos.forEach(p => meter("Pedidos y clientes", p.cliente, `Pedido #${p.num} · ${p.estado}`, "usuarios",
        () => { ir("admin"); setTimeout(() => window.AdminDJ && AdminDJ.irTab("pedidos"), 120); }, [p.tel, p.producto, p.num].join(" ")));
    }
    return L;
  }

  let capa = null, foco = null;
  function cerrarBusqueda(devolver){
    if(!capa) return;
    capa.remove(); capa = null;
    if(devolver !== false && foco && foco.isConnected) foco.focus();
  }
  function abrirBusqueda(){
    if(capa) return;
    foco = document.activeElement;
    if(nav.classList.contains("open")) burger.click();
    const datos = indice(); let lista = [], sel = 0;
    capa = document.createElement("div"); capa.className = "dj-capa";
    capa.innerHTML = `<div class="dj-busca" role="dialog" aria-modal="true" aria-label="Buscar">
      <div class="dj-busca-top">${ico("lupa")}<input type="search" id="dj-q" placeholder="Flores, ramos, peluches, secciones…" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="dj-res" aria-label="Buscar"><button type="button" data-cerrar>Esc</button></div>
      <ul id="dj-res" role="listbox" aria-label="Resultados"></ul></div>`;
    document.body.appendChild(capa);
    const input = q("#dj-q", capa), res = q("#dj-res", capa);
    function marcar(){
      qa('[role="option"]', res).forEach((li, i) => li.setAttribute("aria-selected", i === sel));
      const li = q('[aria-selected="true"]', res);
      if(li){ input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({block:"nearest"}); } else input.removeAttribute("aria-activedescendant");
    }
    function filtrar(){
      const partes = norm(input.value).split(/\s+/).filter(Boolean);
      lista = (partes.length ? datos.filter(d => partes.every(p => d.txt.includes(p))) : datos.filter(d => d.grupo === "Secciones")).slice(0, 30);
      sel = 0;
      res.innerHTML = lista.length ? lista.map((d, i) => `<li role="option" id="dj-op${i}" data-i="${i}">${ico(d.icono)}<span><b>${esc(d.titulo)}</b><small>${esc(d.nota)}</small></span><em>${esc(d.grupo)}</em></li>`).join("") : `<li class="dj-nada">No encontramos nada con “${esc(input.value)}”.</li>`;
      marcar();
    }
    function usar(i){ const d = lista[i]; if(!d) return; cerrarBusqueda(false); d.run(); }
    input.addEventListener("input", filtrar);
    capa.addEventListener("click", e => {
      if(e.target === capa || e.target.closest("[data-cerrar]")) return cerrarBusqueda();
      const li = e.target.closest("[data-i]"); if(li) usar(+li.dataset.i);
    });
    capa.addEventListener("keydown", e => {
      if(e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); if(lista.length){ sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + lista.length) % lista.length; marcar(); } }
      else if(e.key === "Enter" && e.target === input){ e.preventDefault(); usar(sel); }
      else if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); cerrarBusqueda(); }
      else if(e.key === "Tab"){ e.preventDefault(); (document.activeElement === input ? q("[data-cerrar]", capa) : input).focus(); }
    });
    filtrar(); input.focus();
  }
  q("#dj-buscar").addEventListener("click", abrirBusqueda);
  document.addEventListener("keydown", e => {
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"){ e.preventDefault(); abrirBusqueda(); }
  });
  addEventListener("hashchange", () => cerrarBusqueda(false));

  /* ---------- Micro-animación: las tarjetas entran al aparecer en pantalla ---------- */
  if(window.IntersectionObserver && Element.prototype.animate){
    const SEL = ".card2,.stat,.cbox,.dj-kpi,.q-card,.promo,.timeline .box,.band";
    const entra = new IntersectionObserver(es => {
      let n = 0;
      es.forEach(x => {
        if(!x.isIntersecting) return;
        entra.unobserve(x.target);
        if(!sinMovimiento()) x.target.animate([{opacity:0, translate:"0 16px"}, {opacity:1, translate:"0 0"}], {duration:480, delay:Math.min(n++, 8) * 55, easing:"cubic-bezier(.2,.8,.2,1)", fill:"backwards"});
      });
    }, {threshold:.06});
    const vistos = new WeakSet();
    const observar = () => qa(SEL).forEach(el => { if(!vistos.has(el)){ vistos.add(el); entra.observe(el); } });
    const nuevos = new MutationObserver(observar);
    qa("#tab-body, #promo-grid, #fifo-root, #promos-root").forEach(el => nuevos.observe(el, {childList:true, subtree:true}));
    observar();
  }

  window.DJLayout = Object.freeze({refrescar, buscar:abrirBusqueda, nuevoPedido, nuevoArreglo});
  pintar();
})();
