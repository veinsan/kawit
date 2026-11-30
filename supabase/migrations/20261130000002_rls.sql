-- Row level security. Source: docs/ARCHITECTURE.md section 3.1.
-- Anonymous users get no policy anywhere, so they read nothing directly.
-- The API connects with DATABASE_URL as the table owner and bypasses RLS.

-- Helpers. Security definer so policies do not recurse through each other's RLS.

create function public.current_exporter_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select exporter_id from public.profiles
  where id = (select auth.uid()) and role = 'exporter';
$$;

create function public.current_farmer_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select farmer_id from public.profiles
  where id = (select auth.uid()) and role = 'farmer';
$$;

create function public.has_active_consent(p_farmer uuid, p_exporter uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.consents
    where farmer_id = p_farmer and exporter_id = p_exporter
      and granted_at is not null and revoked_at is null
  );
$$;

-- True when the signed-in exporter has active consent from this farmer.
create function public.exporter_sees_farmer(p_farmer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_active_consent(p_farmer, public.current_exporter_id());
$$;

create function public.exporter_sees_plot(p_plot uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.exporter_sees_farmer(farmer_id) from public.plots where id = p_plot;
$$;

create function public.farmer_owns_plot(p_plot uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.plots
    where id = p_plot and farmer_id = public.current_farmer_id()
  );
$$;

-- The farmer was created by the signed-in exporter or gave it consent.
create function public.exporter_knows_farmer(p_farmer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.farmers
    where id = p_farmer and created_by_exporter = public.current_exporter_id()
  ) or public.exporter_sees_farmer(p_farmer);
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

-- Enable RLS on every table --------------------------------------------------

alter table public.exporters enable row level security;
alter table public.farmer_groups enable row level security;
alter table public.farmers enable row level security;
alter table public.farmer_private enable row level security;
alter table public.profiles enable row level security;
alter table public.consents enable row level security;
alter table public.plots enable row level security;
alter table public.plot_checks enable row level security;
alter table public.reviews enable row level security;
alter table public.evidence_requests enable row level security;
alter table public.evidence enable row level security;
alter table public.deliveries enable row level security;
alter table public.lots enable row level security;
alter table public.lot_items enable row level security;
alter table public.dossiers enable row level security;
alter table public.ai_texts enable row level security;
alter table public.audit_logs enable row level security;
alter table public.ref_forest2020 enable row level security;
alter table public.ref_loss enable row level security;
alter table public.ref_forest_estate enable row level security;
alter table public.ref_admin enable row level security;

-- ai_texts has no policy: only the API reads and writes it.

-- Profiles and exporters -------------------------------------------------------

create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));

-- Farmers see exporter names on the Izin Data screen.
create policy exporters_select on public.exporters for select to authenticated
  using (true);

-- Farmer groups ----------------------------------------------------------------

create policy farmer_groups_exporter_all on public.farmer_groups for all to authenticated
  using (exporter_id = (select public.current_exporter_id()))
  with check (exporter_id = (select public.current_exporter_id()));

-- Farmers ----------------------------------------------------------------------
-- The creating exporter sees its farmers, so the task queue can list those without
-- consent. Phone and plots stay behind consent (farmer_private, plots).

create policy farmers_exporter_select on public.farmers for select to authenticated
  using (public.exporter_knows_farmer(id));

create policy farmers_exporter_insert on public.farmers for insert to authenticated
  with check (created_by_exporter = (select public.current_exporter_id()));

create policy farmers_exporter_update on public.farmers for update to authenticated
  using (created_by_exporter = (select public.current_exporter_id()))
  with check (created_by_exporter = (select public.current_exporter_id()));

create policy farmers_exporter_delete on public.farmers for delete to authenticated
  using (created_by_exporter = (select public.current_exporter_id()));

create policy farmers_farmer_select on public.farmers for select to authenticated
  using (id = (select public.current_farmer_id()));

-- Farmer private data ----------------------------------------------------------

create policy farmer_private_exporter_write on public.farmer_private for all to authenticated
  using (public.exporter_sees_farmer(farmer_id))
  with check (public.exporter_sees_farmer(farmer_id));

create policy farmer_private_farmer_select on public.farmer_private for select to authenticated
  using (farmer_id = (select public.current_farmer_id()));

-- Consents ---------------------------------------------------------------------

create policy consents_exporter_select on public.consents for select to authenticated
  using (exporter_id = (select public.current_exporter_id()));

-- An exporter records a paper consent form for a farmer it created.
create policy consents_exporter_insert_paper on public.consents for insert to authenticated
  with check (
    exporter_id = (select public.current_exporter_id())
    and method = 'paper_form'
    and revoked_at is null
    and public.exporter_knows_farmer(farmer_id)
  );

create policy consents_farmer_select on public.consents for select to authenticated
  using (farmer_id = (select public.current_farmer_id()));

