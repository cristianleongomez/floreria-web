/* ============================================================
   PANEL DE ADMINISTRACIÓN: pedidos en cola (primero en llegar, primero en despachar),
   clientes, inventario interno, galería, mensajes y configuración.
   ============================================================ */
(function(){ try { (function(){
  "use strict";
  const q  = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const fecha = ts => new Date(ts).toLocaleDateString("es-CO",{day:"2-digit",month:"short",year:"numeric"});
  const fechaHora = ts => new Date(ts).toLocaleString("es-CO",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
  const DJ = window.DJ; if(!DJ || !q("#pg-admin")) return;
  const DB = DJ.db(), save = () => DJ.save(), uid = DJ.uid;

  /* ---------- Acceso (solo protege la vista del panel en este navegador) ---------- */
  const AUTHKEY = "floristeria_auth_v1", CFGKEY = "floristeria_cfg_v1";
  const hash = s => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; s = "dj·" + s; for(let i = 0, c; i < s.length; i++){ c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
  let auth = null;
  try { auth = JSON.parse(localStorage.getItem(AUTHKEY) || "null"); } catch(e){}
  if(!auth || !auth.user || !auth.h){ auth = {user:TEMP_USER, h:hash(TEMP_PASS), temp:true}; }
  if(auth.temp){ auth = {user:TEMP_USER, h:hash(TEMP_PASS), temp:true}; }
  const saveAuth = () => { try { localStorage.setItem(AUTHKEY, JSON.stringify(auth)); } catch(e){} };
  saveAuth();
  const isIn = () => { try { return sessionStorage.getItem("adm_ok2") === "1"; } catch(e){ return window.__adm2 === 1; } };
  const setIn = v => { window.__adm2 = v ? 1 : 0; try { v ? sessionStorage.setItem("adm_ok2", "1") : sessionStorage.removeItem("adm_ok2"); } catch(e){} };
  let fails = 0, lockUntil = 0;

  /* ---------- Datos: se completan los campos nuevos sin perder lo anterior ---------- */
  DB.pedidos = DB.pedidos || []; DB.mensajes = DB.mensajes || []; DB.galeria = DB.galeria || []; DB.productos = DB.productos || [];
  DB.config = DB.config || {}; DB.config.seq = DB.config.seq || 0;
  DB.pedidos.forEach(p => { if(p.estado === "Entregado") p.estado = "Despachado"; });
  DB.config.seq = Math.max(DB.config.seq, ...DB.pedidos.map(p => p.num || 0), 0);
  [...DB.pedidos].sort((a, b) => a.creado - b.creado).forEach(p => { if(!p.num) p.num = ++DB.config.seq; });
  function seedInv(){
    const mk = (nombre, categoria, cant, min, costo, precio) => ({id:uid(), nombre, categoria, cant, min, costo, precio, nota:"Dato de ejemplo"});
    let flores = [];
    try { flores = CATALOGO.flatMap(s => s.flores.map(f => mk(f.n, "Flores y plantas", 12, 4, Math.round(f.p * .55 / 500) * 500, f.p))); } catch(e){}
    return flores.concat([
      mk("Peluche oso crema mediano", "Peluches", 8, 3, 28000, 55000), mk("Peluche ratona de lunares", "Peluches", 5, 2, 30000, 58000), mk("Osito de rosas", "Peluches", 3, 2, 70000, 130000),
      mk("Chocolates en corazón (caja de 12)", "Detalles", 10, 4, 21000, 38000), mk("Globo metalizado", "Detalles", 20, 8, 5000, 12000), mk("Vela aromática", "Detalles", 6, 3, 11000, 20000),
      mk("Caja corazón de regalo", "Cajas", 14, 5, 14000, 28000), mk("Taza decorada", "Tazas y copas", 16, 6, 9000, 18000),
      mk("Papel de envolver (pliegos)", "Insumos", 40, 15, 1200, 0), mk("Cinta y listón (rollos)", "Insumos", 6, 3, 4500, 0), mk("Tarjetas de mensaje", "Insumos", 80, 30, 400, 0)]);
  }
  if(!DB.inventario) DB.inventario = seedInv();
  save();

  /* ---------- Ayudas ---------- */
  const body = q("#tab-body"), gate = q("#gate"), adm = q("#adm");
  let tab = "resumen", filtroCli = null, verHist = false;
  const ESTADOS = ["Pendiente","En preparación","Despachado","Cancelado"];
  const pill = s => `<span class="pill ${{"Pendiente":"p-pend","En preparación":"p-prep","Despachado":"p-desp","Cancelado":"p-can"}[s] || ""}">${esc(s)}</span>`;
  const activo = p => p.estado === "Pendiente" || p.estado === "En preparación";
  const cola = () => DB.pedidos.filter(activo).sort((a, b) => a.creado - b.creado);
  const telDigits = t => { const d = String(t || "").replace(/\D/g, ""); return d.length === 10 ? "57" + d : d; };
  const keyCli = p => telDigits(p.tel) || String(p.cliente || "").trim().toLowerCase();
  function clientes(){
    const m = new Map();
    DB.pedidos.forEach(p => { const k = keyCli(p); if(!k) return; if(!m.has(k)) m.set(k, {k, nombre:p.cliente, tel:p.tel || "", pedidos:[]}); const c = m.get(k); c.pedidos.push(p); if(p.tel && !c.tel) c.tel = p.tel; });
    const list = [...m.values()]; list.forEach(c => { c.pedidos.sort((a, b) => a.creado - b.creado); c.activos = c.pedidos.filter(activo); c.total = c.pedidos.filter(p => p.estado === "Despachado").reduce((a, p) => a + (p.total || 0), 0); c.ultimo = c.pedidos[c.pedidos.length - 1].creado; });
    return list.sort((a, b) => (a.activos.length ? a.activos[0].creado : Infinity) - (b.activos.length ? b.activos[0].creado : Infinity) || b.ultimo - a.ultimo);
  }
  const stockEstado = i => i.cant <= 0 ? "Agotado" : i.cant <= i.min ? "Bajo" : "Bien";

  /* ---------- Entrada / salida ---------- */
  function init(){
    const on = isIn(); gate.style.display = on ? "none" : ""; adm.classList.toggle("show", on);
    if(on){ q("#a-who").textContent = "Sesión: " + auth.user; avisoTemp(); render(); } else setTimeout(() => { const u = q("#g-user"); if(u) u.focus(); }, 60);
  }
  function avisoTemp(){
    q("#a-alert").innerHTML = auth.temp ? `<div class="alerta"><span>🔑</span><span>Estás usando la <b>clave temporal</b>. Cámbiala ahora para proteger el panel.</span><button class="btn sm" type="button" data-go="config">Cambiar clave</button></div>` : "";
  }
  function entrar(){
    const err = q("#g-err");
    if(Date.now() < lockUntil){ err.textContent = "Demasiados intentos. Espera " + Math.ceil((lockUntil - Date.now()) / 1000) + " s."; err.classList.add("show"); return; }
    err.textContent = "Usuario o clave incorrectos.";
    if(q("#g-user").value.trim().toLowerCase() === auth.user.toLowerCase() && hash(q("#g-pin").value.trim()) === auth.h){
      fails = 0; setIn(true); q("#g-pin").value = ""; err.classList.remove("show"); init();
    } else { if(++fails >= 5){ lockUntil = Date.now() + 30000; fails = 0; } err.classList.add("show"); err.scrollIntoView({block:"center"}); q("#g-pin").select(); }
  }
  q("#g-go").addEventListener("click", entrar);
  q("#gateForm").addEventListener("submit", e => { e.preventDefault(); entrar(); });
  q("#gateForm").addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); entrar(); } });
  q("#g-eye").addEventListener("click", () => { const i = q("#g-pin"), v = i.type === "password"; i.type = v ? "text" : "password"; q("#g-eye").textContent = v ? "🙈 Ocultar" : "👁 Ver"; q("#g-eye").setAttribute("aria-pressed", v); });
  const st = q("#g-stat"); if(st){ st.textContent = "✓ Panel activo"; st.style.color = "#1d6b3a"; }
  /* Los formularios internos funcionan aunque el navegador bloquee el envío nativo */
  adm.addEventListener("click", e => { const b = e.target.closest('button[type="submit"]'); if(!b || !b.form) return; e.preventDefault(); if(b.form.reportValidity()) b.form.dispatchEvent(new Event("submit", {bubbles:true, cancelable:true})); });
  /* Confirmaciones dentro de la página (confirm() puede estar bloqueado) */
  function ask(msg){ return new Promise(res => {
    const o = document.createElement("div"); o.setAttribute("role", "dialog"); o.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(18,38,28,.45);display:grid;place-items:center;padding:1rem";
    o.innerHTML = `<div style="background:#fff;border-radius:18px;padding:1.4rem;max-width:380px;box-shadow:0 20px 60px rgba(0,0,0,.3);font-family:system-ui"><p style="margin:0 0 1rem;color:#22332a">${esc(msg)}</p><div style="display:flex;gap:.6rem;justify-content:flex-end"><button class="btn ghost sm" data-r="0" type="button">No</button><button class="btn sm" data-r="1" type="button">Sí, continuar</button></div></div>`;
    o.addEventListener("click", ev => { const r = ev.target.closest("[data-r]"); if(r || ev.target === o){ o.remove(); res(!!r && r.dataset.r === "1"); } });
    document.body.appendChild(o); });
  }
  q("#a-out").addEventListener("click", () => { setIn(false); if(window.FifoDashboard) FifoDashboard.close(); if(window.PromosAdmin) PromosAdmin.close(); init(); });
  q("#tabs").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if(b) irTab(b.dataset.t); });
  function irTab(t){ tab = t; qa("#tabs button").forEach(x => x.setAttribute("aria-selected", x.dataset.t === t)); render(); }
  q("#a-alert").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if(b) irTab(b.dataset.go); });

  const VISTAS = {resumen:vResumen, pedidos:vPedidos, inventario:vInventario, galeria:vGaleria, mensajes:vMensajes, config:vConfig, frescura:vFrescura, promos:vPromos};
  function render(){
    const fr = q("#fifo-root"), pr = q("#promos-root"); fr.hidden = tab !== "frescura"; pr.hidden = tab !== "promos"; body.hidden = !fr.hidden || !pr.hidden;
    VISTAS[tab]();
  }
  /* Frescura usa su propio contenedor: así no pasa por los manejadores de #tab-body */
  function vFrescura(){ body.innerHTML = ""; window.FifoDashboard.mount(q("#fifo-root")); }
  /* Promos también: ver vistas/promos-admin.js */
  function vPromos(){ body.innerHTML = ""; window.PromosAdmin.mount(q("#promos-root")); }

  /* ---------- Resumen ---------- */
  function vResumen(){
    const c = cola(), sig = c[0], bajos = DB.inventario.filter(i => stockEstado(i) !== "Bien");
    body.innerHTML = `
      ${window.DJTablero.resumen({usuario:auth.user, pedidos:DB.pedidos, cola:c, clientes:clientes(), bajos})}
      <div class="panel"><h3>Siguiente en despachar</h3>${sig ? cardPedido(sig, 1, false) : `<div class="empty">No hay pedidos en cola. Cuando alguien arme un regalo en la web aparecerá aquí.</div>`}
        ${sig ? `<div class="actions" style="margin-top:.8rem"><button class="btn sm" type="button" data-go="pedidos">Ver toda la cola</button></div>` : ""}</div>
      <div class="panel"><h3>Inventario por reponer <span class="priv">Solo administrador</span></h3>${bajos.length ? `<div class="tblw"><table class="tbl"><thead><tr><th>Producto</th><th>Stock</th><th>Mínimo</th><th>Estado</th></tr></thead><tbody>${bajos.map(i => `<tr><td>${esc(i.nombre)}</td><td>${i.cant}</td><td>${i.min}</td><td><span class="pill p-low">${stockEstado(i)}</span></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Todo el inventario está por encima del mínimo.</div>`}</div>`;
  }
  body.addEventListener("click", e => { const g = e.target.closest("[data-go]"); if(g && !e.target.closest("[data-act]")) irTab(g.dataset.go); });

  /* ---------- Pedidos y clientes ---------- */
  function cardPedido(p, turno, acciones){
    const items = (p.items && p.items.length) ? `<ul>${p.items.map(i => `<li>${i.q} × ${esc(i.n)}${i.d ? " <small>(" + esc(i.d) + ")</small>" : ""} — ${money(i.q * i.p)}</li>`).join("")}</ul>` : `<p>${esc(p.producto || "")}</p>`;
    const wa = telDigits(p.tel) ? `https://wa.me/${telDigits(p.tel)}?text=${encodeURIComponent(`Hola ${p.cliente}, te escribimos de ${DJ.SITIO.nombre} por tu pedido #${p.num}.`)}` : "";
    const entrega = [p.entrega ? "Entrega: " + p.entrega : "", p.hora || "", p.tipoEntrega === "tienda" ? "Recoge en tienda" : (p.dir ? "Domicilio: " + p.dir : "")].filter(Boolean).map(esc).join(" · ");
    return `<article class="q-card${turno === 1 ? " next" : ""}" data-id="${p.id}">
      <div class="q-turno" title="Turno en la cola">${turno}</div>
      <div class="q-main"><b>${esc(p.cliente)}</b>${turno === 1 ? `<span class="q-tag">Siguiente</span>` : ""}<small>Pedido #${p.num} · llegó ${fechaHora(p.creado)} · ${esc(p.producto || "")}</small></div>
      <div class="q-tot">${money(p.total)}<br>${pill(p.estado)}</div>
      <details class="q-det"><summary>Ver detalle</summary>${items}
        ${entrega ? `<p>${entrega}</p>` : ""}${p.para ? `<p>Para: ${esc(p.para)}</p>` : ""}${p.tarjeta ? `<p>Tarjeta: “${esc(p.tarjeta)}”</p>` : ""}${(p.tarjetas || []).map((t, i) => `<p class="q-tj">💌 Tarjeta${t.q > 1 ? " ×" + t.q : ""}: “${esc(t.dedicatoria)}”${t.para ? " · Para: " + esc(t.para) : ""}${t.de ? " · De: " + esc(t.de) : ""} <button class="btn ghost sm" type="button" data-act="print-tj" data-id="${p.id}" data-i="${i}">🖨️ Imprimir tarjeta</button></p>`).join("")}${p.notas ? `<p>Notas: ${esc(p.notas)}</p>` : ""}${p.tel ? `<p>Teléfono: ${esc(p.tel)}</p>` : ""}</details>
      ${acciones === false ? "" : `<div class="q-act">
        ${p.estado === "Pendiente" ? `<button class="btn ghost sm" data-act="prep" data-id="${p.id}">Empezar a preparar</button>` : ""}
        <button class="btn sm go" data-act="desp" data-id="${p.id}">Despachar ✓</button>
        ${wa ? `<a class="btn ghost sm" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp al cliente</a>` : ""}
        <button class="btn danger sm" data-act="cancel" data-id="${p.id}">Cancelar</button></div>`}
    </article>`;
  }
  function vPedidos(){
    const c = cola(), cl = clientes(), mostrar = filtroCli ? c.filter(p => keyCli(p) === filtroCli) : c;
    const hist = DB.pedidos.filter(p => !activo(p)).sort((a, b) => b.creado - a.creado).filter(p => !filtroCli || keyCli(p) === filtroCli);
    body.innerHTML = `
      <div class="adm-grid">
        <aside class="cli-col" aria-label="Clientes"><h3>Clientes</h3>
          <div class="cli-list">
            <button class="cli-btn" data-act="cli" data-k="" aria-pressed="${!filtroCli}">Todos<i>${c.length}</i></button>
            ${cl.map(x => `<button class="cli-btn" data-act="cli" data-k="${esc(x.k)}" aria-pressed="${filtroCli === x.k}" title="${esc(x.tel)}"><span>${esc(x.nombre)}</span>${x.activos.length ? `<i>${x.activos.length}</i>` : ""}</button>`).join("") || `<div class="empty" style="padding:.6rem">Aún no hay clientes.</div>`}
          </div>
          ${filtroCli ? (() => { const x = cl.find(y => y.k === filtroCli); return x ? `<p class="note">${esc(x.nombre)}${x.tel ? " · " + esc(x.tel) : ""}<br>${x.pedidos.length} pedido(s) · ${money(x.total)} despachado</p>` : ""; })() : ""}
        </aside>
        <section>
          <div class="panel" style="margin-top:0"><h3>Cola de pedidos <small class="dj-sub-t">— el primero en llegar es el primero en despachar</small></h3>
            ${DB.pedidos.length ? "" : window.DJTablero.ejemplo("pedidos")}
            <div class="cola">${mostrar.length ? mostrar.map(p => cardPedido(p, c.indexOf(p) + 1)).join("") : `<div class="empty">${filtroCli ? "Este cliente no tiene pedidos en cola." : "No hay pedidos en cola. Los regalos armados en la web llegan aquí automáticamente."}</div>`}</div></div>
          <div class="panel"><details ${DB.pedidos.length ? "" : "open"}><summary class="dj-resumen-t"><b>Registrar un pedido manual</b> (llamada o mostrador)</summary>
            <form id="f-ped" style="margin-top:.8rem"><div class="row">
              <div class="fld"><label>Cliente</label><input name="cliente" required></div>
              <div class="fld"><label>Teléfono</label><input name="tel" inputmode="tel"></div>
              <div class="fld"><label>Qué pidió</label><input name="producto" required placeholder="Ej.: Ramo de rosas + osito"></div>
              <div class="fld"><label>Total (COP)</label><input name="total" type="number" min="0" step="500" required></div>
              <div class="fld"><label>Entrega</label><input name="entrega" type="date"></div>
              <button class="btn" type="submit">Agregar a la cola</button></div></form></details></div>
          <div class="panel"><h3>Historial (${hist.length})</h3>${hist.length ? `<div class="tblw"><table class="tbl"><thead><tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Pedido</th><th>Total</th><th>Estado</th><th></th></tr></thead><tbody>${hist.map(p => `<tr><td>${p.num}</td><td>${fecha(p.creado)}</td><td>${esc(p.cliente)}</td><td>${esc(p.producto || "")}</td><td>${money(p.total)}</td><td>${pill(p.estado)}</td>
            <td style="white-space:nowrap"><button class="btn ghost sm" data-act="reabrir" data-id="${p.id}">Volver a la cola</button> <button class="btn danger sm" data-act="del" data-id="${p.id}">Eliminar</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Aún no hay pedidos despachados ni cancelados.</div>`}</div>
        </section></div>`;
  }

  /* ---------- Inventario interno ---------- */
  function filaInv(i){
    const est = stockEstado(i);
    return `<tr class="${est !== "Bien" ? "lowrow" : ""}" data-txt="${esc((i.nombre + " " + i.categoria).toLowerCase())}" data-cat="${esc(i.categoria)}">
      <td><b>${esc(i.nombre)}</b>${i.nota ? `<br><small class="dj-tenue">${esc(i.nota)}</small>` : ""}</td><td>${esc(i.categoria)}</td>
      <td><span class="qty"><button data-act="inv-" data-id="${i.id}" aria-label="Restar uno">−</button><input type="number" min="0" value="${i.cant}" data-act="inv-f" data-f="cant" data-id="${i.id}" aria-label="Cantidad de ${esc(i.nombre)}"><button data-act="inv+" data-id="${i.id}" aria-label="Sumar uno">+</button></span></td>
      <td><input type="number" min="0" value="${i.min}" data-act="inv-f" data-f="min" data-id="${i.id}" style="width:64px" aria-label="Mínimo"></td>
      <td><input type="number" min="0" step="100" value="${i.costo}" data-act="inv-f" data-f="costo" data-id="${i.id}" style="width:96px" aria-label="Costo"></td>
      <td><input type="number" min="0" step="500" value="${i.precio}" data-act="inv-f" data-f="precio" data-id="${i.id}" style="width:96px" aria-label="Precio de venta"></td>
      <td><span class="pill ${est === "Bien" ? "p-okk" : "p-low"}">${est}</span></td><td>${money(i.cant * i.costo)}</td>
      <td><button class="btn danger sm" data-act="inv-del" data-id="${i.id}">Quitar</button></td></tr>`;
  }
  function vInventario(){
    const cats = [...new Set(DB.inventario.map(i => i.categoria))].sort();
    const unid = DB.inventario.reduce((a, i) => a + i.cant, 0), valor = DB.inventario.reduce((a, i) => a + i.cant * i.costo, 0);
    body.innerHTML = `
      <div class="stats">
        <div class="stat"><small>Productos</small><b>${DB.inventario.length}</b></div>
        <div class="stat"><small>Unidades</small><b>${unid}</b></div>
        <div class="stat"><small>Valor al costo</small><b>${money(valor)}</b></div>
        <div class="stat"><small>Por reponer</small><b>${DB.inventario.filter(i => stockEstado(i) !== "Bien").length}</b></div>
      </div>
      <div class="panel"><h3>Nuevo producto <span class="priv">Solo administrador</span></h3>
        <form id="f-inv"><div class="row">
          <div class="fld"><label>Nombre</label><input name="nombre" required></div>
          <div class="fld"><label>Categoría</label><input name="categoria" list="inv-cats" value="${esc(cats[0] || "Flores y plantas")}" required><datalist id="inv-cats">${cats.map(c => `<option value="${esc(c)}">`).join("")}</datalist></div>
          <div class="fld"><label>Cantidad</label><input name="cant" type="number" min="0" value="0" required></div>
          <div class="fld"><label>Mínimo (alerta)</label><input name="min" type="number" min="0" value="3" required></div>
          <div class="fld"><label>Costo (COP)</label><input name="costo" type="number" min="0" step="100" value="0"></div>
          <div class="fld"><label>Precio venta (COP)</label><input name="precio" type="number" min="0" step="500" value="0"></div>
          <div class="fld"><label>Nota</label><input name="nota" placeholder="Proveedor, ubicación…"></div>
          <button class="btn" type="submit">Agregar</button></div></form></div>
      <div class="panel"><h3>Inventario de mercancía <span class="priv">Solo administrador</span></h3>
        <p class="note" style="margin:-.4rem 0 .8rem">Esta información es interna: no se muestra a los clientes. Cambia las cantidades con − / + o escribiéndolas.</p>
        <div class="tbar"><div class="fld"><label for="inv-q">Buscar</label><input id="inv-q" type="search" placeholder="Nombre o categoría"></div>
          <div class="fld"><label for="inv-c">Categoría</label><select id="inv-c"><option value="">Todas</option>${cats.map(c => `<option>${esc(c)}</option>`).join("")}</select></div></div>
        <div class="tblw"><table class="tbl"><thead><tr><th>Producto</th><th>Categoría</th><th>Stock</th><th>Mín.</th><th>Costo</th><th>Precio</th><th>Estado</th><th>Valor</th><th></th></tr></thead><tbody id="inv-body">${DB.inventario.map(filaInv).join("") || ""}</tbody></table></div>
        ${DB.inventario.length ? "" : `<div class="empty">Sin productos. Agrega el primero arriba.</div>`}</div>`;
  }
  function filtrarInv(){
    const t = (q("#inv-q") || {}).value || "", c = (q("#inv-c") || {}).value || "";
    qa("#inv-body tr").forEach(r => { r.style.display = (!t || r.dataset.txt.includes(t.toLowerCase())) && (!c || r.dataset.cat === c) ? "" : "none"; });
  }
  body.addEventListener("input", e => { if(e.target.id === "inv-q") filtrarInv(); });

  /* ---------- Galería y mensajes ---------- */
  function vGaleria(){
    body.innerHTML = `<div class="panel"><h3>Galería de imágenes</h3>
      <div class="fld" style="max-width:360px"><label for="g-file">Agregar fotos</label><input id="g-file" type="file" accept="image/*" multiple></div>
      <div class="empty" id="g-msg" style="display:none;padding:.4rem 0;text-align:left"></div>
      ${DB.galeria.length ? `<div class="gal">${DB.galeria.map(g => `<figure><img src="${g.src}" alt="${esc(g.nombre)}"><button data-act="del-img" data-id="${g.id}" aria-label="Eliminar imagen">✕</button></figure>`).join("")}</div>` : `<div class="empty">Aún no hay imágenes. Sube fotos de tus arreglos.</div>${window.DJTablero.ejemplo("galeria")}`}</div>`;
  }
  function vMensajes(){
    body.innerHTML = `<div class="panel"><h3>Mensajes (${DB.mensajes.length})</h3>` + (DB.mensajes.length ? DB.mensajes.map(m => `
      <div class="msg"><b>${esc(m.nombre)}</b>${m.leido ? "" : ` <span class="pill p-pend">Nuevo</span>`}<small>${fecha(m.ts)} · ${esc(m.asunto)}</small>
        <p style="white-space:pre-line">${esc(m.texto)}</p><p style="font-size:.85rem">${[m.telefono, m.correo].filter(Boolean).map(esc).join(" · ")}</p>
        <div class="actions" style="margin-top:.5rem">${m.leido ? "" : `<button class="btn ghost sm" data-act="leido" data-id="${m.id}">Marcar leído</button>`}
        <button class="btn danger sm" data-act="del-msg" data-id="${m.id}">Eliminar</button></div></div>`).join("") : `<div class="empty">No hay mensajes todavía.</div>` + window.DJTablero.ejemplo("mensajes")) + `</div>`;
  }
  function subirImagenes(files){
    const msg = q("#g-msg"); let pend = files.length;
    [...files].forEach(file => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, 720 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); DB.galeria.push({id:uid(), nombre:file.name, src:c.toDataURL("image/jpeg", .8)}); URL.revokeObjectURL(url); fin(); };
      img.onerror = () => { URL.revokeObjectURL(url); fin(); }; img.src = url;
    });
    function fin(){ if(--pend) return; save(); render(); }
  }

  /* ---------- Configuración ---------- */
  function cfgWA(){ try { return (JSON.parse(localStorage.getItem(CFGKEY) || "{}")).whatsapp || ""; } catch(e){ return ""; } }
  function vConfig(){
    body.innerHTML = `<div class="cfg-grid">
      <div class="panel" style="margin-top:0"><h3>Número de WhatsApp</h3>
        <p class="note" style="margin-top:-.4rem">Es el número al que llegan todos los pedidos de la web y al que apuntan los botones “Pedir por WhatsApp”.</p>
        <form id="f-wa"><div class="fld"><label for="cf-wa">Número con indicativo, sin + ni espacios</label><input id="cf-wa" name="wa" inputmode="numeric" value="${esc(typeof WHATSAPP !== "undefined" ? WHATSAPP : "")}" placeholder="573133154942" required></div>
          <button class="btn" type="submit">Guardar número</button>
          <a class="btn ghost" id="cf-wa-test" target="_blank" rel="noopener" href="https://wa.me/${esc(typeof WHATSAPP !== "undefined" ? WHATSAPP : "")}">Probar</a>
          <div class="err" id="c-wa-err">Escribe solo números, entre 10 y 15 dígitos (ej.: 573133154942).</div><div class="okmsg" id="c-wa-ok">Guardado. Actualizando la página…</div></form>
        <p class="note">Se guarda en este navegador. Para que sea permanente para todos tus visitantes, cambia también la línea <code>WHATSAPP</code> en el archivo del sitio.</p></div>
      <div class="panel" style="margin-top:0"><h3>Usuario y clave</h3>
        <form id="f-auth" autocomplete="off"><div class="fld"><label>Usuario nuevo</label><input name="user" value="${esc(auth.user)}" required></div>
          <div class="fld"><label>Clave actual</label><input name="actual" type="password" autocomplete="current-password" required></div>
          <div class="fld"><label>Clave nueva (mínimo 8 caracteres)</label><input name="nueva" type="password" autocomplete="new-password" minlength="8" required></div>
          <div class="fld"><label>Repite la clave nueva</label><input name="rep" type="password" autocomplete="new-password" required></div>
          <button class="btn" type="submit">Cambiar acceso</button><div class="err" id="c-au-err"></div><div class="okmsg" id="c-au-ok">Acceso actualizado.</div></form>
        <p class="note">Esta clave solo oculta el panel en este navegador. No reemplaza a un inicio de sesión con servidor.</p></div>
      <div class="panel" style="margin-top:0"><h3>Respaldo de datos</h3>
        <p class="note" style="margin-top:-.4rem">Pedidos, clientes, inventario, galería y mensajes viven solo en este navegador. Descarga un respaldo con frecuencia.</p>
        <div class="actions"><button class="btn" type="button" data-act="bk-down">Descargar respaldo</button></div>
        <div class="fld" style="margin-top:1rem"><label for="bk-up">Restaurar desde un respaldo (.json)</label><input id="bk-up" type="file" accept="application/json,.json"></div><div class="err" id="bk-err"></div></div>
    </div>`;
  }

  /* ---------- Acciones ---------- */
  body.addEventListener("submit", e => {
    e.preventDefault(); const f = new FormData(e.target), id = e.target.id;
    if(id === "f-ped"){
      DB.pedidos.push({id:uid(), num:++DB.config.seq, cliente:String(f.get("cliente")).trim(), tel:String(f.get("tel")).trim(), producto:String(f.get("producto")).trim(), cant:1, total:Math.max(0, +f.get("total") || 0), entrega:f.get("entrega"), estado:"Pendiente", creado:Date.now(), origen:"manual"});
    } else if(id === "f-inv"){
      DB.inventario.push({id:uid(), nombre:String(f.get("nombre")).trim(), categoria:String(f.get("categoria")).trim() || "General", cant:Math.max(0, +f.get("cant") || 0), min:Math.max(0, +f.get("min") || 0), costo:Math.max(0, +f.get("costo") || 0), precio:Math.max(0, +f.get("precio") || 0), nota:String(f.get("nota")).trim()});
    } else if(id === "f-wa"){
      const n = String(f.get("wa")).replace(/\D/g, ""); const err = q("#c-wa-err"); err.classList.remove("show");
      if(!/^\d{10,15}$/.test(n)){ err.classList.add("show"); return; }
      try { const c = JSON.parse(localStorage.getItem(CFGKEY) || "{}"); c.whatsapp = n; localStorage.setItem(CFGKEY, JSON.stringify(c)); } catch(x){ err.textContent = "No se pudo guardar en este navegador."; err.classList.add("show"); return; }
      q("#c-wa-ok").classList.add("show"); setTimeout(() => location.reload(), 900); return;
    } else if(id === "f-auth"){
      const err = q("#c-au-err"), ok = q("#c-au-ok"); err.classList.remove("show"); ok.classList.remove("show");
      const user = String(f.get("user")).trim(), nueva = String(f.get("nueva")).trim();
      const fallo = m => { err.textContent = m; err.classList.add("show"); };
      if(hash(String(f.get("actual")).trim()) !== auth.h) return fallo("La clave actual no es correcta.");
      if(!user) return fallo("Escribe un usuario.");
      if(nueva.length < 8) return fallo("La clave nueva debe tener al menos 8 caracteres.");
      if(nueva !== String(f.get("rep")).trim()) return fallo("Las claves nuevas no coinciden.");
      if(nueva.toLowerCase() === TEMP_PASS.toLowerCase()) return fallo("Elige una clave distinta a la temporal.");
      auth = {user, h:hash(nueva), temp:false}; saveAuth(); ok.classList.add("show"); q("#a-who").textContent = "Sesión: " + auth.user; avisoTemp(); e.target.reset(); return;
    }
    save(); render();
  });
  body.addEventListener("change", e => {
    const t = e.target, a = t.dataset.act, id = t.dataset.id;
    if(a === "inv-f"){ const i = DB.inventario.find(x => x.id === id); if(i){ i[t.dataset.f] = Math.max(0, Math.round(+t.value || 0)); save(); render(); } }
    else if(t.id === "g-file") subirImagenes(t.files);
    else if(t.id === "inv-c") filtrarInv();
    else if(t.id === "bk-up" && t.files[0]){
      const err = q("#bk-err"); err.classList.remove("show");
      const rd = new FileReader();
      rd.onload = async () => { try { const d = JSON.parse(rd.result); if(!d || !Array.isArray(d.pedidos) || !Array.isArray(d.inventario)) throw 0;
          const frescura = d.frescura, promos = d.promos; delete d.frescura; delete d.promos;   // se guardan aparte; los respaldos antiguos no los traen
          if(frescura) inventoryService.checkBackup(frescura);
          if(promos) promosService.checkBackup(promos);
          if(!(await ask("Se reemplazarán los datos actuales por los del respaldo. ¿Continuar?"))) return;
          if(frescura) await inventoryService.importAll(frescura);
          if(promos) await promosService.importAll(promos);
          Object.keys(DB).forEach(k => delete DB[k]); Object.assign(DB, d); save(); location.reload(); }
        catch(x){ err.textContent = "El archivo no es un respaldo válido."; err.classList.add("show"); } };
      rd.readAsText(t.files[0]);
    }
  });
  body.addEventListener("click", async e => {
    const b = e.target.closest("[data-act]"); if(!b || b.tagName === "INPUT") return;
    const id = b.dataset.id, a = b.dataset.act, p = DB.pedidos.find(x => x.id === id), inv = DB.inventario.find(x => x.id === id);
    if(a === "cli"){ filtroCli = b.dataset.k || null; return render(); }
    else if(a === "print-tj"){ const t = p && (p.tarjetas || [])[+b.dataset.i]; if(t && window.TarjetaImpresion) window.TarjetaImpresion.imprimir(t, t.q); return; }
    else if(a === "prep" && p) p.estado = "En preparación";
    else if(a === "desp" && p){
      const c = cola(); if(c.length && c[0].id !== p.id && !(await ask(`Hay ${c.indexOf(p)} pedido(s) que llegaron antes que este y siguen sin despachar. ¿Despachar este de todos modos?`))) return;
      p.estado = "Despachado"; p.despachado = Date.now();
    }
    else if(a === "cancel" && p){ if(!(await ask("¿Cancelar este pedido?"))) return; p.estado = "Cancelado"; }
    else if(a === "reabrir" && p) p.estado = "Pendiente";
    else if(a === "del" && p){ if(!(await ask("¿Eliminar este pedido definitivamente?"))) return; DB.pedidos = DB.pedidos.filter(x => x.id !== id); }
    else if(a === "inv+" && inv) inv.cant++;
    else if(a === "inv-" && inv) inv.cant = Math.max(0, inv.cant - 1);
    else if(a === "inv-del" && inv){ if(!(await ask("¿Quitar este producto del inventario?"))) return; DB.inventario = DB.inventario.filter(x => x.id !== id); }
    else if(a === "del-img") DB.galeria = DB.galeria.filter(x => x.id !== id);
    else if(a === "del-msg") DB.mensajes = DB.mensajes.filter(x => x.id !== id);
    else if(a === "leido"){ const m = DB.mensajes.find(x => x.id === id); if(m) m.leido = true; }
    else if(a === "bk-down"){
      let frescura, promos;
      try { frescura = await inventoryService.exportAll(); promos = await promosService.exportAll(); } catch(x){ const err = q("#bk-err"); err.textContent = "No se pudo incluir la frescura o las promos: " + x.message; err.classList.add("show"); return; }
      const blob = new Blob([JSON.stringify(Object.assign({}, DB, {frescura, promos}), null, 1)], {type:"application/json"}), url = URL.createObjectURL(blob), l = document.createElement("a");
      l.href = url; l.download = "respaldo-floristeria-dj-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
    } else return;
    save(); render();
  });

  /* Los formularios del panel no dependen del envío nativo (las vistas previas con sandbox lo bloquean) */
  const root = document;
  const enviar = f => { if(f.reportValidity && !f.reportValidity()) return; f.dispatchEvent(new Event("submit", {cancelable:true, bubbles:true})); };
  root.addEventListener("click", e => { const b = e.target.closest("button[type=submit], button:not([type])"); if(b && b.form){ e.preventDefault(); enviar(b.form); } });
  root.addEventListener("keydown", e => { if(e.key === "Enter" && e.target.tagName === "INPUT" && e.target.form && e.target.type !== "file"){ e.preventDefault(); enviar(e.target.form); } });
  window.AdminDJ = {init, irTab};
  if(location.hash === "#admin") init();
})(); } catch(err){
  var f = document.getElementById("gateForm");
  if(f) f.addEventListener("submit", function(e){ e.preventDefault(); var m = document.getElementById("g-err"); m.textContent = "Error del panel: " + (err && err.message || err); m.classList.add("show"); });
  console.error(err); } })();
