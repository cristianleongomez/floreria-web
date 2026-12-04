# CLAUDE.md — Floristería D.J

Sitio web de una floristería de barrio: el visitante ve la fachada, entra a la tienda por la puerta o explora las vitrinas, arma una "caja de regalo" y envía el pedido por WhatsApp. Incluye un panel de administración (pedidos, clientes, inventario, galería, mensajes y configuración). Precios en COP, locale `es-CO`.

## Stack

- HTML5, CSS3 y JavaScript sin frameworks. Sin npm, build, linter ni pruebas en el repositorio. No se carga ninguna librería (Three.js r149 sigue en `js/vendor/` para el pasillo 3D anterior, sin uso).
- Scripts clásicos (`<script src>`), **no módulos ES**, para que el sitio abra con doble clic. No uses `import`/`export` ni cargues datos con `fetch`.
- APIs del navegador: `localStorage`, `sessionStorage`, Canvas 2D, `requestAnimationFrame`, `IntersectionObserver`, `MutationObserver`, Pointer Events, `FileReader`.
- Gráficos: SVG en línea, emojis, `<canvas>`. Solo el pasillo del interior usa WebGL; el resto del "3D" se simula en 2D.
- Recursos externos: Google Fonts (Dancing Script, Great Vibes). Enlaces salientes a `wa.me`, Instagram y Google Maps.
- Sin backend propio. La única excepción opcional son las promos, que pueden guardarse en Supabase (API REST con `fetch`, sin librerías).

## Cómo ejecutarlo

No hay instalación ni compilación. En PowerShell, desde esta carpeta:

```powershell
# Abrir directamente
Start-Process .\index.html

# O con servidor local (requiere Python)
python -m http.server 8000
# http://localhost:8000
```

Las secuencias de fotos se buscan en rutas absolutas `/assets/productos/`, `/assets/peluches/` y `/assets/flores/`: requieren un servidor con esta carpeta como raíz. Esas tres carpetas no existen hoy.

Rutas (hash): `#inicio`, `#catalogo` (interior de la tienda, sin el zoom de la puerta), `#quienes`, `#historia`, `#contacto` (caja de regalo; se abre con el botón "Mi caja"), `#jardin` (Flores en vivo), `#tarjetas` (tarjetas y pedidos), `#promos` (promos de temporada y flash), `#admin`.

La verificación es manual en el navegador: revisar la consola y probar en ancho de escritorio y en pantalla vertical (`max-aspect-ratio:5/4`).

La raíz del repositorio git es la carpeta superior (`Proyecto/`), que contiene también otros proyectos. Limita los cambios y los `git add` a `Floristeria D.J/`.

## Estructura

`index.html` contiene el HTML fijo (`#facade`, `#shop`, `#modal`, `#nav`, páginas `.page`) y las etiquetas que cargan CSS y JS.

### `assets/img/`

`fachada-escritorio.jpg`, `fachada-movil.jpg`, `calle-escritorio.jpg`, `calle-movil.jpg`, `pasillo.jpg` (1032×1536), `vitrina-peluches.jpg` (1024×572), `vitrina-regalos.jpg` (846×1024), `asfalto.png`.

### `css/` (en orden de carga)

| Archivo | Contenido |
|---|---|
| `base.css` | Fachada, tienda y detalle de flor |
| `navegacion-paginas.css` | Barra, páginas y base del panel |
| `peluches.css` | Ventana y panel de peluches |
| `caja-regalo.css` | Caja y ramos eternos |
| `vitrinas.css` | Vitrinas `#vit`, `#vit2` y panel `#pp2` |
| `tema-dj.css` | Colores y tipografías de la marca |
| `fachada-ajustes.css` | Puntos, neón, calle y vista vertical |
| `admin.css` | Panel de administración |
| `fifo.css` | Frescura y stock (FIFO): tarjetas, tabla, modales y panel lateral |
| `peluches-neon.css` | Estilo cyberpunk |
| `visor-jardin.css` | Visor 360° y Flores en vivo |
| `efectos-scroll.css` | Efectos de scroll |
| `pasarela.css` | Pasarela 3D `#ps` |
| `pasarela-ajustes.css` | Ajustes finales; oculta `#vit` y `#pp` |
| `tarjetas.css` | Página `#tarjetas`: formulario, estilos de tarjeta e impresión |
| `promos.css` | Página `#promos`, reserva y pestaña de gestión |
| `pasillo.css` | Pasillo `#pasillo`, puntos, etiqueta flotante y cambio a la lista |
| `glassy.css` | Siempre al final: paleta botánica, vidrio en todas las interfaces, cabecera de dos filas y tablero del Resumen |

