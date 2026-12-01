-- The old select policy looked the farmer up again through exporter_knows_farmer(id).
-- That stable function cannot see a row inserted by the same statement, so
-- "insert into farmers ... returning id" failed RLS for the creating exporter.
-- Check the row's own column instead; consent still comes from exporter_sees_farmer.

drop policy farmers_exporter_select on public.farmers;

create policy farmers_exporter_select on public.farmers for select to authenticated
  using (
    created_by_exporter = (select public.current_exporter_id())
    or public.exporter_sees_farmer(id)
  );
