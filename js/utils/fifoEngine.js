/* ============================================================
   FRESCURA Y STOCK (FIFO) · Motor: funciones puras
   Sin DOM ni almacenamiento. Ninguna función modifica lo que recibe;
   "ahora" siempre llega como parámetro.
   ============================================================ */
(function(){
  "use strict";

  /* Semáforo, en días de calendario que faltan para vencer.
     El día del vencimiento (0) todavía se puede vender; vence al día siguiente. */
  const THRESHOLDS = Object.freeze({critical:1, warning:3});

  const LEVELS = Object.freeze({
    vencido:  {label:"Vencido",    icon:"⚫"},
    critico:  {label:"Salir hoy",  icon:"🔴"},
    atencion: {label:"Priorizar",  icon:"🟡"},
    fresco:   {label:"Fresco",     icon:"🟢"},
    agotado:  {label:"Agotado",    icon:"⚪"}
  });

  const dayStart = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  const isSameDay = (a, b) => dayStart(a) === dayStart(b);

  function expirationDate(entryISO, shelfLifeDays){
    const d = new Date(entryISO); d.setDate(d.getDate() + shelfLifeDays);
    return d.toISOString();
  }

  /** Días de calendario hasta el vencimiento. Negativo = ya venció. */
  const daysRemaining = (lot, now) => Math.round((dayStart(lot.expirationDate) - dayStart(now)) / 864e5);

  /** @returns {FreshnessLevel} */
  function freshness(lot, now){
    if(lot.currentQuantity <= 0) return "agotado";
    const d = daysRemaining(lot, now);
    if(d < 0) return "vencido";
    if(d <= THRESHOLDS.critical) return "critico";
    return d <= THRESHOLDS.warning ? "atencion" : "fresco";
  }

  function lotStatus(lot, now){
    if(lot.currentQuantity <= 0) return "depleted";
    return daysRemaining(lot, now) < 0 ? "expired" : "active";
  }
  const withStatus = (lot, now) => Object.assign({}, lot, {status:lotStatus(lot, now)});

  /* Orden de salida: primero lo que vence antes; si empatan, lo que ingresó antes. */
  const compareFifo = (a, b) => Date.parse(a.expirationDate) - Date.parse(b.expirationDate)
    || Date.parse(a.entryDate) - Date.parse(b.entryDate)
    || a.id.localeCompare(b.id);
  /* En pantalla, los agotados van al final */
  const sortFifo = lots => [...lots].sort((a, b) => (a.currentQuantity <= 0) - (b.currentQuantity <= 0) || compareFifo(a, b));

  /** Lotes de un SKU que admiten la salida. Lo vencido no se vende, pero sí se da de baja. */
  function eligibleLots(lots, sku, type, now){
    return lots.filter(l => l.sku === sku && l.currentQuantity > 0 && (type !== "sale_fifo" || daysRemaining(l, now) >= 0)).sort(compareFifo);
  }

  function checkQuantity(n){
    if(!Number.isInteger(n) || n <= 0) throw new Error("La cantidad debe ser un número entero mayor que cero.");
  }

  /**
   * Reparte una salida entre lotes. Es todo o nada: si no alcanza, lanza error.
   * @param {ProductLot[]} lots
   * @param {DispatchRequest} req
   * @returns {{lot:ProductLot, quantity:number}[]}
   */
  function planDispatch(lots, req, now){
    if(req.type !== "sale_fifo" && req.type !== "waste_wilted") throw new Error("Tipo de salida no válido.");
    checkQuantity(req.quantity);
    let pool;
    if(req.mode === "lot"){
      const lot = lots.find(l => l.id === req.lotId);
      if(!lot) throw new Error("El lote ya no existe.");
      if(req.type === "sale_fifo" && daysRemaining(lot, now) < 0) throw new Error("Este lote está vencido: no se puede vender. Regístralo como merma.");
      pool = [lot];
    } else if(req.mode === "fifo"){
      pool = eligibleLots(lots, req.sku, req.type, now);
    } else throw new Error("Modo de salida no válido.");
    const available = pool.reduce((a, l) => a + l.currentQuantity, 0);
    if(req.quantity > available) throw new Error(`Stock insuficiente: hay ${available} unidad(es) disponibles y pediste ${req.quantity}.`);
    const plan = []; let left = req.quantity;
    for(const lot of pool){
      if(!left) break;
      const take = Math.min(left, lot.currentQuantity);
      if(take > 0){ plan.push({lot, quantity:take}); left -= take; }
    }
    return plan;
  }

  const movement = (lot, type, quantity, impact, reason, now, uid) => {
    const m = {id:uid(), lotId:lot.id, productName:lot.productName, type, quantity, financialImpact:Math.round(impact), createdAt:new Date(now).toISOString()};
    if(reason) m.reason = reason;
    return m;
  };

  /** Aplica una salida y devuelve solo los lotes modificados y los movimientos nuevos. */
  function applyDispatch(lots, req, now, uid){
    const plan = planDispatch(lots, req, now), sign = req.type === "waste_wilted" ? -1 : 1;
    return {
      lots: plan.map(p => withStatus(Object.assign({}, p.lot, {currentQuantity:p.lot.currentQuantity - p.quantity}), now)),
      movements: plan.map(p => movement(p.lot, req.type, p.quantity, sign * p.quantity * p.lot.unitCost, req.reason, now, uid))
    };
  }

  /** Ajuste por conteo físico: fija la cantidad real de un lote. */
  function applyAdjustment(lots, req, now, uid){
    const lot = lots.find(l => l.id === req.lotId), n = req.newQuantity;
    if(!lot) throw new Error("El lote ya no existe.");
    if(!Number.isInteger(n) || n < 0) throw new Error("El conteo debe ser un número entero de cero en adelante.");
    if(n > lot.initialQuantity) throw new Error(`El conteo no puede superar lo ingresado (${lot.initialQuantity}). Si llegó mercancía, registra un lote nuevo.`);
    const delta = n - lot.currentQuantity;
    if(!delta) throw new Error("El conteo es igual al stock actual: no hay nada que ajustar.");
    if(!req.reason) throw new Error("Escribe el motivo del ajuste.");
    return {
      lots: [withStatus(Object.assign({}, lot, {currentQuantity:n}), now)],
      movements: [movement(lot, "adjustment", delta, delta * lot.unitCost, req.reason, now, uid)]
    };
  }

  /**
   * Cifras del tablero. Valores en COP al costo.
   * "Rescatado": ventas de lotes que ese día estaban en nivel crítico.
   */
  function computeKpis(lots, movements, now){
    const k = {activeUnits:0, activeLots:0, criticalUnits:0, expiredUnits:0, riskValue:0, wasteValue:0, wasteUnits:0, wasteTodayValue:0, rescuedValue:0};
    const byId = new Map(lots.map(l => [l.id, l]));
    lots.forEach(l => {
      const f = freshness(l, now);
      if(f === "agotado") return;
      if(f === "vencido") k.expiredUnits += l.currentQuantity;
      else { k.activeUnits += l.currentQuantity; k.activeLots++; }
      if(f === "critico") k.criticalUnits += l.currentQuantity;
      if(f === "critico" || f === "vencido") k.riskValue += l.currentQuantity * l.unitCost;
    });
    movements.forEach(m => {
      if(m.type === "waste_wilted"){
        k.wasteValue += Math.abs(m.financialImpact); k.wasteUnits += m.quantity;
        if(isSameDay(m.createdAt, now)) k.wasteTodayValue += Math.abs(m.financialImpact);
      } else if(m.type === "sale_fifo"){
        const l = byId.get(m.lotId);
        if(l){ const d = daysRemaining(l, m.createdAt); if(d >= 0 && d <= THRESHOLDS.critical) k.rescuedValue += m.financialImpact; }
      }
    });
    return k;
  }

  /** @param {ProductLot[]} lots @param {LotFilters} f */
  function filterLots(lots, f, now){
    const t = String(f.text || "").trim().toLowerCase();
    return sortFifo(lots.filter(l => (f.includeDepleted || f.freshness === "agotado" || l.currentQuantity > 0)
      && (!t || (l.sku + " " + l.productName).toLowerCase().includes(t))
      && (!f.category || l.category === f.category)
      && (!f.location || l.location === f.location)
      && (!f.freshness || freshness(l, now) === f.freshness)));
  }

  /** @param {StockMovement[]} movements @param {MovementFilters} f  Más recientes primero */
  const filterMovements = (movements, f, now) => movements
    .filter(m => (f.range !== "today" || isSameDay(m.createdAt, now)) && (!f.type || m.type === f.type))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  window.FifoEngine = Object.freeze({THRESHOLDS, LEVELS, isSameDay, expirationDate, daysRemaining, freshness, lotStatus, withStatus,
    compareFifo, sortFifo, eligibleLots, planDispatch, applyDispatch, applyAdjustment, computeKpis, filterLots, filterMovements});
})();