### `js/config/` y `js/datos/` — lo que normalmente se edita

| Archivo | Constantes |
|---|---|
| `config/negocio.js` | `WHATSAPP`, `SITIO` (nombre, dirección, horario, redes, historia) |
| `config/admin.js` | `TEMP_USER`, `TEMP_PASS` |
| `config/servidor.js` | `SUPABASE` (`url`, `clave` publicable); vacío = modo local |
| `config/medios.js` | `FRAMES_PRODUCTOS`, `FLORES_FUENTE`, `FRAMES_DIR`, `FRAMES_N`, `FRAMES_EXT`, `CON_FRAMES`, `FISICA` |
| `datos/flores.js` | `CATALOGO` (12) |
| `datos/peluches.js` | `TALLAS`, `PELUCHES` (22), `CUIDADO` |
| `datos/ramos.js` | `TALLAS_E`, `ETERNOS` (6), `DUR`, `CUID`, `RAMOS` (jardín) |
| `datos/regalos.js` | `EXTRAS`, `PRODUCTOS_VITRINA` (28) |
| `datos/tarjetas.js` | `TARJETA_PRECIO`, `TARJETA_ESTILOS`, `TARJETA_OCASIONES`, `TARJETA_MAX` |
| `datos/promos.js` | `PROMO_TIPOS`, `PROMO_POCAS` (umbral de urgencia), `PROMOS_DEMO` |
| `datos/pasillo-foto.js` | `PASILLO_FOTO` (zonas tocables, luces y geometría de la foto del pasillo) |

Estas constantes son globales: no declares el mismo nombre en el nivel superior de otro archivo.

### `js/logica/` y `js/vistas/` (en orden de ejecución)

| Archivo | Responsabilidad | Expone |
|---|---|---|
| `vistas/tienda.js` | Estantes, detalle de flor, entrada y salida | globales `$`, `cop`, `stage`, `shop` y otros |
| `logica/navegacion.js` | Rutas, menú, textos del sitio, base de datos local | `window.DJ` (`db`, `save`, `uid`, `SITIO`) |
| `vistas/peluches.js` | Vitrina y fichas de peluches; define el sprite `#vimg` | `window.DJ_PELUCHES` |
| `vistas/caja-regalo.js` | Caja, ramos eternos y envío del pedido (mezcla lógica y vista) | `window.Regalo` (`add`, `items`, `abrir`) |
| `vistas/vitrina-regalos.js` | Globos, tazas y cajas; define `#vimg2` | — |
| `vistas/marca.js` | Logo y frase | — |
| `vistas/neon.js` | Contornos de las ventanas | — |
| `logica/admin.js` | Acceso, cola, clientes, inventario, respaldo y sus pantallas (mezcla lógica y vista) | `window.AdminDJ` |
| `vistas/visor-jardin.js` | Visor 360° (solo `#pp2`) y Flores en vivo | — |
| `vistas/efectos-scroll.js` | Animación de tarjetas y vitrina derecha | — |
| `vistas/pasarela.js` | Pasarela 3D de peluches (mezcla física y dibujo) | `window.PelucheSolo` |
| `vistas/pasarela-acceso.js` | Redirige el clic en `#wz` a la pasarela | — |

### Pasillo del interior (con foto)

`vistas/pasillo-foto.js` (`window.DJPasillo`), antes de `layout.js`. Es lo que se ve al cruzar la puerta o abrir `#catalogo`. WebGL sin librerías: un sombreador proyecta una foto sobre una caja (piso, techo, muros y fondo).

- El catálogo en lista (`#shelves`) sigue en el DOM: es el respaldo sin WebGL, el botón "Ver en lista" y el origen de las fichas. Tocar una flor pulsa su `.item` o `.eitem` (también lo usa la búsqueda). No lo borres.
- `#shop.p3d-on` muestra el pasillo; sin la clase se ve la lista.
- `datos/pasillo-foto.js` tiene punto de fuga, forma de la caja, zonas tocables y luces, en píxeles de una foto de 344×512. Solo se pueden tocar las flores que salen en la foto; el resto se ve en la lista.
- `datos/pasillo-imagen.js` es `assets/img/pasillo.jpg` en base64 (con `file://` WebGL no carga imágenes locales). Si cambias la foto, regenéralo y vuelve a medir los datos.
- Bucle infinito: avanza `TRAMO` metros y al final se funde con el comienzo; al detenerse completa el fundido. En pantallas anchas los costados son un reflejo desenfocado.
- Anima de forma continua (unos 30 cuadros por segundo en reposo; no con `prefers-reduced-motion`) y se pausa si la tienda está cerrada o tapada. Una capa nueva que la tape debe agregarse en `activo()` y en el `MutationObserver`.
- El pasillo 3D anterior (`vistas/pasillo3d.js`, `datos/pasillo.js`, `vendor/three.min.js`) sigue en el repositorio pero no se carga. Para volver a él, cambia las etiquetas en `index.html`.

