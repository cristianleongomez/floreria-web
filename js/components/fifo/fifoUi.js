/* ============================================================
   FRESCURA Y STOCK (FIFO) · Ayudas de interfaz compartidas
   Crea window.FifoUI, donde se registran los demás componentes.
   ============================================================ */
(function(){
  "use strict";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n || 0);
  const date = v => new Date(v).toLocaleDateString("es-CO",{day:"2-digit",month:"short"});
  const dateTime = v => new Date(v).toLocaleString("es-CO",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
  const options = (map, selected) => Object.entries(map).map(([k, v]) => `<option value="${esc(k)}"${k === selected ? " selected" : ""}>${esc(v)}</option>`).join("");

  function download(name, text){
    const url = URL.createObjectURL(new Blob([text], {type:"text/csv;charset=utf-8"})), a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* Capas (modales y panel lateral). Van en <body>, fuera de #adm, porque
     logica/admin.js reenvía los formularios y dentro del panel se enviarían dos veces. */
  const stack = [];
  const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled])';

  function openLayer(html, opts){
    const o = opts || {}, back = document.activeElement, el = document.createElement("div");
    el.className = "fifo-layer" + (o.drawer ? " fifo-layer--drawer" : "");
    el.innerHTML = `<div class="${o.drawer ? "fifo-drawer" : "fifo-modal"}" role="dialog" aria-modal="true" aria-label="${esc(o.label || "")}" tabindex="-1">${html}</div>`;
    const box = el.firstElementChild;
    function close(){
      const i = stack.indexOf(api); if(i < 0) return;
      stack.splice(i, 1); el.remove();
      if(o.onClose) o.onClose();
      if(back && back.isConnected) back.focus();
    }
    const api = {el:box, close};
    el.addEventListener("click", e => { if(e.target === el || e.target.closest("[data-close]")) close(); });
    el.addEventListener("keydown", e => {
      if(e.key !== "Tab") return;
      const f = [...box.querySelectorAll(FOCUSABLE)].filter(x => x.offsetParent !== null); if(!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if(e.shiftKey && (document.activeElement === first || document.activeElement === box)){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    });
    document.body.appendChild(el); stack.push(api);
    (box.querySelector("[data-autofocus]") || box).focus();
    return api;
  }

  const closeAll = () => [...stack].reverse().forEach(l => l.close());
  document.addEventListener("keydown", e => { if(e.key === "Escape" && stack.length) stack[stack.length - 1].close(); });
  window.addEventListener("hashchange", closeAll);

  const head = title => `<div class="fifo-head"><h3>${esc(title)}</h3><button type="button" class="fifo-x" data-close aria-label="Cerrar">✕</button></div>`;

  function confirm(message, yes){
    return new Promise(resolve => {
      let ok = false;
      const layer = openLayer(`${head("Confirmar")}<p class="fifo-text">${esc(message)}</p>
        <div class="actions fifo-end"><button type="button" class="btn ghost sm" data-close data-autofocus>Cancelar</button><button type="button" class="btn sm" data-yes>${esc(yes || "Sí, continuar")}</button></div>`,
        {label:"Confirmar", onClose:() => resolve(ok)});
      layer.el.querySelector("[data-yes]").addEventListener("click", () => { ok = true; layer.close(); });
    });
  }

  /* Envío de un formulario en una capa: evita el doble envío y muestra el error */
  function onSubmit(form, handler){
    let busy = false;
    form.addEventListener("submit", async e => {
      e.preventDefault(); if(busy) return;
      busy = true;
      const err = form.querySelector(".err"); err.classList.remove("show");
      try { await handler(new FormData(form)); }
      catch(x){ err.textContent = x.message || String(x); err.classList.add("show"); }
      finally { busy = false; }
    });
  }

  window.FifoUI = {esc, money, date, dateTime, options, download, openLayer, closeAll, head, confirm, onSubmit};
})();