create policy consents_farmer_insert on public.consents for insert to authenticated
  with check (farmer_id = (select public.current_farmer_id()) and method = 'app');

-- The farmer grants or revokes (Izinkan, Cabut).
create policy consents_farmer_update on public.consents for update to authenticated
  using (farmer_id = (select public.current_farmer_id()))
  with check (farmer_id = (select public.current_farmer_id()));

-- Plots and checks -------------------------------------------------------------

create policy plots_exporter_all on public.plots for all to authenticated
  using (public.exporter_sees_farmer(farmer_id))
  with check (public.exporter_sees_farmer(farmer_id));

create policy plots_farmer_select on public.plots for select to authenticated
  using (farmer_id = (select public.current_farmer_id()));

-- Checks are written only by the API.
create policy plot_checks_exporter_select on public.plot_checks for select to authenticated
  using (public.exporter_sees_plot(plot_id));

create policy plot_checks_farmer_select on public.plot_checks for select to authenticated
  using (public.farmer_owns_plot(plot_id));

-- Reviews ----------------------------------------------------------------------

create policy reviews_exporter_select on public.reviews for select to authenticated
  using (exporter_id = (select public.current_exporter_id()));

create policy reviews_exporter_insert on public.reviews for insert to authenticated
  with check (
    exporter_id = (select public.current_exporter_id())
    and reviewer_id = (select auth.uid())
    and public.exporter_sees_plot(plot_id)
  );

-- Evidence requests and evidence ------------------------------------------------

create policy evidence_requests_exporter_all on public.evidence_requests for all to authenticated
  using (exporter_id = (select public.current_exporter_id()))
  with check (
    exporter_id = (select public.current_exporter_id())
    and public.exporter_sees_plot(plot_id)
  );

create policy evidence_requests_farmer_select on public.evidence_requests for select to authenticated
  using (public.farmer_owns_plot(plot_id));

create policy evidence_exporter_select on public.evidence for select to authenticated
  using (public.exporter_sees_plot(plot_id));

create policy evidence_farmer_select on public.evidence for select to authenticated
  using (public.farmer_owns_plot(plot_id));

create policy evidence_farmer_insert on public.evidence for insert to authenticated
  with check (public.farmer_owns_plot(plot_id));

-- Deliveries and lots -------------------------------------------------------------

create policy deliveries_exporter_all on public.deliveries for all to authenticated
  using (exporter_id = (select public.current_exporter_id()))
  with check (
    exporter_id = (select public.current_exporter_id())
    and public.exporter_knows_farmer(farmer_id)
  );

create policy deliveries_farmer_select on public.deliveries for select to authenticated
  using (farmer_id = (select public.current_farmer_id()));

create policy lots_exporter_all on public.lots for all to authenticated
  using (exporter_id = (select public.current_exporter_id()))
  with check (exporter_id = (select public.current_exporter_id()));

-- The farmer sees the lot label on Setoran for own deliveries.
create policy lots_farmer_select on public.lots for select to authenticated
  using (exists (
    select 1 from public.lot_items li
    join public.deliveries d on d.id = li.delivery_id
    where li.lot_id = lots.id and d.farmer_id = (select public.current_farmer_id())
  ));

create policy lot_items_exporter_all on public.lot_items for all to authenticated
  using (exists (
    select 1 from public.lots l
    where l.id = lot_id and l.exporter_id = (select public.current_exporter_id())
  ))
  with check (
    exists (
      select 1 from public.lots l
      where l.id = lot_id and l.exporter_id = (select public.current_exporter_id())
    )
    and exists (
      select 1 from public.deliveries d
      where d.id = delivery_id and d.exporter_id = (select public.current_exporter_id())
    )
  );

create policy lot_items_farmer_select on public.lot_items for select to authenticated
  using (exists (
    select 1 from public.deliveries d
    where d.id = delivery_id and d.farmer_id = (select public.current_farmer_id())
  ));

-- Dossiers are written only by the API.
create policy dossiers_exporter_select on public.dossiers for select to authenticated
  using (exists (
    select 1 from public.lots l
    where l.id = lot_id and l.exporter_id = (select public.current_exporter_id())
  ));

-- Audit logs: append only from the web ---------------------------------------------

create policy audit_logs_insert on public.audit_logs for insert to authenticated
  with check (
    actor_id = (select auth.uid())
    and (exporter_id is null or exporter_id = (select public.current_exporter_id()))
  );

create policy audit_logs_select on public.audit_logs for select to authenticated
  using (
    actor_id = (select auth.uid())
    or exporter_id = (select public.current_exporter_id())
  );

-- Reference layers: read by signed-in users, written only by tools/geoprep -----------

create policy ref_forest2020_select on public.ref_forest2020 for select to authenticated using (true);
create policy ref_loss_select on public.ref_loss for select to authenticated using (true);
create policy ref_forest_estate_select on public.ref_forest_estate for select to authenticated using (true);
create policy ref_admin_select on public.ref_admin for select to authenticated using (true);
