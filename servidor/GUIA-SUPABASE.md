# Conectar las promos a un servidor y publicar el sitio

Al terminar, lo que actives o crees en el panel lo verán todos tus clientes.
Solo las **promos y sus reservas** pasan al servidor. Pedidos, clientes, inventario, frescura y galería del panel siguen en cada navegador.

Los nombres de los menús de Supabase y Netlify pueden cambiar un poco.

## Parte 1 · Crear el servidor

1. Crea una cuenta en <https://supabase.com> y pulsa **New project**. Elige la región más cercana y guarda la contraseña de la base de datos en un lugar seguro (no va en el sitio).
2. Abre **SQL Editor**, pega **todo** el contenido de [`supabase.sql`](supabase.sql) y pulsa **Run**. Debe terminar sin errores.
3. En **Authentication → Users → Add user → Create new user**, escribe tu correo y una contraseña larga que no uses en otro sitio. Marca **Auto Confirm User**.
4. Vuelve al **SQL Editor**, ejecuta esta línea con tu correo:

   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'tu-correo@ejemplo.com' on conflict do nothing;
   ```

   Debe decir que insertó 1 fila. Si dice 0, revisa el correo.
5. En la configuración de **Authentication**, desactiva **Allow new users to sign up**. Aunque alguien se registrara no podría administrar nada, pero no necesitas registros.

## Parte 2 · Conectar el sitio

1. En Supabase copia estos dos datos (botón **Connect**, o **Project Settings**):
   - **Project URL**, como `https://abcd1234.supabase.co`
   - **Publishable key**, que empieza por `sb_publishable_` (en **API Keys**)
2. Pégalos en [`js/config/servidor.js`](../js/config/servidor.js):

   ```js
   const SUPABASE = {
     url:   "https://abcd1234.supabase.co",
     clave: "sb_publishable_..."
   };
   ```

> **Nunca** pegues una clave que empiece por `sb_secret_` ni la llamada `service_role`. Si alguna vez la publicas, cámbiala en Supabase de inmediato.

3. Prueba en tu computador (puedes abrir `index.html` con doble clic):
   - **Promos → ⚙ Gestionar promos**, entra al panel y luego al servidor con tu correo y contraseña.
   - Crea una promo real. El catálogo empieza **vacío**.
   - Abre el sitio en otro navegador o en una ventana de incógnito: la promo debe aparecer.
   - Haz una reserva allí y comprueba que sale en **Reservas recientes** (botón **Actualizar**). Anúlala para recuperar las unidades.

**Restablecer promos demo** publica promos con precios inventados y borra las tuyas. No lo uses con el sitio ya publicado.

## Parte 3 · Publicar el sitio

### Antes de publicar

- Revisa el número de WhatsApp en `js/config/negocio.js`. El que se cambia desde el panel solo vale en ese navegador.
- Reemplaza la dirección, el horario y la historia de ejemplo (en el mismo archivo).
- La clave temporal de `js/config/admin.js` **queda a la vista** de quien visite el sitio. Con ella se entra al panel local, que solo muestra los datos del navegador del propio visitante. Las promos del servidor siguen protegidas por tu cuenta de Supabase. **No uses esa clave como contraseña de Supabase.**
- Datos personales: el servidor guarda nombre y teléfono de quien reserva. En Colombia aplica la Ley 1581 de 2012: publica tu política de tratamiento de datos, usa los datos solo para el pedido y borra las reservas que ya no necesites. Pide asesoría si tienes dudas; la frase del formulario no sustituye la política.

### Preparar la carpeta

Publica **solo** `index.html`, `assets`, `css` y `js`. Desde la carpeta del proyecto, en PowerShell:

```powershell
$destino = "$HOME\Desktop\publicar-floristeria-$(Get-Date -Format yyyyMMdd-HHmm)"
New-Item -ItemType Directory $destino | Out-Null
Copy-Item .\index.html, .\assets, .\css, .\js -Destination $destino -Recurse
$destino
```

### Subirla (opción sencilla: Netlify)

1. Entra en <https://app.netlify.com/drop> con una cuenta gratuita.
2. Arrastra la carpeta que acabas de crear.
3. Abre la dirección que te dan y repite las pruebas desde tu celular.

Para actualizar el diseño o el código, crea otra carpeta y súbela en **Deploys** del mismo sitio. Para cambiar promos **no hace falta volver a publicar**: se hace desde el panel.

## Cómo se protege

| Acción | Visitante | Tú (cuenta en `admins`) |
|---|---|---|
| Ver promos vigentes | Sí | Sí |
| Ver promos pausadas, agotadas o fuera de fecha | No | Sí |
| Crear, editar, activar, cambiar stock | No | Sí |
| Reservar (descuenta stock) | Sí, con límites | Sí, con los mismos límites |
| Ver nombres y teléfonos de las reservas | No | Sí |

Límites de reserva: máximo 10 unidades por vez, 3 reservas activas por teléfono en una hora y 20 reservas por promo cada 10 minutos. Los dos últimos **no detienen** a alguien decidido, que puede inventar teléfonos y dejar una promo sin stock. Revisa las reservas y anula las falsas. Si pasa seguido, el siguiente paso es añadir un CAPTCHA, o descontar el stock solo cuando confirmes.

Para cambiar estos números edita la función `reservar` de `supabase.sql` y vuelve a ejecutarlo. El tope de 10 también está en `js/services/promosSupabase.js` (`MAX_POR_RESERVA`).

## Si algo falla

| Lo que ves | Qué revisar |
|---|---|
| "No hay conexión con el servidor" | La URL de `servidor.js`, tu internet y que el proyecto no esté en pausa (el plan gratuito puede pausar proyectos sin actividad) |
| "El servidor no pudo completar la operación (error 401)" | La publishable key |
| Error 404 | Que `supabase.sql` se haya ejecutado completo |
| "Correo o contraseña incorrectos" | El usuario de **Authentication → Users** y que esté confirmado |
| "Esa cuenta no está autorizada" | Parte 1, paso 4 |
| El cliente no ve una promo | En el panel, su estado debe ser **Activa**. Los cambios tardan hasta un minuto en una página ya abierta |
| El panel sigue diciendo "solo en este navegador" | `servidor.js` tiene algún valor vacío, o no volviste a publicar |

El respaldo del panel **no** incluye las promos del servidor. Puedes descargarlas desde **Table Editor** en Supabase.

Para volver al modo local, deja `url` y `clave` vacías.
