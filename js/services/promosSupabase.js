/* ============================================================
   PROMOS · servicio con servidor (Supabase, por su API REST, sin librerías)
   Si config/servidor.js está completo, reemplaza a window.promosService con
   la misma interfaz; si está vacío, no hace nada y se usa el modo local.
   Permisos, vigencia y stock los decide la base de datos (servidor/supabase.sql).
   ============================================================ */
(function(){
  "use strict";
  const local = window.promosService, L = window.PromosLogica;
  const cfg = typeof SUPABASE !== "undefined" ? SUPABASE : {};
  const URL_BASE = String(cfg.url || "").trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const CLAVE = String(cfg.clave || "").trim();
  if(!local || !URL_BASE || !CLAVE) return;

  const SESION = "floristeria_srv_sesion";                  // sessionStorage: se borra al cerrar la pestaña
  const MAX_POR_RESERVA = 10;                               // el mismo tope que public.reservar
  const {normalizar, exigirPromo, semilla} = local.utiles;

  /* Una clave secreta publicada daría control total: se rechaza */
  function esSecreta(k){
    if(k.startsWith("sb_secret_")) return true;
    try { return JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; } catch(e){ return false; }
  }
  const bloqueo = esSecreta(CLAVE) ? "La clave de config/servidor.js es SECRETA. Quítala, cámbiala en Supabase y usa la publishable key." : "";
  if(bloqueo) console.error(bloqueo);

  const oyentes = new Set();
  const avisar = () => oyentes.forEach(fn => { try { fn(); } catch(e){ console.error(e); } });

  /* ---------- Sesión del administrador ---------- */
  let sesion = null;
  try { sesion = JSON.parse(sessionStorage.getItem(SESION) || "null"); } catch(e){}
  function guardarSesion(s){
    sesion = s;
    try { s ? sessionStorage.setItem(SESION, JSON.stringify(s)) : sessionStorage.removeItem(SESION); } catch(e){}
  }
  const aSesion = (d, email) => ({email:email || (d.user && d.user.email) || "", token:d.access_token, refresco:d.refresh_token, vence:Date.now() + (d.expires_in || 3600) * 1000});

  /* ---------- Peticiones ---------- */
  async function http(ruta, {method = "GET", body, token, prefer} = {}){
    if(bloqueo) throw new Error(bloqueo);
    const headers = {apikey:CLAVE};
    if(token) headers.Authorization = "Bearer " + token;    // sin sesión basta con apikey
    if(body !== undefined) headers["Content-Type"] = "application/json";
    if(prefer) headers.Prefer = prefer;
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 12000);
    let res, texto;
    try { res = await fetch(URL_BASE + ruta, {method, headers, body:body === undefined ? undefined : JSON.stringify(body), signal:corte.signal, cache:"no-store"}); texto = await res.text(); }
    catch(e){ throw new Error("No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo."); }
    finally { clearTimeout(reloj); }
    let datos = null; try { datos = texto ? JSON.parse(texto) : null; } catch(e){}
    if(res.ok) return datos;
    const codigo = datos && datos.code;
    const x = new Error(codigo === "P0001" ? datos.message                       // mensajes propios de supabase.sql
      : codigo === "42501" || res.status === 403 ? "No tienes permiso para hacer este cambio."
      : `El servidor no pudo completar la operación (error ${res.status}).`);
    x.status = res.status; x.detalle = datos;
    if(codigo !== "P0001") console.error("Supabase:", res.status, datos);
    throw x;
  }

  let renovando = null;
  async function tokenVigente(){
    if(!sesion) return null;
    if(Date.now() < sesion.vence - 60000) return sesion.token;
    /* Una sola renovación a la vez: el token de refresco solo sirve una vez */
    renovando = renovando || http("/auth/v1/token?grant_type=refresh_token", {method:"POST", body:{refresh_token:sesion.refresco}})
      .then(d => { guardarSesion(aSesion(d, sesion && sesion.email)); return sesion.token; })
      .catch(e => { if(e.status >= 400 && e.status < 500){ guardarSesion(null); return null; } throw e; })
      .finally(() => { renovando = null; });
    return renovando;
  }

  /* Lo que cualquiera puede pedir: usa la sesión si la hay y sigue sin ella si venció */
  async function publico(ruta, opciones){
    const token = await tokenVigente();
    try { return await http(ruta, Object.assign({}, opciones, {token})); }
    catch(e){ if(e.status !== 401 || !token) throw e; guardarSesion(null); return http(ruta, opciones); }
  }
  async function admin(ruta, opciones){
    const token = await tokenVigente();
    const fin = () => { guardarSesion(null); setTimeout(avisar); return new Error("Tu sesión del servidor terminó. Vuelve a entrar."); };
    if(!token) throw fin();
    try { return await http(ruta, Object.assign({}, opciones, {token})); }
    catch(e){ if(e.status === 401) throw fin(); throw e; }
  }

  /* ---------- Fila de la base de datos <-> promo ---------- */
  const COLUMNAS = {titulo:"titulo", tipo:"tipo", etiqueta:"etiqueta", emoji:"emoji", descripcion:"descripcion", precio:"precio", precioNormal:"precio_normal",
    stock:"stock", inicia:"inicia", cierra:"cierra", boton:"boton", activa:"activa", demo:"demo"};
  const deFila = f => normalizar(Object.assign({}, f, {precioNormal:f.precio_normal}));
  function aFila(p, campos){
    const f = {};
    campos.forEach(k => { if(COLUMNAS[k]) f[COLUMNAS[k]] = (k === "inicia" || k === "cierra") ? p[k] || null : p[k]; });
    return f;
  }
  const filtro = id => "id=eq." + encodeURIComponent(id);
  const rpc = nombre => "/rest/v1/rpc/" + nombre;
  const hecho = r => { avisar(); return r; };

  async function una(id){
    const filas = await admin(`/rest/v1/promos?select=*&${filtro(id)}`);
    if(!filas.length) throw new Error("Esa promo ya no existe.");
    return deFila(filas[0]);
  }
  async function cambiar(id, fila){
    const filas = await admin(`/rest/v1/promos?${filtro(id)}`, {method:"PATCH", body:fila, prefer:"return=representation"});
    if(!filas.length) throw new Error("No se guardó: la promo ya no existe o no tienes permiso.");
    return deFila(filas[0]);
  }
  const limitar = n => Math.min(L.MAX_STOCK, Math.max(0, Math.round(Number(n) || 0)));

  const service = {
    remoto:true, maxPorReserva:MAX_POR_RESERVA,

    list:async () => (await publico("/rest/v1/promos?select=*&order=creado.desc,id.asc")).map(deFila),

    async save(datos){
      const previa = datos.id ? await una(datos.id) : null;
      const id = previa ? previa.id : "pr-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
      const p = exigirPromo(normalizar(Object.assign({activa:true}, previa, datos, {id, demo:false})));
      if(previa) return hecho(await cambiar(id, aFila(p, [...Object.keys(datos), "demo"])));  // solo lo recibido: no pisa el stock
      const filas = await admin("/rest/v1/promos", {method:"POST", body:Object.assign({id}, aFila(p, Object.keys(COLUMNAS))), prefer:"return=representation"});
      return hecho(deFila(filas[0]));
    },
    setActive:async (id, activa) => hecho(await cambiar(id, {activa:!!activa})),
    setStock:async (id, n) => hecho(await cambiar(id, {stock:limitar(n)})),
    adjustStock:async (id, delta) => hecho(deFila(await admin(rpc("ajustar_stock"), {method:"POST", body:{p_id:id, p_delta:delta}}))),
    async remove(id){
      const filas = await admin(`/rest/v1/promos?${filtro(id)}`, {method:"DELETE", prefer:"return=representation"});
      if(!filas.length) throw new Error("No se eliminó: la promo ya no existe o no tienes permiso.");
      avisar();
    },

    async reserve(id, r){
      try { return hecho(deFila(await publico(rpc("reservar"), {method:"POST", body:{p_id:id, p_nombre:r.nombre, p_telefono:r.telefono, p_cantidad:r.cantidad, p_hora:r.hora || "", p_nota:r.nota || ""}}))); }
      catch(e){ if(e.detalle && e.detalle.code === "P0001") setTimeout(avisar); throw e; }   // el stock pudo cambiar: se vuelve a leer
    },

    reservas:() => admin("/rest/v1/reservas?select=*&order=creado.desc&limit=50"),
    async anularReserva(id){ await admin(rpc("anular_reserva"), {method:"POST", body:{p_id:id}}); avisar(); },

    async resetDemo(){
      await admin(rpc("reemplazar_promos"), {method:"POST", body:{p_promos:semilla(new Date()).promos.map(p => Object.assign({id:p.id}, aFila(p, Object.keys(COLUMNAS))))}});
      avisar();
    },

    /* El respaldo del panel no incluye el servidor, y restaurar uno antiguo no debe pisar lo publicado */
    exportAll:async () => null, checkBackup:() => {}, importAll:async () => {},

    sesion:() => sesion ? {email:sesion.email} : null,
    async entrar(email, contrasena){
      let d;
      try { d = await http("/auth/v1/token?grant_type=password", {method:"POST", body:{email, password:contrasena}}); }
      catch(e){ throw e.status === 400 ? new Error("Correo o contraseña incorrectos (o el correo no está confirmado).") : e; }
      if(await http(rpc("es_admin"), {method:"POST", body:{}, token:d.access_token}) !== true) throw new Error("Esa cuenta no está autorizada para administrar las promos.");
      guardarSesion(aSesion(d, email)); avisar();
    },
    async salir(){
      const s = sesion; if(!s) return;
      guardarSesion(null); avisar();
      try { await http("/auth/v1/logout?scope=local", {method:"POST", token:s.token}); } catch(e){}
    },

    subscribe(fn){ oyentes.add(fn); return () => oyentes.delete(fn); }
  };

  /* Los cambios hechos en otros dispositivos se consultan cada minuto con el catálogo a la vista */
  const alDia = () => { if(!document.hidden && location.hash === "#promos") avisar(); };
  setInterval(alDia, 60000);
  document.addEventListener("visibilitychange", alDia);

  window.promosService = Object.freeze(service);
})();
