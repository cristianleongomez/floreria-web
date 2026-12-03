(function(){
  var st=document.getElementById("stage"); if(!st) return;
  /* Clic en la ventana de peluches (o en "Ver peluches" de la tienda) -> pasarela 3D 360° */
  st.addEventListener("click",function(e){
    if(!e.target.closest("#wz")) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if(window.PelucheSolo) window.PelucheSolo.abrir(0);
  },true);
})();
