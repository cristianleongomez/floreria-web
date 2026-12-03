-- ============================================================
-- Floristería D.J · promos de temporada y flash en Supabase
-- Pégalo completo en Supabase > SQL Editor y pulsa "Run".
-- Se puede ejecutar varias veces: no borra promos ni reservas.
-- Aquí están las reglas de seguridad. El navegador no es de fiar:
-- permisos, vigencia y stock se comprueban en la base de datos.
-- ============================================================

-- ---------- Tablas ----------
create table if not exists public.promos (
  id             text primary key check (char_length(id) between 1 and 64),
  titulo         text not null check (char_length(titulo) between 1 and 60),
  tipo           text not null check (tipo in ('flash','temporada')),
  etiqueta       text not null check (char_length(etiqueta) between 1 and 30),
  emoji          text not null default '💐' check (char_length(emoji) <= 16),
  descripcion    text not null default '' check (char_length(descripcion) <= 160),
  precio         integer not null check (precio > 0),
  precio_normal  integer not null,
  stock          integer not null check (stock between 0 and 9999),
  inicia         timestamptz,
  cierra         timestamptz,
  boton          text not null default 'Reservar ahora' check (char_length(boton) between 1 and 28),
  activa         boolean not null default true,
  demo           boolean not null default false,
  creado         timestamptz not null default now(),
  check (precio_normal > precio),
  check (inicia is null or cierra is null or cierra > inicia)
);

-- Datos personales de clientes: solo los puede leer un administrador.
create table if not exists public.reservas (
  id        bigint generated always as identity primary key,
  promo_id  text not null,
  titulo    text not null,
  precio    integer not null,
  cantidad  integer not null check (cantidad > 0),
  nombre    text not null,
  telefono  text not null,
  hora      text not null default '',
  nota      text not null default '',
  anulada   boolean not null default false,
  creado    timestamptz not null default now()
);
create index if not exists reservas_creado on public.reservas (creado desc);

-- Quién puede administrar. Tener una cuenta NO basta: hay que estar en esta lista.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- ---------- ¿El usuario actual es administrador? ----------
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins a where a.user_id = (select auth.uid())) $$;

-- ---------- Permisos ----------
alter table public.promos   enable row level security;
alter table public.reservas enable row level security;
alter table public.admins   enable row level security;   -- sin políticas: nadie la lee ni la cambia desde la API

revoke all on public.promos, public.reservas, public.admins from anon, authenticated;
grant select                         on public.promos   to anon;
grant select, insert, update, delete on public.promos   to authenticated;
grant select, delete                 on public.reservas to authenticated;

-- El público solo ve lo vigente; el administrador ve todo
drop policy if exists promos_ver on public.promos;
create policy promos_ver on public.promos for select to anon, authenticated using (
  (activa and stock > 0 and (inicia is null or inicia <= now()) and (cierra is null or cierra > now()))
  or public.es_admin()
);
drop policy if exists promos_crear on public.promos;
create policy promos_crear on public.promos for insert to authenticated with check (public.es_admin());
drop policy if exists promos_editar on public.promos;
create policy promos_editar on public.promos for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists promos_borrar on public.promos;
create policy promos_borrar on public.promos for delete to authenticated using (public.es_admin());

drop policy if exists reservas_ver on public.reservas;
create policy reservas_ver on public.reservas for select to authenticated using (public.es_admin());
drop policy if exists reservas_borrar on public.reservas;
create policy reservas_borrar on public.reservas for delete to authenticated using (public.es_admin());

