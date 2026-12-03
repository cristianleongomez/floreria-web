/* ============================================================
   FifoBatchTable · Lotes en orden de salida (primero lo que vence antes)
   Los botones llevan data-fifo; los atiende FifoDashboard.
   ============================================================ */
(function(){
  "use strict";
  const UI = window.FifoUI, T = window.FifoTypes, E = window.FifoEngine, {esc, money, date} = UI;

  const remaining = d => d < 0 ? `venció hace ${-d} día(s)` : d === 0 ? "vence hoy" : d === 1 ? "vence mañana" : `quedan ${d} días`;

  /**
   * @param {ProductLot[]} lots   Ya filtrados y ordenados
   * @param {ProductLot[]} all    Todos, para saber cuál sale primero de cada SKU
   */
  UI.BatchTable = (lots, all, now) => {
    if(!lots.length) return `<div class="empty">${all.length ? "Ningún lote coincide con los filtros." : "Aún no hay lotes. Registra el primer ingreso."}</div>`;
    const next = new Set([...new Set(all.map(l => l.sku))].map(sku => (E.eligibleLots(all, sku, "sale_fifo", now)[0] || {}).id));
    return `<div class="tblw"><table class="tbl fifo-tbl">
      <thead><tr><th>Frescura</th><th>Producto</th><th>Ubicación</th><th>Stock</th><th>Ingreso</th><th>Vence</th><th>Valor al costo</th><th><span class="fifo-sr">Acciones</span></th></tr></thead>
      <tbody>${lots.map(l => {
        const f = E.freshness(l, now), lv = E.LEVELS[f];
        return `<tr class="fifo-row fifo-row--${f}">
          <td data-label="Frescura"><span class="pill fifo-badge fifo-badge--${f}"><span aria-hidden="true">${lv.icon}</span> ${esc(lv.label)}</span></td>
          <td data-label="Producto"><b>${esc(l.productName)}</b>${next.has(l.id) ? ` <span class="fifo-next">Sale primero</span>` : ""}<small>${esc(l.sku)} · ${esc(T.CATEGORIES[l.category])}</small></td>
          <td data-label="Ubicación">${esc(T.LOCATIONS[l.location])}</td>
          <td data-label="Stock"><span><b>${l.currentQuantity}</b> / ${l.initialQuantity}</span></td>
          <td data-label="Ingreso">${esc(date(l.entryDate))}</td>
          <td data-label="Vence">${esc(date(l.expirationDate))}${f === "agotado" ? "" : `<small>${remaining(E.daysRemaining(l, now))}</small>`}</td>
          <td data-label="Valor al costo">${money(l.currentQuantity * l.unitCost)}</td>
          <td class="fifo-acts">
            ${f === "agotado" ? "" : f === "vencido"
              ? `<button type="button" class="btn danger sm" data-fifo="waste" data-id="${esc(l.id)}">Dar de baja</button>`
              : `<button type="button" class="btn ghost sm" data-fifo="out" data-id="${esc(l.id)}">Descontar</button>`}
            <button type="button" class="btn ghost sm" data-fifo="adjust" data-id="${esc(l.id)}" aria-label="Ajustar conteo de ${esc(l.productName)}">Ajustar</button>
          </td></tr>`;
      }).join("")}</tbody></table></div>`;
  };
})();
