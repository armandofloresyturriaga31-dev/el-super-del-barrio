-- Facturas de compra a proveedores para El Súper del Barrio
-- Ejecutar una vez en Supabase > SQL Editor.
create table if not exists public.supplier_invoices (
 id uuid primary key default gen_random_uuid(),
 supplier_name text not null check (char_length(supplier_name) between 1 and 120),
 invoice_number text not null default '' check (char_length(invoice_number) <= 80),
 purchase_date date not null,
 currency text not null check (currency in ('CUP','USD')),
 total numeric(14,2) not null check (total >= 0),
 notes text not null default '' check (char_length(notes) <= 500),
 created_at timestamptz not null default now()
);
create table if not exists public.supplier_invoice_items (
 id uuid primary key default gen_random_uuid(),
 invoice_id uuid not null references public.supplier_invoices(id) on delete cascade,
 description text not null check (char_length(description) between 1 and 140),
 quantity numeric(12,2) not null check (quantity > 0),
 unit_price numeric(14,2) not null check (unit_price >= 0),
 line_total numeric(14,2) not null check (line_total >= 0)
);
alter table public.supplier_invoices enable row level security;
alter table public.supplier_invoice_items enable row level security;
revoke all on public.supplier_invoices, public.supplier_invoice_items from anon, authenticated;
grant select, insert, update, delete on public.supplier_invoices, public.supplier_invoice_items to authenticated;
drop policy if exists "Admins manage supplier invoices" on public.supplier_invoices;
create policy "Admins manage supplier invoices" on public.supplier_invoices for all to authenticated
 using (exists (select 1 from public.admin_users a where a.user_id=(select auth.uid())))
 with check (exists (select 1 from public.admin_users a where a.user_id=(select auth.uid())));
drop policy if exists "Admins manage supplier invoice items" on public.supplier_invoice_items;
create policy "Admins manage supplier invoice items" on public.supplier_invoice_items for all to authenticated
 using (exists (select 1 from public.admin_users a where a.user_id=(select auth.uid())))
 with check (exists (select 1 from public.admin_users a where a.user_id=(select auth.uid())));
create index if not exists supplier_invoices_date_idx on public.supplier_invoices(purchase_date desc);
create index if not exists supplier_invoice_items_invoice_idx on public.supplier_invoice_items(invoice_id);