-- ---------- Reservar (público) ----------
-- Única forma en que un visitante cambia algo. "for update" bloquea la fila:
-- dos clientes no pueden llevarse la última unidad.
create or replace function public.reservar(
  p_id text, p_nombre text, p_telefono text, p_cantidad integer, p_hora text default '', p_nota text default ''
) returns public.promos
language plpgsql security definer set search_path = ''
as $$
declare
  v public.promos;
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_tel    text := regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g');
begin
  if char_length(v_nombre) < 1 or char_length(v_nombre) > 60 then raise exception 'Escribe tu nombre.'; end if;
  if char_length(v_tel) < 7 or char_length(v_tel) > 15 or char_length(p_telefono) > 20 then raise exception 'Escribe un teléfono válido.'; end if;
  if p_cantidad is null or p_cantidad < 1 then raise exception 'La cantidad mínima es 1.'; end if;
  if p_cantidad > 10 then raise exception 'Para más de 10 unidades escríbenos por WhatsApp.'; end if;
  if char_length(coalesce(p_hora, '')) > 20 or char_length(coalesce(p_nota, '')) > 200 then raise exception 'La hora o la nota son demasiado largas.'; end if;

  select * into v from public.promos where id = p_id for update;
  if not found or not v.activa or v.stock <= 0
     or (v.inicia is not null and v.inicia > now())
     or (v.cierra is not null and v.cierra <= now()) then
    raise exception 'Esta promo ya no está disponible.';
  end if;

  /* Freno contra reservas falsas. No lo impide todo (el teléfono se puede inventar):
     por eso hay además un tope por promo y el administrador puede anular. */
  perform pg_advisory_xact_lock(hashtext('reservar:' || v_tel));
  if (select count(*) from public.reservas r
      where regexp_replace(r.telefono, '\D', '', 'g') = v_tel and not r.anulada and r.creado > now() - interval '1 hour') >= 3 then
    raise exception 'Ya tienes varias reservas recientes. Escríbenos por WhatsApp.';
  end if;
  if (select count(*) from public.reservas r
      where r.promo_id = p_id and r.creado > now() - interval '10 minutes') >= 20 then
    raise exception 'Hay muchas reservas en este momento. Escríbenos por WhatsApp.';
  end if;

  if p_cantidad > v.stock then
    raise exception '%', case when v.stock = 1 then 'Solo queda 1 unidad.' else 'Solo quedan ' || v.stock || ' unidades.' end;
  end if;

  update public.promos set stock = stock - p_cantidad where id = p_id returning * into v;
  insert into public.reservas (promo_id, titulo, precio, cantidad, nombre, telefono, hora, nota)
  values (v.id, v.titulo, v.precio, p_cantidad, v_nombre, btrim(p_telefono), coalesce(p_hora, ''), btrim(coalesce(p_nota, '')));
  return v;
end $$;

-- ---------- Operaciones del administrador ----------
-- +1 / -1 sobre el valor actual, para no pisar una reserva que acaba de entrar
create or replace function public.ajustar_stock(p_id text, p_delta integer) returns public.promos
language plpgsql security definer set search_path = ''
as $$
declare v public.promos;
begin
  if not public.es_admin() then raise exception 'No tienes permiso para hacer este cambio.'; end if;
  update public.promos set stock = least(9999, greatest(0, stock + p_delta)) where id = p_id returning * into v;
  if not found then raise exception 'Esa promo ya no existe.'; end if;
  return v;
end $$;

-- Anula una reserva y devuelve las unidades, una sola vez
create or replace function public.anular_reserva(p_id bigint) returns void
language plpgsql security definer set search_path = ''
as $$
declare r public.reservas;
begin
  if not public.es_admin() then raise exception 'No tienes permiso para hacer este cambio.'; end if;
  update public.reservas set anulada = true where id = p_id and not anulada returning * into r;
  if not found then raise exception 'Esa reserva ya estaba anulada o no existe.'; end if;
  update public.promos set stock = least(9999, stock + r.cantidad) where id = r.promo_id;
end $$;

-- Reemplaza todas las promos en una sola transacción (botón "Restablecer promos demo")
create or replace function public.reemplazar_promos(p_promos jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then raise exception 'No tienes permiso para hacer este cambio.'; end if;
  delete from public.promos where true;
  insert into public.promos (id, titulo, tipo, etiqueta, emoji, descripcion, precio, precio_normal, stock, inicia, cierra, boton, activa, demo, creado)
  select x.id, x.titulo, x.tipo, x.etiqueta, x.emoji, x.descripcion, x.precio, x.precio_normal, x.stock, x.inicia, x.cierra, x.boton, x.activa, x.demo,
         now() - (t.n * interval '1 millisecond')
  from jsonb_array_elements(p_promos) with ordinality as t(fila, n),
       jsonb_populate_record(null::public.promos, t.fila) as x;
end $$;

-- ---------- Quién puede ejecutar cada función ----------
revoke all on function public.es_admin()                                   from public, anon, authenticated;
revoke all on function public.reservar(text, text, text, integer, text, text) from public, anon, authenticated;
revoke all on function public.ajustar_stock(text, integer)                 from public, anon, authenticated;
revoke all on function public.anular_reserva(bigint)                       from public, anon, authenticated;
revoke all on function public.reemplazar_promos(jsonb)                     from public, anon, authenticated;

grant execute on function public.es_admin()                                    to anon, authenticated;  -- la usan las políticas
grant execute on function public.reservar(text, text, text, integer, text, text) to anon, authenticated;
grant execute on function public.ajustar_stock(text, integer)                  to authenticated;
grant execute on function public.anular_reserva(bigint)                        to authenticated;
grant execute on function public.reemplazar_promos(jsonb)                      to authenticated;

-- Refresca la API para que vea los cambios de inmediato
notify pgrst, 'reload schema';

-- ============================================================
-- DESPUÉS: crea tu usuario en Authentication > Users y ejecuta SOLO esta línea,
-- cambiando el correo (quítale los dos guiones del inicio):
--
-- insert into public.admins (user_id) select id from auth.users where email = 'tu-correo@ejemplo.com' on conflict do nothing;
-- ============================================================
