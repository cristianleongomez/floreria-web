/* ====== EDITA ESTOS DATOS: cómo se exhibe cada producto en el pasillo 3D ======
   n      = nombre exacto en CATALOGO (datos/flores.js) o id en ETERNOS (datos/ramos.js, con eterno:true)
   lado   = "izq" (mesas de madera) o "der" (estanterías)
   apoyo  = "alto" (sobre la mesa o la repisa) o "piso"
   modelo = "kraft", "balde", "cupula", "orquidea", "canasta", "loto", "suculenta" o "cactus"
   flor   = "rosa", "tulipan", "girasol", "margarita", "hortensia", "lirio" o "mixta"
   El orden de cada lado es el orden en que aparecen al avanzar. Nombres y precios NO se
   escriben aquí. Un producto nuevo del catálogo que no esté en la lista sale en papel kraft. */
const PASILLO_PRODUCTOS = [
  /* Izquierda */
  {n:"rosas",     eterno:true, lado:"izq", apoyo:"piso", modelo:"cupula"},
  {n:"Rosas rojas",            lado:"izq", apoyo:"alto", modelo:"kraft",   flor:"rosa",      cols:["#c8102e","#a80c26","#e0213f"]},
  {n:"Hortensias",             lado:"izq", apoyo:"piso", modelo:"balde",   flor:"hortensia", cols:["#7ea6e8","#94b4f0","#6c8fd8"]},
  {n:"Bouquet mixto",          lado:"izq", apoyo:"alto", modelo:"kraft",   flor:"mixta",     cols:["#e8476b","#ffb02e","#f7f1e6","#b678d6"]},
  {n:"Lirios",                 lado:"izq", apoyo:"piso", modelo:"balde",   flor:"lirio",     cols:["#f5a9c0","#f8c3d3","#ffe3ea"]},
  {n:"pastel",    eterno:true, lado:"izq", apoyo:"alto", modelo:"cupula"},
  {n:"Tulipanes",              lado:"izq", apoyo:"alto", modelo:"kraft",   flor:"tulipan",   cols:["#ef5d8f","#ffcf3f","#e8483f"]},
  {n:"lila",      eterno:true, lado:"izq", apoyo:"piso", modelo:"cupula"},
  {n:"Ramo de la casa",        lado:"izq", apoyo:"alto", modelo:"canasta", flor:"mixta",     cols:["#f7f1e6","#f29bb2","#d9435f","#ffd166"]},
  /* Derecha */
  {n:"Orquídea",               lado:"der", apoyo:"alto", modelo:"orquidea",                  cols:["#fbf7f4","#f3e3ee"]},
  {n:"Girasoles",              lado:"der", apoyo:"piso", modelo:"balde",   flor:"girasol",   cols:["#ffc414","#ffb300","#ffd43b"]},
  {n:"girasoles", eterno:true, lado:"der", apoyo:"alto", modelo:"cupula"},
  {n:"Margaritas",             lado:"der", apoyo:"piso", modelo:"balde",   flor:"margarita", cols:["#fffaf0","#ffffff"]},
  {n:"Planta suculenta",       lado:"der", apoyo:"alto", modelo:"suculenta"},
  {n:"tulipanes", eterno:true, lado:"der", apoyo:"piso", modelo:"cupula"},
  {n:"Flor de loto",           lado:"der", apoyo:"alto", modelo:"loto",                      cols:["#f48fb1","#f8bbd0"]},
  {n:"multi",     eterno:true, lado:"der", apoyo:"piso", modelo:"cupula"},
  {n:"Cactus",                 lado:"der", apoyo:"alto", modelo:"cactus"}
];
