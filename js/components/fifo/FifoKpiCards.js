/* ============================================================
   FifoKpiCards · Tarjetas superiores del módulo de frescura
   ============================================================ */
(function(){
  "use strict";
  const UI = window.FifoUI, {esc, money} = UI;

  const card = (title, value, hint, tone) => `<div class="stat${tone ? " fifo-stat--" + tone : ""}"><small>${esc(title)}</small><b>${esc(value)}</b><span class="fifo-hint">${esc(hint)}</span></div>`;

  /** @param {ReturnType<typeof window.FifoEngine.computeKpis>} k */
  UI.KpiCards = k => `<div class="stats">
    ${card("Stock activo", k.activeUnits, `unidades vigentes en ${k.activeLots} lote(s)`)}
    ${card("Salir hoy", k.criticalUnits, "unidades que vencen hoy o mañana", k.criticalUnits ? "crit" : "")}
    ${card("Valor en riesgo", money(k.riskValue), k.expiredUnits ? `al costo; incluye ${k.expiredUnits} vencida(s) sin dar de baja` : "al costo, en lotes por salir hoy", k.riskValue ? "warn" : "")}
    ${card("Merma acumulada", money(k.wasteValue), `${k.wasteUnits} unidad(es) · hoy ${money(k.wasteTodayValue)}`)}
  </div>
  <p class="fifo-saved">♻️ Rescatado a tiempo: <b>${esc(money(k.rescuedValue))}</b> al costo, vendidos o usados cuando faltaba un día o menos para vencer.</p>`;
})();
