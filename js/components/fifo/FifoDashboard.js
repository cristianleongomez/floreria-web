/* ============================================================
   FifoDashboard · Contenedor y estado del módulo de frescura
   logica/admin.js llama a FifoDashboard.mount(#fifo-root) desde su pestaña.
   ============================================================ */
(function(){
  "use strict";
  const UI = window.FifoUI, T = window.FifoTypes, E = window.FifoEngine, service = window.inventoryService, {esc} = UI;

  const state = {
    snapshot:{lots:[], movements:[], demo:false},
    /** @type {LotFilters} */
    filters:{text:"", category:"", location:"", freshness:"", includeDepleted:false}
  };
  let root = null, $ = null;

  const LEVEL_OPTIONS = Object.fromEntries(Object.entries(E.LEVELS).map(([k, v]) => [k, v.label]));

  /* La estructura se crea una vez: así la búsqueda no pierde el foco al repintar */
  function build(){
    root.innerHTML = `
      <div class="fifo-top">
        <h3>Frescura y rotación <span class="priv">Solo administrador</span></h3>
        <div class="actions">
          <button type="button" class="btn sm" data-fifo="new">＋ Registrar ingreso</button>
          <button type="button" class="btn sm go" data-fifo="dispatch">Salida rápida</button>
          <button type="button" class="btn ghost sm" data-fifo="log">📋 Movimientos</button>
          <button type="button" class="btn ghost sm" data-fifo="csv">⬇ CSV de lotes</button>
        </div>
      </div>
      <div data-demo></div>
      <div class="fifo-msg" role="status"></div>
      <div class="err" role="alert" data-error></div>
      <div data-kpis></div>
      <div class="panel">
        <h3>Lotes en orden de salida</h3>
        <div class="tbar">
          <div class="fld fifo-grow"><label for="ff-q">Buscar</label><input id="ff-q" type="search" name="text" placeholder="Producto o SKU"></div>
          <div class="fld"><label for="ff-cat">Categoría</label><select id="ff-cat" name="category"><option value="">Todas</option>${UI.options(T.CATEGORIES)}</select></div>
          <div class="fld"><label for="ff-loc">Ubicación</label><select id="ff-loc" name="location"><option value="">Todas</option>${UI.options(T.LOCATIONS)}</select></div>
          <div class="fld"><label for="ff-fr">Frescura</label><select id="ff-fr" name="freshness"><option value="">Todas</option>${UI.options(LEVEL_OPTIONS)}</select></div>
          <label class="fifo-check"><input type="checkbox" name="includeDepleted"> Ver agotados</label>
        </div>
        <div data-table></div>
        <p class="note">Orden: primero lo que vence antes y, si empatan, lo que ingresó antes. 🔴 vence hoy o mañana · 🟡 en 2 o ${E.THRESHOLDS.warning} días · 🟢 más tiempo · ⚫ vencido.<br>Este control de lotes es independiente de la pestaña Inventario: una salida aquí no cambia aquellas cantidades.</p>
      </div>`;
    $ = s => root.querySelector(s);
    Object.entries(state.filters).forEach(([k, v]) => { const i = root.querySelector(`[name="${k}"]`); if(i.type === "checkbox") i.checked = v; else i.value = v; });
    const onFilter = e => {
      const t = e.target; if(!(t.name in state.filters)) return;
      state.filters[t.name] = t.type === "checkbox" ? t.checked : t.value; paintTable();
    };
    root.addEventListener("input", onFilter);
    root.addEventListener("change", onFilter);
  }

  function paintTable(){
    const now = Date.now();
    $("[data-table]").innerHTML = UI.BatchTable(E.filterLots(state.snapshot.lots, state.filters, now), state.snapshot.lots, now);
  }

  function showError(message){ const el = $("[data-error]"); el.textContent = message; el.classList.toggle("show", !!message); }
  function say(message){ $(".fifo-msg").textContent = message; }

  async function refresh(){
    if(!root) return;
    try {
      state.snapshot = await service.getSnapshot();
      showError("");
      $("[data-kpis]").innerHTML = UI.KpiCards(E.computeKpis(state.snapshot.lots, state.snapshot.movements, Date.now()));
      $("[data-demo]").innerHTML = state.snapshot.demo ? `<div class="alerta"><span>🧪</span><span>Estás viendo <b>datos de ejemplo</b>. Bórralos antes de registrar tu mercancía real, para que no se mezclen en las cifras.</span><button type="button" class="btn sm" data-fifo="clear">Empezar en blanco</button></div>` : "";
      paintTable();
    } catch(x){
      showError(x.message);
      $("[data-kpis]").innerHTML = ""; $("[data-demo]").innerHTML = ""; $("[data-table]").innerHTML = "";
    }
  }

  async function onClick(e){
    const b = e.target.closest("[data-fifo]"); if(!b) return;
    const action = b.dataset.fifo, lots = state.snapshot.lots, lotId = b.dataset.id;
    say("");
    try {
      if(action === "new") UI.openLotEntry({lots, onSaved:l => say(`Lote de ${l.productName} registrado (${l.initialQuantity} und.).`)});
      else if(action === "dispatch") UI.openDispatch({lots, onSaved:say});
      else if(action === "out") UI.openDispatch({lots, lotId, onSaved:say});
      else if(action === "waste") UI.openDispatch({lots, lotId, type:"waste_wilted", onSaved:say});
      else if(action === "adjust") UI.openDispatch({lots, lotId, type:"adjustment", onSaved:say});
      else if(action === "log") UI.openMovementLog();
      else if(action === "csv") UI.download(`lotes-fifo-${new Date().toLocaleDateString("sv")}.csv`, await service.exportLotsCSV());
      else if(action === "clear" && await UI.confirm("Se borrarán todos los lotes y movimientos de este módulo, incluidos los que hayas creado. ¿Continuar?", "Borrar y empezar")){ await service.clearAll(); say("Listo: el módulo quedó en blanco."); }
    } catch(x){ showError(x.message); }
  }

  function mount(el){
    if(root !== el){
      root = el; build();
      root.addEventListener("click", onClick);
    }
    refresh();
  }

  const visible = () => root && root.isConnected && !root.hidden;
  service.subscribe(() => { if(root) refresh(); });
  /* Cambios hechos en otra pestaña, y el paso de un día a otro con la página abierta */
  window.addEventListener("storage", e => { if(e.key === service.KEY && visible()) refresh(); });
  document.addEventListener("visibilitychange", () => { if(!document.hidden && visible()) refresh(); });

  window.FifoDashboard = Object.freeze({mount, close:() => UI.closeAll()});
})();
