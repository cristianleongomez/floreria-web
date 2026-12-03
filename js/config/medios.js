/* Secuencias de fotos y física del giro */

/* ======================================================================
   CONFIGURACIÓN DE FOTOS REALES (aquí agregas tus secuencias cuando las tengas)
   ----------------------------------------------------------------------
   • Giro de un producto: usa el NOMBRE EXACTO del producto como clave.
       "Osito rosa con corazón": {dir:"assets/productos/osito-rosa/", n:36}
     Se leen assets/productos/osito-rosa/frame_001.webp ... frame_036.webp.
     Si la carpeta no existe, el visor genera el giro automáticamente a partir de la foto de la vitrina.
   • Flores en vivo: cambia FLORES_FUENTE.tipo a "imagenes" y apunta dir/n a tu carpeta WebP.
   ====================================================================== */
const FRAMES_PRODUCTOS = {
  /* "Nombre del producto": {dir:"assets/productos/mi-producto/", n:36, ext:"webp"} */
};
const FLORES_FUENTE = {tipo:"canvas", dir:"assets/flores/", n:60, ext:"webp"};   // "canvas" | "imagenes"

/* ======================================================================
   AJUSTES (todo lo que normalmente querrás tocar está aquí)
   ----------------------------------------------------------------------
   • Coordenadas de cada peluche en la foto: lista PELUCHES (script de peluches) → cx, cy, r.
     (centro y radio del recorte sobre la foto de 1024 × 572). Para sumar un peluche, agrega una línea ahí.
   • Fotos 360° reales: pon en CON_FRAMES el id del peluche cuando ya tengas su carpeta
       assets/peluches/{id}/frame_001.webp … frame_036.webp   (cambia FRAMES_DIR / FRAMES_N / FRAMES_EXT si hace falta)
     Mientras el id no esté en la lista, se usa la simulación 3D.
   ====================================================================== */
const FRAMES_DIR = "assets/peluches/", FRAMES_N = 36, FRAMES_EXT = "webp";
const CON_FRAMES = [];                                   // ej.: ["oso-crema-lila", "panda-rosa"]
const FISICA = {
  limite: 78 * Math.PI / 180,   // tope del giro simulado (rad); con fotos reales el giro es de 360° sin topes
  arrastre: 0.0085, rueda: 0.0018, impulso: 0.016,
  friccion: 3.2,                // inercia: caída exponencial de la velocidad (1/s)
  rigidez: 110, amort: 0.62,    // rebote elástico (amort < 1 = rebota)
  resistencia: 0.5,             // "gomita" al pasar el tope arrastrando
  lerpCambio: 0.12              // suavizado LERP al cambiar de peluche
};
