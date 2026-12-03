/* ============================================================
   PROMOS · promosService
   Única puerta a los datos. Las vistas no tocan localStorage.
   Todos los métodos son asíncronos para poder cambiar a una API sin
   tocar las vistas.

   Este es el modo local (localStorage). Con config/servidor.js completo,
   services/promosSupabase.js lo reemplaza con la misma interfaz.
   ============================================================ */
(function(){
  "use strict";
  const L = window.PromosLogica;
  const KEY = "floristeria_promos_v1";

  const uid = () => "pr-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);

  /* Deja solo los campos conocidos, con su tipo */
  function normalizar(p){
    return {id:String(p.id || ""), titulo:L.linea(p.titulo), tipo:String(p.tipo || ""), etiqueta:L.linea(p.etiqueta),
      emoji:String(p.emoji || "").trim() || "💐", descripcion:String(p.descripcion || "").trim(),
      precio:Number(p.precio), precioNormal:Number(p.precioNormal), stock:Number(p.stock),
      inicia:String(p.inicia || ""), cierra:String(p.cierra || ""), boton:L.linea(p.boton) || "Reservar ahora",
      activa:!!p.activa, demo:!!p.demo};
  }
  function exigirPromo(p){
    const e = L.validarPromo(p);
    if(e.length){ const x = new Error(e.map(i => i.mensaje).join(" ")); x.errores = e; throw x; }
    return p;
  }
  function revisarEstado(d){
    if(!d || !Array.isArray(d.promos)) throw new Error("Los datos de promos no tienen el formato esperado.");
    const ids = new Set();
    return {promos:d.promos.map(x => {
      const p = exigirPromo(normalizar(x || {}));
      if(!p.id || ids.has(p.id)) throw new Error("Hay promos sin identificador o repetidas.");
      ids.add(p.id); return p;
    })};
  }

  function semilla(ahora){
    return {promos:PROMOS_DEMO.map((d, i) => normalizar(Object.assign({}, d, {id:"pr-demo-" + (i + 1), demo:true,
      cierra:d.cierraEnHoras ? new Date(+ahora + d.cierraEnHoras * 3600000).toISOString() : ""})))};
  }

  const localAdapter = {
    async load(){
      const raw = localStorage.getItem(KEY);
      if(raw === null) return null;
      /* Si está dañado se lanza el error y NO se sobrescribe, para poder recuperarlo */
      try { return JSON.parse(raw); } catch(e){ throw new Error(`Los datos guardados en "${KEY}" están dañados. No se han modificado.`); }
    },
    async save(estado){
      try { localStorage.setItem(KEY, JSON.stringify(estado)); }
      catch(e){ throw new Error("No se pudo guardar en este navegador (sin espacio o almacenamiento bloqueado)."); }
    }
  };
  const adapter = localAdapter;

  /* ---------- Cola: una operación a la vez, siempre sobre los datos recién leídos ---------- */
  let cola = Promise.resolve();
  const enCola = fn => { const r = cola.then(fn); cola = r.catch(() => {}); return r; };

  async function leer(){
    const d = await adapter.load();
    if(d !== null && d !== undefined) return revisarEstado(d);
    const nuevo = semilla(new Date());
    await adapter.save(nuevo);
    return nuevo;
  }

  const oyentes = new Set();
  const avisar = () => oyentes.forEach(fn => { try { fn(); } catch(e){ console.error(e); } });

  /* Lee, aplica el cambio, guarda y avisa a las vistas */
  const cambiar = fn => enCola(async () => { const est = await leer(), r = fn(est); await adapter.save(est); return r; }).then(r => { avisar(); return r; });

  const buscar = (est, id) => { const p = est.promos.find(x => x.id === id); if(!p) throw new Error("Esa promo ya no existe."); return p; };
  const copia = p => Object.assign({}, p);
  const limitar = n => Math.min(L.MAX_STOCK, Math.max(0, Math.round(Number(n) || 0)));

  const service = {
    KEY, remoto:false,
    utiles:Object.freeze({normalizar, exigirPromo, semilla}),
    list:() => enCola(async () => (await leer()).promos.map(copia)),

    /** Crea (sin id) o actualiza (con id). Solo se cambian los campos recibidos. */
    save:datos => cambiar(est => {
      const previa = datos.id ? buscar(est, datos.id) : null;
      const p = exigirPromo(normalizar(Object.assign({activa:true}, previa, datos, {id:previa ? previa.id : uid(), demo:false})));
      if(previa) est.promos[est.promos.indexOf(previa)] = p; else est.promos.unshift(p);
      return copia(p);
    }),
    setActive:(id, activa) => cambiar(est => { const p = buscar(est, id); p.activa = !!activa; return copia(p); }),
    setStock:(id, n) => cambiar(est => { const p = buscar(est, id); p.stock = limitar(n); return copia(p); }),
    adjustStock:(id, delta) => cambiar(est => { const p = buscar(est, id); p.stock = limitar(p.stock + delta); return copia(p); }),
    remove:id => cambiar(est => { est.promos.splice(est.promos.indexOf(buscar(est, id)), 1); }),

    /** Comprueba vigencia y stock con los datos actuales y descuenta las unidades. */
    reserve:(id, reserva) => cambiar(est => {
      const p = buscar(est, id);
      if(L.estado(p, Date.now()) !== "activa") throw new Error("Esta promo ya no está disponible.");
      const e = L.validarReserva(reserva, p.stock);
      if(e.length){ const x = new Error(e.map(i => i.mensaje).join(" ")); x.errores = e; throw x; }
      p.stock -= reserva.cantidad;
      return copia(p);
    }),

    /* Reemplaza todo sin leer lo anterior: también sirve si los datos están dañados */
    resetDemo:() => enCola(() => adapter.save(semilla(new Date()))).then(avisar),

    exportAll:() => enCola(leer),
    checkBackup:d => { revisarEstado(d); },
    importAll:d => { const limpio = revisarEstado(d); return enCola(() => adapter.save(limpio)).then(avisar); },

    subscribe(fn){ oyentes.add(fn); return () => oyentes.delete(fn); }
  };

  /* Cambios hechos en otra pestaña del mismo navegador */
  window.addEventListener("storage", e => { if(e.key === KEY || e.key === null) avisar(); });

  window.promosService = Object.freeze(service);
})();
