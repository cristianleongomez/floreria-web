/* ============================================================
   FRESCURA Y STOCK (FIFO) · inventoryService
   Única puerta a los datos. La interfaz no toca localStorage.
   Todos los métodos son asíncronos para poder cambiar a una API sin
   tocar los componentes.

   Para conectar un backend (REST sobre SQLite o PostgreSQL), llama a
   inventoryService.useAdapter({ load, commit, replace }):
     load()                      -> {lots, movements, demo} | null
                                    ej. GET /inventory
     commit({lots, movements})   -> crea o actualiza esos lotes y agrega esos
                                    movimientos en UNA transacción
                                    ej. POST /inventory/commit
     replace(state)              -> reemplaza todo (restaurar o vaciar)
                                    ej. PUT /inventory
   Con varios usuarios, el servidor debe volver a comprobar el stock dentro
   de la transacción: el cálculo hecho en el navegador no basta.
   Los adaptadores usan fetch, que no funciona al abrir con doble clic.
   ============================================================ */
(function(){
  "use strict";
  const T = window.FifoTypes, E = window.FifoEngine;
  const KEY = "floristeria_fifo_v1";

  function uid(){
    if(window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  /* ---------- Validación contra los esquemas de fifo.types.js ---------- */
  function validate(obj, name){
    const s = T.SCHEMAS[name], bad = m => { throw new Error(`${name} no válido: ${m}.`); };
    if(!obj || typeof obj !== "object") bad("no es un objeto");
    s.required.forEach(k => { if(obj[k] === undefined) bad("falta " + k); });
    Object.keys(obj).forEach(k => {
      const r = s.properties[k], v = obj[k];
      if(!r) bad("campo desconocido " + k);
      if(r.type === "string" ? typeof v !== "string" : !Number.isFinite(v)) bad("tipo de " + k);
      if(r.type === "integer" && !Number.isInteger(v)) bad(k + " debe ser entero");
      if(r.minLength && v.length < r.minLength) bad(k + " está vacío");
      if(r.enum && !r.enum.includes(v)) bad("valor de " + k);
      if(r.minimum !== undefined && v < r.minimum) bad(k + " es menor que " + r.minimum);
      if(r.maximum !== undefined && v > r.maximum) bad(k + " es mayor que " + r.maximum);
      if(r.format === "date-time" && !(/^\d{4}-\d\d-\d\dT/.test(v) && !isNaN(Date.parse(v)))) bad("fecha en " + k);
    });
    return obj;
  }
  function validateState(d){
    if(!d || !Array.isArray(d.lots) || !Array.isArray(d.movements)) throw new Error("Los datos de frescura no tienen el formato esperado.");
    d.lots.forEach(l => { validate(l, "ProductLot"); if(l.currentQuantity > l.initialQuantity) throw new Error("ProductLot no válido: el stock supera lo ingresado."); });
    d.movements.forEach(m => validate(m, "StockMovement"));
    return {lots:d.lots, movements:d.movements, demo:!!d.demo};
  }

  /* ---------- Datos semilla: fechas relativas a hoy para ver todo el semáforo ---------- */
  function seed(now){
    const ago = days => { const d = new Date(now); d.setDate(d.getDate() - days); return d.toISOString(); };
    const mk = (sku, productName, category, location, initialQuantity, currentQuantity, unitCost, age, shelfLifeDays) => {
      const entryDate = ago(age);
      return E.withStatus({id:uid(), sku, productName, category, location, initialQuantity, currentQuantity, unitCost, entryDate, shelfLifeDays,
        expirationDate:E.expirationDate(entryDate, shelfLifeDays), status:"active"}, now);
    };
    const lots = [
      mk("ROS-ROJ-01", "Rosas rojas tallo largo", "flores_corte", "cuarto_frio", 60, 18, 1800, 6, 7),
      mk("ROS-ROJ-01", "Rosas rojas tallo largo", "flores_corte", "cuarto_frio", 80, 80, 1900, 2, 7),
      mk("GIR-AMA-01", "Girasoles", "flores_corte", "cuarto_frio", 30, 22, 2500, 4, 7),
      mk("LIR-BLA-01", "Lirios blancos", "flores_corte", "bodega", 24, 6, 3200, 9, 8),
      mk("FOL-EUC-01", "Eucalipto en ramas", "follaje", "cuarto_frio", 40, 31, 900, 3, 12),
      mk("ARR-PRI-01", "Ramo Primavera en vitrina", "arreglos_vitrina", "vitrina_principal", 4, 2, 28000, 4, 4),
      mk("ARR-ROM-01", "Arreglo romántico en vitrina", "arreglos_vitrina", "vitrina_principal", 3, 3, 42000, 1, 5),
      mk("INS-ESP-01", "Espuma floral hidratada", "insumos_perecederos", "bodega", 25, 20, 1500, 5, 30)
    ];
    const mv = (lot, type, quantity, reason) => ({id:uid(), lotId:lot.id, productName:lot.productName, type, quantity,
      financialImpact:(type === "waste_wilted" ? -1 : 1) * quantity * lot.unitCost, reason, createdAt:new Date(now).toISOString()});
    const movements = [
      mv(lots[0], "sale_fifo", 12, "Venta mostrador (ejemplo)"),
      mv(lots[5], "waste_wilted", 1, "Tallos marchitos en vitrina (ejemplo)")
    ];
    return {lots, movements, demo:true};
  }

  /* ---------- Adaptador por defecto: localStorage ---------- */
  const localAdapter = {
    async load(){
      const raw = localStorage.getItem(KEY);
      if(raw === null) return null;
      /* Si está dañado se lanza el error y NO se sobrescribe, para poder recuperarlo */
      try { return JSON.parse(raw); } catch(e){ throw new Error(`Los datos guardados en "${KEY}" están dañados. No se han modificado.`); }
    },
    async replace(state){
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch(e){ throw new Error("No se pudo guardar en este navegador (almacenamiento lleno o bloqueado)."); }
    },
    async commit(change){
      const state = await this.load() || {lots:[], movements:[]};
      change.lots.forEach(l => { const i = state.lots.findIndex(x => x.id === l.id); if(i < 0) state.lots.push(l); else state.lots[i] = l; });
      state.movements.push(...change.movements);
      await this.replace(state);
    }
  };
  let adapter = localAdapter;

  /* Las escrituras se ponen en fila para que dos clics seguidos no se pisen */
  let tail = Promise.resolve();
  const serial = fn => { const r = tail.then(fn); tail = r.catch(() => {}); return r; };

  const listeners = new Set();
  const notify = () => listeners.forEach(fn => { try { fn(); } catch(e){ console.error(e); } });

  async function read(){
    let d = await adapter.load();
    if(!d){ d = seed(Date.now()); await adapter.replace(d); }
    const state = validateState(d), now = Date.now();
    state.lots = state.lots.map(l => E.withStatus(l, now));
    return state;
  }

  const write = build => serial(async () => {
    const state = await read(), change = build(state, Date.now());
    change.lots.forEach(l => validate(l, "ProductLot"));
    change.movements.forEach(m => validate(m, "StockMovement"));
    await adapter.commit(change); notify();
    return change;
  });

  const clean = s => String(s == null ? "" : s).trim().replace(/\s+/g, " ");

  /* ---------- CSV (separador ";" y BOM para Excel en español) ---------- */
  function csv(head, rows){
    const cell = v => {
      let s = String(v == null ? "" : v);
      if(typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;   // evita fórmulas inyectadas
      return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return "﻿" + [head, ...rows].map(r => r.map(cell).join(";")).join("\r\n") + "\r\n";
  }

  window.inventoryService = Object.freeze({
    KEY,
    useAdapter(a){ adapter = a; notify(); },
    subscribe(fn){ listeners.add(fn); return () => listeners.delete(fn); },

    /** @returns {Promise<{lots:ProductLot[], movements:StockMovement[], demo:boolean}>} */
    getSnapshot: () => serial(read),

    /** Registra un lote. Calcula id, vencimiento y estado. */
    async createLot(input){
      const change = await write((state, now) => {
        const sku = clean(input.sku).toUpperCase(), productName = clean(input.productName);
        if(!sku || !productName) throw new Error("Escribe el SKU y el nombre del producto.");
        const other = state.lots.find(l => l.sku === sku && l.productName.toLowerCase() !== productName.toLowerCase());
        if(other) throw new Error(`El SKU ${sku} ya pertenece a “${other.productName}”. Usa ese nombre u otro SKU.`);
        const entry = new Date(input.entryDate || now), days = Number(input.shelfLifeDays), qty = Number(input.initialQuantity);
        if(isNaN(entry)) throw new Error("La fecha de ingreso no es válida.");
        if(entry.getTime() > now + 6e4) throw new Error("La fecha de ingreso no puede estar en el futuro.");
        if(!Number.isInteger(qty) || qty < 1) throw new Error("La cantidad debe ser un número entero mayor que cero.");
        if(!Number.isInteger(days) || days < 1 || days > 365) throw new Error("La vida útil debe estar entre 1 y 365 días.");
        const entryDate = entry.toISOString();
        return {movements:[], lots:[E.withStatus({id:uid(), sku, productName, category:input.category, location:input.location,
          initialQuantity:qty, currentQuantity:qty, unitCost:Number(input.unitCost), entryDate, shelfLifeDays:days,
          expirationDate:E.expirationDate(entryDate, days), status:"active"}, now)]};
      });
      return change.lots[0];
    },

    /** Venta o merma. @param {DispatchRequest} req */
    dispatch: req => write((state, now) => E.applyDispatch(state.lots, Object.assign({}, req, {reason:clean(req.reason)}), now, uid)),

    /** Ajuste por conteo físico: {lotId, newQuantity, reason} */
    adjustLot: req => write((state, now) => E.applyAdjustment(state.lots, Object.assign({}, req, {reason:clean(req.reason)}), now, uid)),

    /** Borra todo (para quitar los datos de ejemplo y empezar con los reales) */
    clearAll: () => serial(async () => { await adapter.replace({lots:[], movements:[], demo:false}); notify(); }),

    exportAll: () => serial(read),
    /** Comprueba un respaldo sin guardarlo */
    checkBackup(data){ validateState(data); },
    importAll: data => serial(async () => { await adapter.replace(validateState(data)); notify(); }),

    async exportLotsCSV(){
      const {lots} = await serial(read), now = Date.now();
      return csv(["SKU","Producto","Categoría","Ubicación","Cantidad inicial","Cantidad actual","Costo unitario (COP)","Valor en stock (COP)","Ingreso","Vida útil (días)","Vence","Días restantes","Semáforo","Estado","ID de lote"],
        E.sortFifo(lots).map(l => [l.sku, l.productName, T.CATEGORIES[l.category], T.LOCATIONS[l.location], l.initialQuantity, l.currentQuantity, l.unitCost, l.currentQuantity * l.unitCost,
          l.entryDate, l.shelfLifeDays, l.expirationDate, E.daysRemaining(l, now), E.LEVELS[E.freshness(l, now)].label, T.STATUSES[l.status], l.id]));
    },
    /** @param {MovementFilters} [filters] */
    async exportMovementsCSV(filters){
      const {lots, movements} = await serial(read), byId = new Map(lots.map(l => [l.id, l]));
      return csv(["Fecha","SKU","Producto","Tipo","Cantidad","Impacto al costo (COP)","Motivo","ID de lote"],
        E.filterMovements(movements, filters || {range:"all"}, Date.now()).map(m => [m.createdAt, (byId.get(m.lotId) || {}).sku, m.productName, T.MOVEMENT_TYPES[m.type], m.quantity, m.financialImpact, m.reason, m.lotId]));
    }
  });
})();
