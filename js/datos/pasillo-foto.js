/* ====== EDITA ESTOS DATOS: el pasillo con foto ======
   Todas las medidas están en píxeles de una foto de ancho x alto (aquí 344 x 512), aunque el
   archivo real sea más grande. Si cambias la foto, hay que volver a medir todo.
   fuga   = punto donde se juntan las líneas del pasillo (altura de los ojos)
   foco   = distancia focal: más alto = el fondo se ve más lejos al avanzar
   caja   = forma del local en metros desde la cámara (piso, techo, muros y fondo)
   zonas  = óvalos tocables [centroX, centroY, radioX, radioY]; el primero lleva el punto visible
   n      = nombre exacto en CATALOGO (datos/flores.js) o id en ETERNOS (con eterno:true)
   luces  = [x, y, radio, fuerza] de los bombillos que titilan */
const PASILLO_FOTO = {
  ancho:344, alto:512,
  fuga:[176, 232], foco:420,
  caja:{piso:1.6, techo:1.8, izq:1.15, der:1.15, fondo:13},
  niebla:[180, 214],
  productos:[
    {n:"rosas", eterno:true, zonas:[[92,468,20,26],[59,494,18,24],[117,441,19,24]]},
    {n:"Lirios",             zonas:[[27,445,31,34],[216,310,17,11]]},
    {n:"Hortensias",         zonas:[[45,403,44,23],[125,372,18,17]]},
    {n:"Rosas rojas",        zonas:[[322,445,24,36]]},
    {n:"Margaritas",         zonas:[[274,414,34,22]]},
    {n:"Girasoles",          zonas:[[255,327,34,19]]},
    {n:"Tulipanes",          zonas:[[279,466,19,27]]},
    {n:"Bouquet mixto",      zonas:[[29,260,29,23]]},
    {n:"Ramo de la casa",    zonas:[[74,289,23,15]]},
    {n:"Orquídea",           zonas:[[289,176,18,17]]}
  ],
  luces:[
    /* lámparas de mimbre */
    [175,48,9,.75],[175,69,17,.35],[175,108,6,.7],[175,123,10,.35],[175,141,6,.55],[174,163,5,.5],[173,177,4,.45],
    /* guirnaldas */
    [115,125,3,.8],[137,131,3,.8],[158,134,3,.8],[201,132,3,.8],[221,126,3,.8],[239,118,3,.8],[228,121,3,.7],
    [126,149,2.6,.8],[138,153,2.6,.8],[155,155,2.6,.8],[188,150,2.6,.8],[206,142,2.6,.8],[224,134,2.6,.8],
    [131,157,2.2,.7],[145,165,2.2,.7],[156,163,2.2,.7],[193,162,2.2,.7],[201,158,2.2,.7],[216,150,2.2,.7],
    [140,172,2,.7],[150,177,2,.7],[160,180,2,.7],[197,175,2,.7],[208,170,2,.7],[168,183,1.8,.7],[184,183,1.8,.7],
    /* aplique de la pared izquierda */
    [11,130,6,.6]
  ]
};