### Módulo de tarjetas (`#tarjetas`)

`logica/tarjetas-pedido.js` (`window.TarjetasPedido`: validación y datos, sin DOM), `vistas/tarjetas.js` (diseño de la tarjeta) y `vistas/tarjeta-impresion.js` (`window.TarjetaImpresion`), al final de los scripts.

- El cliente diseña la tarjeta y la agrega a la caja de regalo con `Regalo.add({..., tj})`; cuesta `TARJETA_PRECIO` y se suma al total de la caja. No pide datos de entrega, no envía WhatsApp y no imprime.
- La caja guarda en el artículo `tj` = `{estilo, ocasion, dedicatoria, para, de}`. Al enviar la caja, el pedido lleva `tarjetas` (esos datos más `q`).
- Solo el administrador imprime: cada pedido con `tarjetas` muestra "Imprimir tarjeta" (`data-act="print-tj"` en `logica/admin.js`), que llama a `TarjetaImpresion.imprimir`. Copia la tarjeta a `#tj-print` y se oculta el resto (`css/tarjetas.css`).
- La tarjeta se mide en `cqw`; `--k` reduce la letra si el texto no cabe.

### Módulo de promos de temporada y flash (`#promos`)

Se carga en este orden, antes de `logica/admin.js`:

| Archivo (en `js/`) | Responsabilidad | Expone |
|---|---|---|
| `logica/promos.js` | Sin DOM: estado, vigencia, urgencia, validación y mensaje | `window.PromosLogica` |
| `services/promosService.js` | Modo local (`localStorage`); operaciones en cola | `window.promosService` |
| `services/promosSupabase.js` | Si hay configuración, reemplaza al anterior con la misma interfaz (`remoto:true`) | `window.promosService` |
| `vistas/promos.js` | Catálogo público, reserva y modal compartido | `window.PromosUI` |
| `vistas/promos-admin.js` | Pestaña "Promos flash" del panel | `window.PromosAdmin` |

- El catálogo muestra solo promos activadas, con stock y dentro de su ventana (`inicia` y `cierra`, ambas opcionales). El estado se calcula, no se guarda.
- Reservar descuenta stock, agrega un pedido a `floristeria_admin_v1` y muestra el enlace de WhatsApp. Cancelar ese pedido **no** devuelve las unidades: se ajustan a mano.
- En modo local las promos viven en el navegador y no llegan a otros dispositivos. Con servidor las ven todos; ver `servidor/GUIA-SUPABASE.md`.
- Con servidor: permisos (RLS y tabla `admins`), vigencia, stock y límites de reserva están en `servidor/supabase.sql`. Si cambias campos o reglas, actualiza ese archivo y `promosSupabase.js` (`COLUMNAS`, `MAX_POR_RESERVA`).
- Con servidor, las reservas quedan en la tabla `reservas` (no en la cola de pedidos), la gestión pide además la cuenta de Supabase y el respaldo del panel no incluye las promos.
- En `config/servidor.js` va solo la publishable key, nunca una clave secreta.
- Para publicar el sitio sube solo `index.html`, `assets/`, `css/` y `js/`.
- `PROMOS_DEMO` solo se siembra si no hay datos. Con datos reales de clientes, reemplaza o elimina las de ejemplo.
- La gestión vive en `#promos-root` y sus modales en `<body>`. En esos formularios no uses `min`, `max` ni `required`: `logica/admin.js` llama a `reportValidity()` y saldría el aviso nativo en vez del mensaje propio.
- En modo local, el respaldo del panel incluye estos datos en la clave `promos`.

### Módulo de frescura y stock (FIFO)

Pestaña "Frescura y stock" del panel. Se carga en este orden, antes de `logica/admin.js`:

