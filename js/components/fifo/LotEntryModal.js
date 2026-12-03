/* ============================================================
   LotEntryModal · Ingreso rápido de lotes o arreglos armados
   ============================================================ */
(function(){
  "use strict";
  const UI = window.FifoUI, T = window.FifoTypes, E = window.FifoEngine, service = window.inventoryService, {esc} = UI;

  const localInput = ts => { const d = new Date(ts); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

  /** @param {{lots:ProductLot[], onSaved?:(lot:ProductLot)=>void}} props */
  UI.openLotEntry = props => {
    /* Último lote de cada SKU, para completar el formulario */
    const known = new Map([...props.lots].sort((a, b) => Date.parse(a.entryDate) - Date.parse(b.entryDate)).map(l => [l.sku, l]));
    const layer = UI.openLayer(`${UI.head("Registrar ingreso")}
      <form id="fifo-f-lot" autocomplete="off">
        <div class="f2">
          <div class="fld"><label for="fl-sku">SKU</label><input id="fl-sku" name="sku" list="fl-skus" required placeholder="ROS-ROJ-01" autocapitalize="characters" data-autofocus>
            <datalist id="fl-skus">${[...known.values()].map(l => `<option value="${esc(l.sku)}">${esc(l.productName)}</option>`).join("")}</datalist></div>
          <div class="fld"><label for="fl-name">Producto o arreglo</label><input id="fl-name" name="productName" required placeholder="Rosas rojas tallo largo"></div>
        </div>
        <div class="f2">
          <div class="fld"><label for="fl-cat">Categoría</label><select id="fl-cat" name="category">${UI.options(T.CATEGORIES, "flores_corte")}</select></div>
          <div class="fld"><label for="fl-loc">Ubicación</label><select id="fl-loc" name="location">${UI.options(T.LOCATIONS, "cuarto_frio")}</select></div>
        </div>
        <div class="f2">
          <div class="fld"><label for="fl-qty">Cantidad</label><input id="fl-qty" name="initialQuantity" type="number" min="1" step="1" required inputmode="numeric"></div>
          <div class="fld"><label for="fl-cost">Costo unitario (COP)</label><input id="fl-cost" name="unitCost" type="number" min="0" step="1" required inputmode="numeric"></div>
        </div>
        <div class="f2">
          <div class="fld"><label for="fl-date">Fecha y hora de ingreso</label><input id="fl-date" name="entryDate" type="datetime-local" required value="${localInput(Date.now())}" max="${localInput(Date.now())}"></div>
          <div class="fld"><label for="fl-life">Vida útil (días)</label><input id="fl-life" name="shelfLifeDays" type="number" min="1" max="365" step="1" required value="${T.DEFAULT_SHELF_LIFE.flores_corte}"></div>
        </div>
        <p class="fifo-preview" id="fl-prev" aria-live="polite"></p>
        <div class="actions fifo-end"><button type="button" class="btn ghost" data-close>Cancelar</button><button type="submit" class="btn">Guardar lote</button></div>
        <div class="err" role="alert"></div>
      </form>`, {label:"Registrar ingreso"});

    const form = layer.el.querySelector("form"), f = form.elements;
    let lifeTouched = false;
    function preview(){
      const when = new Date(f.entryDate.value), days = Number(f.shelfLifeDays.value);
      form.querySelector("#fl-prev").textContent = !isNaN(when) && Number.isInteger(days) && days > 0 && days <= 365
        ? "Vence el " + new Date(E.expirationDate(when.toISOString(), days)).toLocaleDateString("es-CO",{weekday:"long", day:"numeric", month:"long"}) + "."
        : "";
    }
    form.addEventListener("input", e => {
      if(e.target.name === "shelfLifeDays") lifeTouched = true;
      preview();
    });
    form.addEventListener("change", e => {
      if(e.target.name === "category" && !lifeTouched) f.shelfLifeDays.value = T.DEFAULT_SHELF_LIFE[e.target.value];
      if(e.target.name === "sku"){
        const l = known.get(e.target.value.trim().toUpperCase());
        if(l){ f.productName.value = l.productName; f.category.value = l.category; f.location.value = l.location; f.unitCost.value = l.unitCost; f.shelfLifeDays.value = l.shelfLifeDays; }
      }
      preview();
    });
    preview();

    UI.onSubmit(form, async data => {
      const input = Object.fromEntries(data);
      if(String(input.unitCost).trim() === "") throw new Error("Escribe el costo unitario.");
      const lot = await service.createLot(input);
      layer.close();
      if(props.onSaved) props.onSaved(lot);
    });
  };
})();
