/* ============================================================
   PROMOS · gestión rápida (pestaña "Promos flash" del panel)
   Vive en #promos-root (no en #tab-body) y sus formularios van en <body>,
   para no pasar por los manejadores de logica/admin.js.
   ============================================================ */
(function(){
  "use strict";
  const L = window.PromosLogica, S = window.promosService, UI = window.PromosUI;
  if(!L || !S || !UI) return;
  const {esc, modal, cerrarModal, marcarErrores} = UI, {money} = L;

  let root = null, promos = [], reservas = [], error = "", mensaje = "", pidiendo = null, timerPide = 0, turno = 0;

  /* ---------- Pintar ---------- */
  function fila(p){
    const est = L.estado(p, Date.now()), id = esc(p.id);
    const motivo = {agotada:"No se muestra: sin stock.", finalizada:"No se muestra: la fecha de cierre ya pasó.", programada:"Se mostrará desde la fecha de inicio.", pausada:"No se muestra: está pausada."}[est] || "Visible en el catálogo.";
    const cuando = iso => new Date(iso).toLocaleString("es-CO",{day:"numeric", month:"short", hour:"numeric", minute:"2-digit"});
    const fechas = [p.inicia && "Desde " + cuando(p.inicia), p.cierra && "Cierra " + cuando(p.cierra)].filter(Boolean).join(" · ") || "Sin fecha de cierre";
    const borrar = pidiendo === "borrar:" + p.id;
    return `<li class="pa-item pa-item--${est}">
      <span class="pa-emoji" aria-hidden="true">${esc(p.emoji)}</span>
      <div class="pa-datos">
        <b>${esc(p.titulo)}</b> <span class="pill pa-pill pa-pill--${est}">${L.ESTADOS[est]}</span>
        <small>${esc(p.etiqueta)} · ${money(p.precio)} <s>${money(p.precioNormal)}</s></small>
        <small>${esc(fechas)}</small>
        <small class="pa-motivo">${motivo}</small>
      </div>
      <button type="button" class="pa-switch" role="switch" aria-checked="${p.activa}" data-pa="activar" data-id="${id}" aria-label="Activar ${esc(p.titulo)}"><i></i><span>${p.activa ? "Activada" : "Pausada"}</span></button>
      <div class="pa-stock"><span>Stock</span>
        <span class="pm-qty"><button type="button" data-pa="menos" data-id="${id}" aria-label="Restar una unidad a ${esc(p.titulo)}"${p.stock <= 0 ? " disabled" : ""}>−</button>
          <input type="number" inputmode="numeric" min="0" max="${L.MAX_STOCK}" value="${p.stock}" data-pa="stock" data-id="${id}" aria-label="Stock de ${esc(p.titulo)}">
          <button type="button" data-pa="mas" data-id="${id}" aria-label="Sumar una unidad a ${esc(p.titulo)}">+</button></span></div>
      <div class="pa-acciones">
        <button type="button" class="btn ghost sm" data-pa="editar" data-id="${id}">Editar</button>
        <button type="button" class="btn danger sm" data-pa="borrar" data-id="${id}">${borrar ? "¿Eliminar? Toca otra vez" : "Eliminar"}</button>
      </div></li>`;
  }

  /* ---------- Solo con servidor: acceso y reservas ---------- */
  function pintarAcceso(){
    if(root.querySelector("#pa-acceso")) return;                  // no se borra lo que se está escribiendo
    root.innerHTML = `<div class="panel pa-acceso"><h3>Entrar al servidor de promos</h3>
      <p class="note">Usa el correo y la contraseña que creaste en Supabase. Es una cuenta distinta a la del panel: protege lo que ven todos tus clientes.</p>
      <form id="pa-acceso" novalidate>
        <div class="fld"><label for="pa-email">Correo</label><input id="pa-email" name="email" type="email" autocomplete="username" autocapitalize="off" spellcheck="false"></div>
        <div class="fld"><label for="pa-clave">Contraseña</label><input id="pa-clave" name="contrasena" type="password" autocomplete="current-password"></div>
        <div class="err" role="alert"></div>
        <div class="actions"><button class="btn" type="submit">Entrar</button></div>
      </form></div>`;
  }

  let entrando = false;
  async function alEnviar(e){
    if(e.target.id !== "pa-acceso") return;
    e.preventDefault(); if(entrando) return;               // logica/admin.js puede reenviar el mismo envío dos veces
    const form = e.target, caja = form.querySelector(".err");
    const email = form.elements.email.value.trim(), contrasena = form.elements.contrasena.value;
    if(!email || !contrasena){ marcarErrores(form, caja, [], "Escribe tu correo y tu contraseña."); return; }
    entrando = true; marcarErrores(form, caja, []);
    try { await S.entrar(email, contrasena); }
    catch(x){ marcarErrores(form, caja, [], x.message); }
    entrando = false;
  }

  function filaReserva(r){
    const id = esc(r.id), tel = String(r.telefono).replace(/\D/g, ""), wa = "https://wa.me/" + (tel.length === 10 ? "57" + tel : tel);
    const extra = [r.hora && "Hora: " + L.horaBonita(r.hora), r.nota && "Nota: " + r.nota].filter(Boolean).join(" · ");
    return `<li class="pa-reserva${r.anulada ? " pa-reserva--anulada" : ""}">
      <div class="pa-datos"><b>${esc(r.nombre)}</b>${r.anulada ? ` <span class="pill pa-pill pa-pill--pausada">Anulada</span>` : ""}
        <small>${r.cantidad} × ${esc(r.titulo)} · ${money(r.precio * r.cantidad)}</small>
        <small>${esc(new Date(r.creado).toLocaleString("es-CO",{day:"numeric", month:"short", hour:"numeric", minute:"2-digit"}))} · ${esc(r.telefono)}</small>
        ${extra ? `<small>${esc(extra)}</small>` : ""}</div>
      <div class="pa-botones"><a class="btn ghost sm" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>
        ${r.anulada ? "" : `<button type="button" class="btn danger sm" data-pa="anular" data-id="${id}">${pidiendo === "anular:" + r.id ? "¿Anular? Toca otra vez" : "Anular y devolver stock"}</button>`}</div></li>`;
  }

  function pintar(){
    if(!root) return;
    if(S.remoto && !S.sesion()){ pintarAcceso(); return; }
    const foco = root.contains(document.activeElement) ? document.activeElement.dataset : null;
    const clave = foco && foco.pa ? {pa:foco.pa, id:foco.id || ""} : null;
    const cuenta = promos.filter(p => L.estado(p, Date.now()) === "activa").length;
    root.innerHTML = `<div class="panel">
      <div class="pa-top"><h3>Promos flash y de temporada <span class="priv">Solo administrador</span></h3>
        <div class="actions"><button type="button" class="btn sm" data-pa="nueva">＋ Nueva promo</button>
          <a class="btn ghost sm" href="#promos" data-r="promos">Ver catálogo</a>
          <button type="button" class="btn ghost sm" data-pa="demo">${pidiendo === "demo" ? (S.remoto ? "Cambia lo que ven tus clientes. Toca otra vez" : "Se borran tus promos. Toca otra vez") : "↺ Restablecer promos demo"}</button>
          ${S.remoto ? `<button type="button" class="btn ghost sm" data-pa="actualizar">⟳ Actualizar</button><button type="button" class="btn ghost sm" data-pa="salir">Salir del servidor</button>` : ""}</div></div>
      ${S.remoto ? `<p class="note pa-nota pa-nota--ok">✓ Conectado al servidor como <b>${esc(S.sesion().email)}</b>: lo que cambies aquí lo ven todos tus clientes. El respaldo del panel no incluye estas promos.</p>`
        : `<p class="note pa-nota">⚠ Los cambios se guardan <b>solo en este navegador</b>: los clientes que entran desde otro dispositivo no los ven. Para publicarlos a todos, sigue la guía <b>servidor/GUIA-SUPABASE.md</b>.</p>`}
      ${error ? `<div class="err show" role="alert">${esc(error)}</div>` : `<p class="pa-cuenta">${cuenta} visible(s) en el catálogo de ${promos.length} promo(s).</p>`}
      <p class="pa-msg" role="status">${esc(mensaje)}</p>
      ${promos.length ? `<ul class="pa-lista">${promos.map(fila).join("")}</ul>` : error ? "" : `<div class="empty">No hay promos. Crea una o restablece las de ejemplo.</div>`}
    </div>${S.remoto ? `<div class="panel pa-reservas"><h3>Reservas recientes</h3>
      <p class="note">Confirma cada una por WhatsApp. Si no llega el mensaje o es falsa, anúlala para recuperar las unidades.</p>
      ${reservas.length ? `<ul class="pa-lista">${reservas.map(filaReserva).join("")}</ul>` : `<div class="empty">Todavía no hay reservas.</div>`}</div>` : ""}`;
    if(clave){
      const lista = [...root.querySelectorAll("[data-pa]")];
      const el = lista.find(x => x.dataset.pa === clave.pa && (x.dataset.id || "") === clave.id && !x.disabled) || lista.find(x => x.dataset.id === clave.id && !x.disabled);
      if(el) el.focus({preventScroll:true});
    }
  }

  async function refrescar(){
    const mio = ++turno;
    if(S.remoto && !S.sesion()){ promos = []; reservas = []; pintar(); return; }
    try {
      const [p, r] = await Promise.all([S.list(), S.remoto ? S.reservas() : []]);
      if(mio !== turno) return;
      promos = p; reservas = r; error = "";
    } catch(e){ console.error(e); if(mio !== turno) return; promos = []; reservas = []; error = e.message; }
    pintar();
  }

  async function intentar(fn, texto){
    try { const r = await fn(); mensaje = typeof texto === "function" ? texto(r) : texto; }
    catch(e){ mensaje = "No se pudo guardar: " + e.message; }
    await refrescar();
  }

  /* Eliminar y restablecer piden un segundo toque */
  function confirmado(clave){
    clearTimeout(timerPide);
    if(pidiendo === clave){ pidiendo = null; return true; }
    pidiendo = clave; timerPide = setTimeout(() => { pidiendo = null; pintar(); }, 3500); pintar();
    return false;
  }

  /* ---------- Crear y editar ---------- */
  const aLocal = iso => { if(!iso) return ""; const d = new Date(iso), z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
  const aISO = v => { const d = new Date(v); return !v ? "" : isNaN(d) ? v : d.toISOString(); };

  function editor(p){
    const n = !p;
    p = p || {titulo:"", tipo:"flash", etiqueta:"", emoji:"💐", descripcion:"", precio:"", precioNormal:"", stock:5, inicia:"", cierra:"", boton:"Reservar ahora", activa:true};
    const campo = (name, etiqueta, valor, extra) => `<div class="fld"><label for="pe-${name}">${etiqueta}</label><input id="pe-${name}" name="${name}" value="${esc(valor)}" ${extra || ""}></div>`;
    const c = modal(n ? "Nueva promo" : "Editar promo", `<form id="pm-editor" novalidate>
      ${campo("titulo", "Nombre de la campaña o combo *", p.titulo, 'maxlength="60" placeholder="Semana de girasoles"')}
      <div class="f2">
        <div class="fld"><label for="pe-tipo">Tipo *</label><select id="pe-tipo" name="tipo">${PROMO_TIPOS.map(t => `<option value="${esc(t.id)}"${t.id === p.tipo ? " selected" : ""}>${esc(t.e)} ${esc(t.n)}</option>`).join("")}</select></div>
        ${campo("etiqueta", "Texto de la etiqueta *", p.etiqueta, 'maxlength="30" placeholder="Flash 24 horas"')}
      </div>
      <div class="f2">
        ${campo("precio", "Precio promo (COP) *", p.precio, 'type="number" inputmode="numeric" step="any"')}
        ${campo("precioNormal", "Precio normal (COP) *", p.precioNormal, 'type="number" inputmode="numeric" step="any"')}
      </div>
      <div class="f2">
        ${campo("stock", "Unidades disponibles *", p.stock, 'type="number" inputmode="numeric"')}
        ${campo("emoji", "Emoji", p.emoji, 'maxlength="8"')}
      </div>
      <div class="fld"><label for="pe-descripcion">Descripción breve</label><textarea id="pe-descripcion" name="descripcion" maxlength="160" rows="2">${esc(p.descripcion)}</textarea></div>
      <div class="f2">
        ${campo("inicia", "Inicia (opcional)", aLocal(p.inicia), 'type="datetime-local"')}
        ${campo("cierra", "Cierra (opcional)", aLocal(p.cierra), 'type="datetime-local"')}
      </div>
      ${campo("boton", "Texto del botón", p.boton, 'maxlength="28"')}
      <label class="pm-check"><input type="checkbox" name="activa"${p.activa ? " checked" : ""}> Activada</label>
      <div class="err" role="alert"></div>
      <div class="actions pm-fin"><button type="button" class="btn ghost" data-pm="cerrar">Cancelar</button><button type="submit" class="btn">Guardar promo</button></div>
    </form>`);
    const form = c.querySelector("#pm-editor");
    const stockInicial = String(p.stock);
    let guardando = false;
    form.addEventListener("submit", async e => {
      e.preventDefault(); if(guardando) return;
      const f = new FormData(form), t = k => String(f.get(k) || "").trim();
      const num = k => t(k) === "" ? NaN : Math.round(Number(t(k)));
      /* Un campo de fecha a medio llenar llega vacío: no debe borrar la fecha sin avisar */
      const incompleta = ["inicia", "cierra"].find(k => form.elements[k].validity.badInput);
      const d = {titulo:t("titulo"), tipo:t("tipo"), etiqueta:t("etiqueta"), emoji:t("emoji"), descripcion:t("descripcion"),
        precio:num("precio"), precioNormal:num("precioNormal"), stock:num("stock"), inicia:aISO(t("inicia")), cierra:aISO(t("cierra")), boton:t("boton"), activa:f.has("activa")};
      const errores = L.validarPromo(d), caja = form.querySelector(".err");
      if(incompleta) errores.unshift({campo:incompleta, mensaje:"Completa la fecha y la hora, o deja el campo vacío."});
      else if(n && d.cierra && Date.parse(d.cierra) <= Date.now()) errores.push({campo:"cierra", mensaje:"La fecha de cierre ya pasó."});
      marcarErrores(form, caja, errores);
      if(errores.length) return;
      /* Si no se tocó el stock, no se pisa el que haya cambiado entre tanto (por una reserva) */
      if(!n){ d.id = p.id; if(t("stock") === stockInicial) delete d.stock; }
      guardando = true;
      try { await S.save(d); mensaje = n ? "Promo creada." : "Cambios guardados."; cerrarModal(); await refrescar(); const b = root && root.querySelector('[data-pa="nueva"]'); if(b) b.focus({preventScroll:true}); }
      catch(x){ guardando = false; marcarErrores(form, caja, [], x.message); }
    });
    form.elements.titulo.focus();
  }

  /* ---------- Eventos ---------- */
  function alClic(e){
    const b = e.target.closest("button[data-pa]"); if(!b) return;
    const a = b.dataset.pa, p = promos.find(x => x.id === b.dataset.id);
    mensaje = "";
    if(a === "nueva") editor(null);
    else if(a === "actualizar") intentar(async () => {}, "Datos actualizados.");
    else if(a === "salir") S.salir();
    else if(a === "anular"){ if(confirmado("anular:" + b.dataset.id)) intentar(() => S.anularReserva(Number(b.dataset.id)), "Reserva anulada y unidades devueltas."); }
    else if(a === "demo"){ if(confirmado("demo")) intentar(S.resetDemo, "Promos de ejemplo restablecidas."); }
    else if(!p) return;
    else if(a === "activar") intentar(() => S.setActive(p.id, !p.activa), r => {
      const est = L.estado(r, Date.now());
      return `“${r.titulo}”: ${r.activa ? "activada" : "pausada"}.${r.activa && est !== "activa" ? ` Sigue sin verse porque está ${L.ESTADOS[est].toLowerCase()}.` : ""}`; });
    else if(a === "mas" || a === "menos") intentar(() => S.adjustStock(p.id, a === "mas" ? 1 : -1), r => `“${r.titulo}”: stock ${r.stock}.`);
    else if(a === "editar") editor(p);
    else if(a === "borrar"){ if(confirmado("borrar:" + p.id)) intentar(() => S.remove(p.id), "Promo eliminada."); }
  }
  function alCambiar(e){
    const i = e.target.closest('input[data-pa="stock"]'); if(!i) return;
    if(i.value.trim() === ""){ pintar(); return; }             // campo vacío: no se pone el stock en cero
    intentar(() => S.setStock(i.dataset.id, i.value), r => `“${r.titulo}”: stock ${r.stock}.`);
  }
  function alTeclear(e){ if(e.key === "Enter" && e.target.matches('input[data-pa="stock"]')) e.target.blur(); }

  window.PromosAdmin = {
    mount(el){
      if(root !== el){ root = el; el.addEventListener("click", alClic); el.addEventListener("change", alCambiar); el.addEventListener("keydown", alTeclear); el.addEventListener("submit", alEnviar); }
      mensaje = ""; pidiendo = null; refrescar();
    },
    close(){ cerrarModal(); pidiendo = null; if(S.remoto) S.salir(); }
  };
  S.subscribe(() => { if(root && !root.hidden) refrescar(); });
  setInterval(() => { if(root && !root.hidden && root.offsetParent && !root.contains(document.activeElement)){ S.remoto ? refrescar() : pintar(); } }, 30000);
})();
