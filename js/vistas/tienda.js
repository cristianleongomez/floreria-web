
const $ = s => document.querySelector(s);
const stage = $("#stage"), shop = $("#shop"), flash = $("#flash");
const cop = n => "$" + n.toLocaleString("es-CO");

/* Construir estantes */
let idx = 0;
$("#shelves").innerHTML = CATALOGO.map(s => `
  <section class="shelf">
    <h3>${s.estante}</h3>
    <div class="items">
      ${s.flores.map(f => `
        <button class="item" style="--i:${idx++}" data-n="${f.n}">
          <span class="pot">${f.e}</span><b>${f.n}</b><small>${cop(f.p)}</small>
        </button>`).join("")}
    </div>
  </section>`).join("");

/* Detalle de una flor */
const todas = CATALOGO.flatMap(s => s.flores);
document.addEventListener("click", e => {
  const it = e.target.closest(".item"); if(!it) return;
  const f = todas.find(x => x.n === it.dataset.n);
  $("#m-emoji").textContent = f.e; $("#m-name").textContent = f.n;
  $("#m-desc").textContent = f.d;  $("#m-price").textContent = cop(f.p);
  $("#m-wa").href = `https://wa.me/${WHATSAPP}?text=` +
    encodeURIComponent(`Hola, quiero pedir: ${f.n} (${cop(f.p)})`);
  $("#modal").classList.add("show");
});
$("#m-close").onclick = () => $("#modal").classList.remove("show");
$("#modal").onclick = e => { if(e.target.id === "modal") e.currentTarget.classList.remove("show"); };

/* Entrar: zoom a la puerta -> destello -> interior */
let busy = false;
const door = $("#door");
/* Calcula cuánto acercar y mover para que la puerta llene toda la pantalla */
function zoomTransform(){
  const r = door.getBoundingClientRect();
  const s = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.08;
  const dx = innerWidth  / 2 - (r.left + r.width  / 2);
  const dy = innerHeight / 2 - (r.top  + r.height / 2);
  return `translate(${dx}px,${dy}px) scale(${s})`;
}
door.addEventListener("click", () => {
  if(busy) return; busy = true;
  stage.style.transform = zoomTransform();
  stage.classList.add("zoom");
  setTimeout(() => flash.classList.add("on"), 1300);
  setTimeout(() => {
    $("#facade").style.visibility = "hidden";
    shop.classList.add("open"); shop.scrollTop = 0;
    flash.classList.remove("on");
  }, 1950);
});

/* Entrada directa, sin el zoom: la usa la ruta #catalogo */
let salida = 0;
function abrirTienda(){
  clearTimeout(salida); busy = true;
  flash.classList.remove("on"); $("#facade").style.visibility = "hidden";
  if(!shop.classList.contains("open")){ shop.classList.add("open"); shop.scrollTop = 0; }
}

/* Salir: regresa a la calle */
$("#exit").addEventListener("click", () => {
  flash.classList.add("on");
  salida = setTimeout(() => {
    shop.classList.remove("open");
    $("#facade").style.visibility = "visible";
    stage.classList.remove("zoom"); stage.style.transform = "";
    flash.classList.remove("on"); busy = false;
  }, 600);
});

/* Respaldo si no se encuentra fachada.jpg */
const photo = $("#photo"), picker = $("#picker");
photo.addEventListener("error", () => picker.style.display = "block");
$("#file").addEventListener("change", e => {
  const f = e.target.files[0]; if(!f) return;
  photo.src = URL.createObjectURL(f); picker.style.display = "none";
});
