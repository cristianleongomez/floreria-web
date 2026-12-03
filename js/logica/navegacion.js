/* ============================================================
   NAVEGACIÓN Y SECCIONES (capa nueva; no modifica el script original)
   ============================================================ */
(function(){
  "use strict";


  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const fecha = ts => new Date(ts).toLocaleDateString("es-CO",{day:"2-digit",month:"short",year:"numeric"});

  /* ---------- Almacenamiento (con respaldo en memoria) ---------- */
  const KEY = "floristeria_admin_v1";
  let mem = null;
  const load = () => {
    try { const r = localStorage.getItem(KEY); if(r) return JSON.parse(r); } catch(e){}
    return mem;
  };
  const save = d => { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch(e){ return false; } };
  function seed(){
    let productos = [];
    try {
      productos = CATALOGO.flatMap(s => s.flores.map(f => ({id:uid(), nombre:f.n, categoria:s.estante, precio:f.p, emoji:f.e})));
    } catch(e){}
    return {pedidos:[], productos, galeria:[], mensajes:[]};
  }
  const uid = () => Math.random().toString(36).slice(2, 9);
  let DB = load() || seed(); save(DB);

  /* ---------- Contenido de contacto e historia ---------- */
  q("#brandName").textContent = SITIO.nombre;
  const shopH1 = q("#shop header.bar h1");               // cabecera del catálogo (sin tocar su código original)
  if(shopH1) shopH1.innerHTML = esc(SITIO.nombre) + " <span>✿</span>";
  const tel = SITIO.telefono.replace(/[^\d+]/g,"");
  q("#c-tel").textContent = SITIO.telefono; q("#c-tel").href = "tel:" + tel;
  q("#c-wa").href = "https://wa.me/" + SITIO.whatsapp;
  q("#c-dir").textContent = SITIO.direccion; q("#c-dir2").textContent = SITIO.direccion;
  q("#c-map").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(SITIO.direccion);
  q("#c-mail").textContent = SITIO.correo; q("#c-mail").href = "https://instagram.com/Floristeriadj7"; q("#c-mail").target = "_blank";
  q("#c-hor").innerHTML = SITIO.horario.map(h => `<dt>${esc(h[0])}</dt><dd>${esc(h[1])}</dd>`).join("");
  q("#c-soc").innerHTML = SITIO.redes.map(r => `<a href="${esc(r[1] || "https://wa.me/" + SITIO.whatsapp)}" target="_blank" rel="noopener">${esc(r[0])}</a>`).join("");
  q("#timeline").innerHTML = SITIO.historia.map(h => `<article class="tl"><div class="when">${esc(h.cuando)}</div><div class="box"><h3>${esc(h.titulo)}</h3><p>${esc(h.texto)}</p></div></article>`).join("");

  /* ---------- Router ---------- */
  const nav = q("#nav"), burger = q("#burger");
  const pages = {quienes:q("#pg-quienes"), historia:q("#pg-historia"), contacto:q("#pg-contacto"), tarjetas:q("#pg-tarjetas"), promos:q("#pg-promos"), admin:q("#pg-admin")};
  const setMenu = open => { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú"); };
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  document.addEventListener("keydown", e => { if(e.key === "Escape") setMenu(false); });

  function route(){
    let r = (location.hash || "#inicio").slice(1);
    if(r !== "inicio" && r !== "catalogo" && !pages[r]) r = "inicio";
    setMenu(false);
    qa("#menu a").forEach(a => { if(a.dataset.r === r) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
    Object.entries(pages).forEach(([k, el]) => el.classList.toggle("open", k === r));
    const m = q("#modal"); if(m && m.classList.contains("show")) q("#m-close").click();   // cierra el detalle de flor si estaba abierto
    if(r === "inicio"){
      const shopEl = q("#shop");
      if(shopEl && shopEl.classList.contains("open")) q("#exit").click();                   // vuelve a la fachada con el efecto original
    } else if(r === "catalogo"){
      abrirTienda();                                                                       // vistas/tienda.js
    } else {
      const p = pages[r]; p.scrollTop = 0;
      if(r === "historia") qa(".tl", p).forEach((t, i) => { t.classList.remove("in"); setTimeout(() => t.classList.add("in"), 150 + i * 220); });
      if(r === "admin") adminInit();
    }
    document.title = (r === "inicio" ? SITIO.nombre : SITIO.nombre + " · " + ({catalogo:"Catálogo",quienes:"Quiénes somos",historia:"Historia",contacto:"Contacto",tarjetas:"Tarjetas y pedidos",promos:"Promos de temporada",admin:"Administrador"}[r]));
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-r]"); if(!a) return;
    e.preventDefault();
    const target = "#" + a.dataset.r;
    if(location.hash === target || (!location.hash && target === "#inicio")) route(); else location.hash = target;
  });
  window.addEventListener("hashchange", route);
  q("#exit").addEventListener("click", () => {                  // al salir a la calle, la dirección deja de ser #catalogo
    if(location.hash === "#catalogo"){ history.replaceState(null, "", "#inicio"); document.title = SITIO.nombre; }
  });

  function adminInit(){ if(window.AdminDJ) AdminDJ.init(); }

  window.DJ = {db:() => DB, save:() => save(DB), uid, SITIO};
  route();   // ruta inicial (por defecto: Inicio / fachada)
})();
