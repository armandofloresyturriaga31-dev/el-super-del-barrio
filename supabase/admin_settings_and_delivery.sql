-- Ejecutar una sola vez en Supabase > SQL Editor.
-- Crea la configuración del comercio y zonas de entrega, y permite gestionar categorías.

create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  fee numeric(12,2) not null default 0 check (fee >= 0),
  currency text not null default 'CUP' check (currency in ('CUP','USD')),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.delivery_zones enable row level security;
grant select on public.delivery_zones to anon, authenticated;
grant insert, update, delete on public.delivery_zones to authenticated;
drop policy if exists "Public can view active delivery zones" on public.delivery_zones;
create policy "Public can view active delivery zones" on public.delivery_zones for select to anon, authenticated using (active = true or exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists "Admins manage delivery zones" on public.delivery_zones;
create policy "Admins manage delivery zones" on public.delivery_zones for all to authenticated using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))) with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

create table if not exists public.store_settings (
  setting_key text primary key,
  setting_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.store_settings enable row level security;
grant select on public.store_settings to anon, authenticated;
grant insert, update, delete on public.store_settings to authenticated;
drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings" on public.store_settings for select to anon, authenticated using (true);
drop policy if exists "Admins manage store settings" on public.store_settings;
create policy "Admins manage store settings" on public.store_settings for all to authenticated using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))) with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
drop policy if exists "Public can view categories" on public.categories;
create policy "Public can view categories" on public.categories for select to anon, authenticated using (true);
drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories for all to authenticated using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))) with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

-- Verificación básica:
select table_name from information_schema.tables where table_schema='public' and table_name in ('delivery_zones','store_settings');