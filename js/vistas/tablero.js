/* ============================================================
   TABLERO "GLASSY" DEL PANEL y vistas de ejemplo
   Lo usa logica/admin.js. Solo dibuja: no guarda nada.
   Los datos de ejemplo nunca se escriben en localStorage.
   ============================================================ */
(function(){
  "use strict";
  const ico = window.DJIconos;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const corto = n => n >= 1e6 ? "$" + (n / 1e6).toLocaleString("es-CO",{maximumFractionDigits:1}) + " M" : n >= 1e3 ? "$" + Math.round(n / 1e3) + " mil" : "$" + Math.round(n);
  const MESES = 12;

  /* Ventas de ejemplo (COP), del mes más antiguo al actual */
  const DEMO = {
    ventas:[1180000,1650000,1420000,1890000,2760000,2100000,1980000,2240000,2610000,2380000,2950000,3320000],
    pedidos:[18,24,21,27,41,30,28,33,38,35,43,47],
    cola:6, porCobrar:486000, clientes:84, nuevos:11, despachados:385, cancelados:22
  };

  /* Los últimos 12 meses, terminando en el actual */
  function meses(ahora){
    return Array.from({length:MESES}, (_, i) => {
      const d = new Date(ahora.getFullYear(), ahora.getMonth() - (MESES - 1 - i), 1);
      return {y:d.getFullYear(), m:d.getMonth(), corto:d.toLocaleDateString("es-CO",{month:"short"}).replace(".",""), largo:d.toLocaleDateString("es-CO",{month:"long",year:"numeric"}), total:0, n:0};
    });
  }

  function cifras(d){
    const ahora = new Date(), serie = meses(ahora), demo = !d.pedidos.length;
    if(demo){
      serie.forEach((s, i) => { s.total = DEMO.ventas[i]; s.n = DEMO.pedidos[i]; });
      return {demo, serie, cola:DEMO.cola, porCobrar:DEMO.porCobrar, clientes:DEMO.clientes, nuevos:DEMO.nuevos, despachados:DEMO.despachados, cancelados:DEMO.cancelados, ventas:DEMO.ventas.reduce((a, b) => a + b, 0)};
    }
    const hechos = d.pedidos.filter(p => p.estado === "Despachado");
    hechos.forEach(p => {
      const f = new Date(p.despachado || p.creado), s = serie.find(x => x.y === f.getFullYear() && x.m === f.getMonth());
      if(s){ s.total += p.total || 0; s.n++; }
    });
    const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1).getTime();
    return {demo, serie,
      cola:d.cola.length, porCobrar:d.cola.reduce((a, p) => a + (p.total || 0), 0),
      clientes:d.clientes.length, nuevos:d.clientes.filter(c => c.pedidos[0].creado >= inicioMes).length,
      despachados:hechos.length, cancelados:d.pedidos.filter(p => p.estado === "Cancelado").length,
      ventas:hechos.reduce((a, p) => a + (p.total || 0), 0)};
  }

  /* ---------- Gráficas (SVG / HTML, una sola serie) ---------- */
  function techo(v){
    if(v <= 0) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(v))), k = v / e;
    return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 4 ? 4 : k <= 5 ? 5 : 10) * e;
  }
  function barras(serie){
    const max = Math.max(...serie.map(s => s.total)), top = techo(max);
    if(!max) return `<div class="empty dj-sin">Aún no hay ventas despachadas en los últimos 12 meses.</div>`;
    return `<div class="dj-chart">
      <div class="dj-eje" aria-hidden="true"><span>${corto(top)}</span><span>${corto(top / 2)}</span><span>$0</span></div>
      <div class="dj-bars">${serie.map((s, i) => `<button type="button" class="dj-bar${i === serie.length - 1 ? " hoy" : ""}" style="--h:${(s.total / top).toFixed(3)};--i:${i}" aria-label="${esc(s.largo)}: ${money(s.total)}, ${s.n} pedidos">
        <i></i><span class="dj-mes" aria-hidden="true">${esc(s.corto)}</span><span class="dj-tip" aria-hidden="true"><b>${money(s.total)}</b>${esc(s.largo)} · ${s.n} pedido(s)</span></button>`).join("")}</div>
    </div>
    <details class="dj-tabla"><summary>Ver como tabla</summary><div class="tblw"><table class="tbl"><thead><tr><th>Mes</th><th>Pedidos</th><th>Ventas</th></tr></thead><tbody>${serie.map(s => `<tr><td>${esc(s.largo)}</td><td>${s.n}</td><td>${money(s.total)}</td></tr>`).join("")}</tbody></table></div></details>`;
  }
  const medidor = pct => `<svg class="dj-medidor" viewBox="0 0 120 68" aria-hidden="true"><path d="M10 60a50 50 0 0 1 100 0" class="fondo"/><path d="M10 60a50 50 0 0 1 100 0" class="valor" pathLength="100" stroke-dasharray="${pct} 100"${pct ? "" : ` style="display:none"`}/></svg>`;
  const mini = serie => { const max = Math.max(1, ...serie.map(s => s.n)); return `<div class="dj-mini" aria-hidden="true">${serie.map(s => `<i style="--h:${Math.max(4, s.n / max * 100).toFixed(0)}%"></i>`).join("")}</div>`; };

  const kpi = (demo, icono, titulo, valor, pie, extra) => `<article class="dj-kpi">
    <header><small>${titulo}</small><span class="dj-kpi-ico">${ico(icono)}</span></header>
    ${demo ? `<span>${sello}</span>` : ""}${extra || ""}<b>${valor}</b><p>${pie}</p></article>`;

  const sello = `<span class="dj-sello">Datos de ejemplo</span>`;

  /* ---------- Resumen ---------- */
  function resumen(d){
    const c = cifras(d), hoy = new Date(), mes = c.serie[MESES - 1], previo = c.serie[MESES - 2];
    const cambio = previo.total ? Math.round((mes.total - previo.total) / previo.total * 100) : null;
    const cerrados = c.despachados + c.cancelados, tasa = cerrados ? Math.round(c.despachados / cerrados * 100) : 0;
    const anual = c.serie.reduce((a, s) => a + s.total, 0), pedidosAnio = c.serie.reduce((a, s) => a + s.n, 0);
    const fecha = hoy.toLocaleDateString("es-CO",{weekday:"long",day:"numeric",month:"long"});
    return `
    <section class="dj-hero" aria-label="Bienvenida">
      <div class="dj-hero-txt">
        <p>${esc(fecha.charAt(0).toUpperCase() + fecha.slice(1))} · esto pasa hoy en la tienda</p>
        <h3>¡Hola de nuevo, ${esc(d.usuario)}!</h3>
        <div class="dj-hero-acc">
          <button type="button" class="dj-chipbtn" data-dj="pedido">${ico("mas")}Nuevo pedido</button>
          <button type="button" class="dj-chipbtn" data-dj="arreglo">${ico("flor")}Nuevo arreglo</button>
        </div>
        <ul class="dj-hero-datos">
          <li><b>${c.cola}</b> en cola${c.demo ? " (ejemplo)" : ""}</li><li><b>${c.nuevos}</b> clientes nuevos este mes${c.demo ? " (ejemplo)" : ""}</li><li><b>${d.bajos.length}</b> productos por reponer</li>
        </ul>
      </div>
      <div class="dj-hero-card">
        <small>Por entregar ${c.demo ? sello : ""}</small>
        <b>${money(c.porCobrar)}</b>
        <p>${c.cola} pedido(s) en cola · ${money(mes.total)} despachado este mes</p>
      </div>
    </section>

    <div class="dj-grid">
      <article class="dj-kpi dj-ventas">
        <header><small>Ventas despachadas · 12 meses</small>${c.demo ? sello : ""}</header>
        <div class="dj-total"><b>${money(anual)}</b>${cambio === null ? "" : `<span class="dj-delta${cambio < 0 ? " baja" : ""}">${cambio < 0 ? "▼" : "▲"} ${Math.abs(cambio)} % vs. mes anterior</span>`}</div>
        ${barras(c.serie)}
      </article>
      ${kpi(c.demo, "usuarios", "Clientes", c.clientes, `${c.nuevos} nuevos este mes`)}
      ${kpi(c.demo, "bolsa", "Pedidos entregados", c.despachados, `${pedidosAnio} en los últimos 12 meses`, mini(c.serie))}
      ${kpi(c.demo, "sube", "Pedidos completados", cerrados ? tasa + " %" : "—", cerrados ? `${c.despachados} entregados · ${c.cancelados} cancelados` : "Sin pedidos cerrados todavía", medidor(tasa))}
      ${kpi(c.demo, "recibo", "Pedido promedio", money(c.despachados ? Math.round(c.ventas / c.despachados) : 0), "Total despachado ÷ pedidos entregados")}
    </div>
    ${c.demo ? `<p class="dj-aviso">Todavía no hay pedidos en este navegador: las cifras de ventas, clientes y pedidos marcadas como ejemplo son ficticias, no se guardan y desaparecen con el primer pedido real. El inventario y la cola de abajo sí son los tuyos.</p>` : ""}`;
  }

  /* ---------- Vistas de ejemplo para secciones vacías (sin botones ni guardado) ---------- */
  const marco = (titulo, cuerpo) => `<div class="dj-ejemplo"><header><b>${titulo}</b>${sello}</header>${cuerpo}</div>`;
  const EJEMPLOS = {
    pedidos:() => marco("Así se verá la cola de pedidos y sus clientes", `<ul class="dj-lista">${[
      ["1","Laura Gómez","Ramo de rosas rojas + tarjeta · Domicilio, mañana","$ 52.000","Pendiente","p-pend"],
      ["2","Andrés Rojas","Caja de regalo (3 artículos) · Recoge en tienda","$ 118.000","En preparación","p-prep"],
      ["3","Marcela Díaz","Ramo mixto del jardín · Domicilio, tarde","$ 95.000","Pendiente","p-pend"]
    ].map(p => `<li><i>${p[0]}</i><span><b>${p[1]}</b><small>${p[2]}</small></span><em>${p[3]}</em><span class="pill ${p[5]}">${p[4]}</span></li>`).join("")}</ul>`),
    mensajes:() => marco("Así se verán los mensajes", `<ul class="dj-lista">${[
      ["LG","Laura Gómez","¿Pueden entregar el sábado antes de las 10 a. m.?"],
      ["AR","Andrés Rojas","Me gustaría el ramo eterno lila en tamaño grande."]
    ].map(m => `<li><i>${m[0]}</i><span><b>${m[1]}</b><small>${m[2]}</small></span></li>`).join("")}</ul>`),
    galeria:() => marco("Así se verá la galería", `<div class="dj-fotos">${[["🌹","Rosas rojas"],["🌻","Girasoles"],["🌷","Tulipanes"],["💐","Hortensias"],["🪴","Suculentas"],["🌸","Lirios"]].map(f => `<figure><span aria-hidden="true">${f[0]}</span><figcaption>${f[1]}</figcaption></figure>`).join("")}</div>`)
  };

  window.DJTablero = {resumen, ejemplo:k => EJEMPLOS[k] ? EJEMPLOS[k]() : ""};
})();
