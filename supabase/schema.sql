-- Rocola 292: base de datos en Supabase.
-- Pegá todo esto en Supabase → SQL Editor → New query → Run.
-- Al final, cambiá los dos mails de admins por los de ustedes.

-- Una sola tabla con "documentos" por colección:
--   requests/{uid}  pedidos de cada invitado (cada uno solo puede escribir el suyo)
--   status/{id}     sonó / descartado (solo admins)
--   state/session   fiesta en curso (solo admins)
--   sessions/{id}   fiestas guardadas para estadísticas (solo admins pueden verlas)
create table if not exists public.docs (
  col text not null check (col in ('requests', 'status', 'state', 'sessions')),
  id text not null check (length(id) between 1 and 200),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) < 200000),
  updated_at timestamptz not null default now(),
  primary key (col, id)
);

create table if not exists public.admins (
  email text primary key
);

-- Permisos de la API (por si el proyecto no los da solo). RLS decide qué fila puede tocar cada uno.
grant usage on schema public to anon, authenticated;
grant select on public.docs to anon, authenticated;
grant insert, update, delete on public.docs to authenticated;

alter table public.docs enable row level security;
alter table public.admins enable row level security;  -- sin políticas: nadie la lee desde la app

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "leer" on public.docs;
drop policy if exists "crear" on public.docs;
drop policy if exists "editar" on public.docs;
drop policy if exists "borrar" on public.docs;

create policy "leer" on public.docs for select to anon, authenticated
  using (col <> 'sessions' or public.is_admin());

create policy "crear" on public.docs for insert to authenticated
  with check (public.is_admin() or (col = 'requests' and id = auth.uid()::text));

create policy "editar" on public.docs for update to authenticated
  using (public.is_admin() or (col = 'requests' and id = auth.uid()::text))
  with check (public.is_admin() or (col = 'requests' and id = auth.uid()::text));

create policy "borrar" on public.docs for delete to authenticated
  using (public.is_admin() or (col = 'requests' and id = auth.uid()::text));

-- Tiempo real (la lista se actualiza sola en todos los teléfonos).
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- Admins: los dos mails con los que van a entrar como admin.
insert into public.admins (email) values
  ('admin1@ejemplo.com'),
  ('admin2@ejemplo.com')
on conflict do nothing;
