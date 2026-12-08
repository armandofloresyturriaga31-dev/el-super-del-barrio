-- Permite que los administradores eliminen pedidos y sus líneas desde el panel.
-- Ejecutar una sola vez en Supabase SQL Editor.
grant delete on public.customer_orders to authenticated;
grant delete on public.customer_order_items to authenticated;

drop policy if exists "Admins can delete customer orders" on public.customer_orders;
create policy "Admins can delete customer orders"
on public.customer_orders
for delete
to authenticated
using (
  exists (
    select 1
    from public.admin_users a
    where a.user_id = (select auth.uid())
  )
);

drop policy if exists "Admins can delete customer order items" on public.customer_order_items;
create policy "Admins can delete customer order items"
on public.customer_order_items
for delete
to authenticated
using (
  exists (
    select 1
    from public.admin_users a
    where a.user_id = (select auth.uid())
  )
);
