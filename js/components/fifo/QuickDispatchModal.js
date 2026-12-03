/* ============================================================
   QuickDispatchModal · Salidas (FIFO automático o por lote), mermas y ajustes
   ============================================================ */
(function(){
  "use strict";
  const UI = window.FifoUI, T = window.FifoTypes, E = window.FifoEngine, service = window.inventoryService, {esc, money, date} = UI;

  const lotLabel = l => `${l.productName} · ${l.sku} · vence ${date(l.expirationDate)} · ${l.currentQuantity} und.`;

  /** @param {{lots:ProductLot[], lotId?:string, type?:MovementType, onSaved?:(message:string)=>void}} props */
  UI.openDispatch = props => {
    const lots = E.sortFifo(props.lots), now = Date.now();
    const preset = lots.find(l => l.id === props.lotId);
    const type0 = props.type || "sale_fifo", mode0 = preset ? "lot" : "fifo";
    const radio = (name, value, label, checked) => `<label><input type="radio" name="${name}" value="${value}"${checked ? " checked" : ""}><span>${label}</span></label>`;

    const layer = UI.openLayer(`${UI.head("Salida de inventario")}
      <form id="fifo-f-out" autocomplete="off">
        <div class="seg" role="radiogroup" aria-label="Tipo de movimiento">
          ${radio("type", "sale_fifo", "🛍️ Venta / uso", type0 === "sale_fifo")}
          ${radio("type", "waste_wilted", "🥀 Merma", type0 === "waste_wilted")}
          ${radio("type", "adjustment", "✏️ Ajuste", type0 === "adjustment")}
        </div>
        <div class="seg" role="radiogroup" aria-label="Cómo descontar" data-mode-row>
          ${radio("mode", "fifo", "FIFO automático", mode0 === "fifo")}
          ${radio("mode", "lot", "Lote específico", mode0 === "lot")}
        </div>
        <div class="fld" data-sku-row><label for="fo-sku">Producto</label>
          <select id="fo-sku" name="sku"></select></div>
        <div class="fld" data-lot-row><label for="fo-lot">Lote</label><select id="fo-lot" name="lotId"></select></div>
        <div class="fld"><label for="fo-qty" data-qty-label></label><input id="fo-qty" name="quantity" type="number" min="0" step="1" required inputmode="numeric" data-autofocus></div>
        <div class="fld"><label for="fo-why" data-why-label></label><input id="fo-why" name="reason" list="fo-reasons" maxlength="160"><datalist id="fo-reasons"></datalist></div>
        <div class="fifo-plan" aria-live="polite"></div>
        <div class="actions fifo-end"><button type="button" class="btn ghost" data-close>Cancelar</button><button type="submit" class="btn">Registrar</button></div>
        <div class="err" role="alert"></div>
      </form>`, {label:"Salida de inventario"});

    const form = layer.el.querySelector("form"), f = form.elements, $ = s => form.querySelector(s);
    const REASONS = {sale_fifo:["Venta mostrador","Pedido web","Usado en arreglo"], waste_wilted:["Tallos marchitos en vitrina","Flor dañada al recibir","Vencido en bodega"], adjustment:["Conteo físico","Error de registro"]};
    const read = () => ({type:f.type.value, mode:f.type.value === "adjustment" ? "lot" : f.mode.value, sku:f.sku.value, lotId:f.lotId.value, quantity:f.quantity.value === "" ? NaN : Number(f.quantity.value), reason:f.reason.value});

    /* La lista de productos depende del tipo: lo vencido no cuenta para una venta */
    function fillProducts(){
      const type = f.type.value === "adjustment" ? "sale_fifo" : f.type.value, keep = f.sku.value;
      const items = [...new Set(lots.map(l => l.sku))].map(sku => {
        const pool = E.eligibleLots(lots, sku, type, now);
        return {sku, name:(pool[0] || {}).productName, units:pool.reduce((a, l) => a + l.currentQuantity, 0)};
      }).filter(p => p.units);
      f.sku.innerHTML = items.map(p => `<option value="${esc(p.sku)}">${esc(p.name)} · ${esc(p.sku)} · ${p.units} und.</option>`).join("");
      if(items.some(p => p.sku === keep)) f.sku.value = keep;
    }

    function fillLots(){
      const type = f.type.value, keep = f.lotId.value || (preset && preset.id);
      const list = lots.filter(l => type === "adjustment" || (l.currentQuantity > 0 && (type !== "sale_fifo" || E.daysRemaining(l, now) >= 0)));
      f.lotId.innerHTML = list.map(l => `<option value="${esc(l.id)}">${esc(lotLabel(l))}${E.daysRemaining(l, now) < 0 ? " (vencido)" : ""}</option>`).join("");
      if(list.some(l => l.id === keep)) f.lotId.value = keep;
    }

    function sync(){
      const r = read(), adj = r.type === "adjustment";
      $("[data-mode-row]").hidden = adj;
      $("[data-sku-row]").hidden = r.mode !== "fifo";
      $("[data-lot-row]").hidden = r.mode !== "lot";
      $("[data-qty-label]").textContent = adj ? "Cantidad real contada" : "Cantidad a descontar";
      $("[data-why-label]").textContent = adj ? "Motivo (obligatorio)" : "Motivo (opcional)";
      f.quantity.min = adj ? 0 : 1;
      f.reason.required = adj;
      $("#fo-reasons").innerHTML = REASONS[r.type].map(x => `<option value="${esc(x)}">`).join("");
      plan(r);
    }

    /* Vista previa con el mismo motor que luego aplica la salida */
    function plan(r){
      const box = $(".fifo-plan");
      if(!Number.isFinite(r.quantity)){ box.innerHTML = ""; return; }
      try {
        if(r.type === "adjustment"){
          const res = E.applyAdjustment(lots, {lotId:r.lotId, newQuantity:r.quantity, reason:r.reason || "vista previa"}, now, () => "x");
          const m = res.movements[0];
          box.innerHTML = `<p>Diferencia: <b>${m.quantity > 0 ? "+" : ""}${m.quantity}</b> und. · ${money(m.financialImpact)} al costo.</p>`;
          return;
        }
        const steps = E.planDispatch(lots, r, now), total = steps.reduce((a, s) => a + s.quantity * s.lot.unitCost, 0);
        let warn = "";
        if(r.mode === "lot" && r.type === "sale_fifo"){
          const lot = steps[0].lot, first = E.eligibleLots(lots, lot.sku, r.type, now)[0];
          if(first && first.id !== lot.id) warn = `<p class="fifo-warn">⚠ Este lote no es el siguiente en salir. Hay uno que vence el ${esc(date(first.expirationDate))} con ${first.currentQuantity} und.</p>`;
        }
        box.innerHTML = `${warn}<p>Se descontará así:</p><ol>${steps.map(s => `<li><b>${s.quantity}</b> und. del lote que vence el ${esc(date(s.lot.expirationDate))} (${esc(T.LOCATIONS[s.lot.location])}), quedan ${s.lot.currentQuantity - s.quantity}</li>`).join("")}</ol>
          <p>${r.type === "waste_wilted" ? "Pérdida" : "Valor usado"} al costo: <b>${money(total)}</b></p>`;
      } catch(x){ box.innerHTML = `<p class="fifo-warn">${esc(x.message)}</p>`; }
    }

    form.addEventListener("input", sync);
    form.addEventListener("change", e => { if(e.target.name === "type"){ fillProducts(); fillLots(); } sync(); });
    fillProducts(); fillLots(); sync();

    UI.onSubmit(form, async () => {
      const r = read();
      if(!Number.isFinite(r.quantity)) throw new Error("Escribe la cantidad.");
      let message;
      if(r.type === "adjustment"){
        await service.adjustLot({lotId:r.lotId, newQuantity:r.quantity, reason:r.reason});
        message = "Ajuste registrado.";
      } else {
        const res = await service.dispatch(r);
        message = `${r.type === "waste_wilted" ? "Merma" : "Salida"} registrada: ${r.quantity} und. en ${res.movements.length} lote(s).`;
      }
      layer.close();
      if(props.onSaved) props.onSaved(message);
    });
  };
})();
