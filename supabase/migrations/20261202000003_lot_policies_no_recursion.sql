-- lots_farmer_select read lot_items, and lot_items_exporter_all read lots: each policy
-- re-entered the other's RLS, so any read of lots failed with "infinite recursion".
-- Security definer helpers answer the cross-table questions without going through RLS.

create function public.exporter_owns_lot(p_lot uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.lots where id = p_lot and exporter_id = public.current_exporter_id()
  );
$$;

create function public.farmer_has_delivery_in_lot(p_lot uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.lot_items li
    join public.deliveries d on d.id = li.delivery_id
    where li.lot_id = p_lot and d.farmer_id = public.current_farmer_id()
  );
$$;

revoke execute on function public.exporter_owns_lot(uuid) from public, anon;
revoke execute on function public.farmer_has_delivery_in_lot(uuid) from public, anon;
grant execute on function public.exporter_owns_lot(uuid) to authenticated;
grant execute on function public.farmer_has_delivery_in_lot(uuid) to authenticated;

drop policy lots_farmer_select on public.lots;
create policy lots_farmer_select on public.lots for select to authenticated
  using (public.farmer_has_delivery_in_lot(id));

drop policy lot_items_exporter_all on public.lot_items;
create policy lot_items_exporter_all on public.lot_items for all to authenticated
  using (public.exporter_owns_lot(lot_id))
  with check (
    public.exporter_owns_lot(lot_id)
    and exists (
      select 1 from public.deliveries d
      where d.id = delivery_id and d.exporter_id = (select public.current_exporter_id())
    )
  );

drop policy dossiers_exporter_select on public.dossiers;
create policy dossiers_exporter_select on public.dossiers for select to authenticated
  using (public.exporter_owns_lot(lot_id));