| Archivo (en `js/`) | Responsabilidad | Expone |
|---|---|---|
| `types/fifo.types.js` | Tipos JSDoc, etiquetas y esquemas JSON | `window.FifoTypes` |
| `utils/fifoEngine.js` | Lógica pura: semáforo, orden y descuento FIFO, cifras | `window.FifoEngine` |
| `services/fifoStorageService.js` | Único acceso a los datos: CRUD, validación, semilla, CSV; adaptador reemplazable (`useAdapter`) | `window.inventoryService` |
| `components/fifo/*.js` | Interfaz (`fifoUi.js` primero, `FifoDashboard.js` al final) | `window.FifoUI`, `window.FifoDashboard` |

- Se usa JavaScript con JSDoc en lugar de TypeScript/React, para respetar el stack.
- La interfaz no toca `localStorage`: todo pasa por `inventoryService`, que es asíncrono.
- El orden de salida es por vencimiento y luego por ingreso. Lo vencido no se vende; solo admite merma o ajuste. Semáforo en `FifoEngine.THRESHOLDS`.
- `financialImpact` y las cifras en COP son al **costo**; el lote no tiene precio de venta.
- El tablero vive en `#fifo-root` (no en `#tab-body`) y los modales en `<body>`, para no pasar por los manejadores de formularios de `logica/admin.js`.
- Es independiente de la pestaña Inventario y de los pedidos: no descuentan lotes.
- El respaldo del panel incluye estos datos en la clave `frescura`.

### Layout compartido y estética "glassy"

| Archivo (en `js/vistas/`) | Responsabilidad | Expone |
|---|---|---|
| `iconos.js` | Iconos SVG en línea (estilo Lucide, sin librería) | `window.DJIconos` |
| `tablero.js` | Tablero del Resumen y ejemplos de secciones vacías; solo dibuja | `window.DJTablero` |
| `layout.js` | `DJLayout`: píldoras, búsqueda (Ctrl K), distintivo DJ, barra contextual y animaciones | `window.DJLayout` |

- `iconos.js` y `tablero.js` van antes de `logica/admin.js`; `layout.js` va de último.
- `#nav` es la única cabecera y se ve en todas las interfaces. `#shop header.bar` está oculta, pero `#exit` sigue en el DOM porque el código lo pulsa.
- Una vista nueva necesita su entrada en `VISTAS` (`layout.js`) y, si lleva enlace, en `ENLACES`. Las vistas que no son rutas se detectan por la clase de su contenedor.
- `--nav-h` = `--bar-h` + `--sub-h`. Las capas a pantalla completa deben empezar en `--nav-h`.
- Los colores nuevos son las variables `--dj-*`. La paleta la fija `glassy.css`; los colores rosados de los archivos anteriores quedan sobrescritos. La tarjeta imprimible (`.tj-card`), el logo y la pasarela `#ps` (peluches, con su estilo ciberpunk original) conservan los suyos.
- Los datos de ejemplo del tablero salen solo si no hay ningún pedido, van etiquetados y nunca se guardan.
- No se usan React, `framer-motion` ni `lucide-react`: las animaciones son CSS y `element.animate`.

Antes de estos se cargan `config/` (con `negocio.js` primero) y `datos/`. El orden de las etiquetas en `index.html` importa. Un archivo nuevo debe agregarse allí en la posición correcta.

La separación completa de lógica y vistas (etapa 2) está pendiente. La versión original de un solo archivo está en el commit `239cc61`.

## Datos en el navegador

| Clave | Contenido |
|---|---|
| `floristeria_admin_v1` | `pedidos`, `productos`, `inventario`, `galeria`, `mensajes`, `config.seq` |
| `floristeria_fifo_v1` | `lots` (`ProductLot`), `movements` (`StockMovement`), `demo` |
| `floristeria_promos_v1` | `promos`: campañas y combos con su stock |
| `floristeria_regalo_v1` | Artículos de la caja |
| `floristeria_auth_v1` | Usuario y hash de la clave del panel |
| `floristeria_cfg_v1` | Número de WhatsApp configurado en el panel |
| `adm_ok2` (`sessionStorage`) | Sesión del panel abierta |
| `floristeria_srv_sesion` (`sessionStorage`) | Sesión de Supabase del administrador de promos |

- No cambies nombres de claves ni campos sin migrar: hay datos guardados que deben seguir cargando. El panel completa campos faltantes al iniciar.
- Estados de pedido: `Pendiente`, `En preparación`, `Despachado`, `Cancelado`. La cola es por orden de llegada (`creado`).
- Los datos **no se comparten entre dispositivos**. Un pedido web queda en el `localStorage` del cliente; a la tienda solo le llega si el cliente envía el WhatsApp.
- El acceso al panel es del lado del cliente y las credenciales temporales son visibles en `config/admin.js`: no es seguridad real. Mientras `auth.temp` sea verdadero, se restablecen en cada carga. No pongas secretos en este proyecto.

