/* ============================================================
   MovementLogDrawer · Panel lateral de auditoría de salidas y mermas
   ============================================================ */
(function(){
  "use strict";
  const UI = window.FifoUI, T = window.FifoTypes, E = window.FifoEngine, service = window.inventoryService, {esc, money, dateTime} = UI;

  UI.openMovementLog = () => {
    /** @type {MovementFilters} */
    const filters = {range:"today", type:""};
    let off = () => {};
    const layer = UI.openLayer(`${UI.head("Auditoría de movimientos")}
      <div class="fifo-logbar">
        <div class="fld"><label for="fm-range">Periodo</label><select id="fm-range" name="range"><option value="today">Hoy</option><option value="all">Todo el historial</option></select></div>
        <div class="fld"><label for="fm-type">Tipo</label><select id="fm-type" name="type"><option value="">Todos</option>${UI.options(T.MOVEMENT_TYPES)}</select></div>
        <button type="button" class="btn ghost sm" data-csv>⬇ CSV</button>
      </div>
      <div data-log></div>`, {drawer:true, label:"Auditoría de movimientos", onClose:() => off()});

    const box = layer.el.querySelector("[data-log]");
    async function paint(){
      try {
        const {movements} = await service.getSnapshot(), list = E.filterMovements(movements, filters, Date.now());
        const sum = t => list.filter(m => m.type === t).reduce((a, m) => ({u:a.u + m.quantity, v:a.v + m.financialImpact}), {u:0, v:0});
        const sale = sum("sale_fifo"), waste = sum("waste_wilted"), adj = sum("adjustment");
        box.innerHTML = `
          <dl class="fifo-totals">
            <dt>Ventas / uso</dt><dd>${sale.u} und. · ${money(sale.v)}</dd>
            <dt>Mermas</dt><dd>${waste.u} und. · ${money(Math.abs(waste.v))}</dd>
            <dt>Ajustes (neto)</dt><dd>${adj.u > 0 ? "+" : ""}${adj.u} und. · ${money(adj.v)}</dd>
          </dl>
          ${list.length ? `<ul class="fifo-log">${list.map(m => `<li class="fifo-log--${esc(m.type)}">
              <div><b>${esc(m.productName)}</b><span>${m.type === "adjustment" ? (m.quantity > 0 ? "+" : "") + m.quantity : "−" + m.quantity} und.</span></div>
              <small>${esc(dateTime(m.createdAt))} · ${esc(T.MOVEMENT_TYPES[m.type])} · ${money(m.financialImpact)}</small>
              ${m.reason ? `<p>${esc(m.reason)}</p>` : ""}</li>`).join("")}</ul>`
            : `<div class="empty">${filters.range === "today" ? "No hay movimientos hoy." : "No hay movimientos."}</div>`}
          <p class="note">Valores al costo. El historial no se edita: para corregir un error, usa un ajuste.</p>`;
      } catch(x){ box.innerHTML = `<div class="err show" role="alert">${esc(x.message)}</div>`; }
    }
    layer.el.addEventListener("change", e => { if(e.target.name in filters){ filters[e.target.name] = e.target.value; paint(); } });
    layer.el.querySelector("[data-csv]").addEventListener("click", async () => {
      try { UI.download(`movimientos-fifo-${new Date().toLocaleDateString("sv")}.csv`, await service.exportMovementsCSV(filters)); }
      catch(x){ box.insertAdjacentHTML("afterbegin", `<div class="err show" role="alert">${esc(x.message)}</div>`); }
    });
    off = service.subscribe(paint);
    paint();
  };
})();
