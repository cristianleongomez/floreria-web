/* Marca D.J (logo y frase del aviso) — capa nueva */
(function(){
  const logo = `<svg viewBox="0 0 140 136" class="djlogo" role="img" aria-label="Logo D.J"><use href="#dj-logo"/></svg>`;
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="djB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb0f5"/><stop offset="1" stop-color="#1f74c8"/></linearGradient>
    <linearGradient id="djP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d57d0"/><stop offset="1" stop-color="#5a2a9a"/></linearGradient>
    <linearGradient id="djM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5fb0"/><stop offset="1" stop-color="#c0267a"/></linearGradient>
    <linearGradient id="djG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#e9a30e"/></linearGradient>
    <symbol id="dj-logo" viewBox="0 0 140 136">
      <g fill="#0f4a85" transform="translate(3 4)"><path fill-rule="evenodd" d="M6 6H48C70 6 82 20 82 40S70 74 48 74H6ZM26 24V56H46C54 56 58 50 58 40S54 24 46 24Z"/></g>
      <path fill="url(#djB)" stroke="#14589b" stroke-width="2" stroke-linejoin="round" fill-rule="evenodd" d="M6 6H48C70 6 82 20 82 40S70 74 48 74H6ZM26 24V56H46C54 56 58 50 58 40S54 24 46 24Z"/>
      <path fill="#3a1b6b" transform="translate(3 4)" d="M92 6H134V50C134 66 124 76 108 76C98 76 90 72 86 64L100 54C102 57 105 58 108 57C111 56 112 53 112 49V24H92Z"/>
      <path fill="url(#djP)" stroke="#44207f" stroke-width="2" stroke-linejoin="round" d="M92 6H134V50C134 66 124 76 108 76C98 76 90 72 86 64L100 54C102 57 105 58 108 57C111 56 112 53 112 49V24H92Z"/>
      <ellipse cx="50" cy="96" rx="24" ry="12" transform="rotate(-18 50 96)" fill="url(#djM)" stroke="#8d1c5c" stroke-width="2"/>
      <ellipse cx="106" cy="96" rx="24" ry="12" transform="rotate(18 106 96)" fill="url(#djB)" stroke="#14589b" stroke-width="2"/>
      <ellipse cx="78" cy="112" rx="13" ry="19" fill="url(#djP)" stroke="#44207f" stroke-width="2"/>
      <ellipse cx="78" cy="88" rx="10" ry="14" fill="url(#djG)" stroke="#a86f00" stroke-width="2"/>
      <ellipse cx="75" cy="83" rx="3" ry="5" fill="#fff" opacity=".6"/>
    </symbol></defs></svg>`);
  const ic = document.querySelector("#nav .brand i");
  if(ic) ic.outerHTML = logo;
  const w = document.querySelector("#pg-quienes .wrap");
  if(w) w.insertAdjacentHTML("afterbegin", `<div class="marca">${logo}<div><p>Detalles que enamoran</p><small>WhatsApp 313 315 4942 · Instagram @Floristeriadj7</small></div></div>`);
  const wc = document.querySelector("#shop .welcome p");
  if(wc) wc.textContent = "Detalles que enamoran. Toca cualquier flor para ver su detalle y pedirla por WhatsApp.";
})();