## Convenciones del código

- **Idioma:** interfaz, comentarios y la mayoría de los identificadores en español.
- **Organización:** datos editables en `config/` o `datos/`, estilos en `css/` (no inyectes `<style>` desde JS), imágenes en `assets/img/`.
- **Capas:** el código creció por capas, con comentarios de encabezado ("capa nueva"). Varios de esos comentarios todavía hablan del "script" o del "código original".
- **Aislamiento:** los módulos usan IIFE y casi todos `"use strict"`. Se comunican por `window.*`. `vistas/tienda.js` es global.
- **Ayudantes:** cada módulo declara los suyos (`q`, `qa`, `esc`, `money`, `clamp`). `money` varía: la pasarela y Flores en vivo usan otro formato.
- **Seguridad del HTML:** se genera con plantillas e `innerHTML`. Todo texto del usuario o de `localStorage` pasa por `esc()`; usa `encodeURIComponent` en URLs.
- **Eventos:** delegación con `closest()` y atributos `data-*` (`data-r` ruta, `data-a` / `data-act` acción).
- **Estado en CSS:** clases `.show`, `.open`, `.act`, `.win` y atributos ARIA.
- **Prefijos:** `#pp` peluches, `#pp2` regalos, `#ps` pasarela, `#v360` visor, `#jar` jardín, `gb-` caja, `rg-` formulario de entrega, `e-` ramos eternos.
- **Productos:** objetos con claves cortas (`n` nombre, `p` precio, `d` descripción, `e` emoji). En la caja: `{id, n, d, p, ico, q}`, con `ico.t` = `e` emoji, `v` recorte de foto, `b` ramo, `h` corazón, `p` dibujo SVG.
- **Precios derivados:** peluches y ramos eternos = precio de la talla × factor `f`, redondeado a 500.
- **Recortes de fotos:** `cx`, `cy`, `r` están en píxeles de la foto de la vitrina. Las zonas clicables de la fachada están en % (CSS), aparte para escritorio y vertical.
- **Rutas:** en CSS son relativas a `css/` (`../assets/...`); en HTML y JS, relativas a `index.html`.
- **Accesibilidad y rendimiento:** conserva `aria-*`, cierre con Escape, `prefers-reduced-motion`, DPR máximo 2 y pausa de animaciones cuando no son visibles.
- **Formato:** sangría de 2 espacios, punto y coma, estilo compacto con líneas largas, finales de línea CRLF.

## Cuidados al modificar

- **Menú plegable:** se activa hasta 1240 px. Ese ancho está en `navegacion-paginas.css`, `tema-dj.css`, `caja-regalo.css` y `glassy.css`. Al agregar enlaces a la barra, revisa que quepan desde 1241 px.

- **El formulario de la caja depende de `logica/admin.js`.** Sus manejadores en `document` interceptan clic y Enter de formularios en toda la página y llaman a `reportValidity()`, aunque `#giftForm` tenga `novalidate`. Al tocar formularios o ese archivo, prueba también el pedido del cliente.
- **`#vit` y `#pp` están ocultos** con `!important` (`pasarela-ajustes.css`). La pasarela `#ps` los reemplaza, pero `vistas/peluches.js` sigue ejecutándose y `#ps` depende de `DJ_PELUCHES` y del sprite `#vimg`. No lo borres sin revisar esas dependencias.
- **La cascada importa:** varias reglas se sobrescriben en archivos posteriores. Busca todas las apariciones de un selector antes de editarlo.
- **IDs de la caja:** el nombre forma parte del `id` en flores (`f-`), vitrina de peluches (`p-`) y regalos (`w2-`). Renombrar un producto crea una entrada distinta.
- **Catálogo e inventario:** `productos` e `inventario` se siembran en el navegador. Cambiar precios en el código no actualiza lo ya guardado.
- **WhatsApp:** el número está en `config/negocio.js` y puede quedar reemplazado por `floristeria_cfg_v1`. También aparece como respaldo en varios módulos, como texto en `vistas/marca.js` y como ejemplo en el panel.
- **Textos de ayuda desactualizados:** algunos textos en pantalla dicen que los datos se editan "al inicio del script" o mencionan la lista `P` (ahora `PRODUCTOS_VITRINA`). La ubicación real es la de las tablas de arriba.
- **Contenido de ejemplo:** historia, dirección y buena parte de nombres y precios son provisionales. `SITIO.correo` contiene el usuario de Instagram, no un correo.
