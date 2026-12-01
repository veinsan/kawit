-- C-01: command center figures. Security invoker throughout, so the caller's RLS decides
-- what is counted: an exporter counts only plots of farmers with active consent.

-- Readiness of every visible lot. ineligible counts deliveries in an EU lot that fail the
-- rule of lot_items_eu_guard today (no plot, no active consent, or plot not verified),
-- for example after a farmer revoked consent. Keep it in step with assert_eu_eligible.
create view public.lot_readiness with (security_invoker = true) as
  select
    l.id as lot_id,
    l.code,
    l.market,
    count(li.id)::int as deliveries,
    coalesce(sum(d.weight_g), 0)::bigint as weight_g,
    (count(li.id) filter (
      where l.market = 'eu' and not (
        d.plot_id is not null
        and public.has_active_consent(d.farmer_id, l.exporter_id)
        and public.plot_is_verified(d.plot_id)
      )
    ))::int as ineligible
  from public.lots l
  left join public.lot_items li on li.lot_id = l.id
  left join public.deliveries d on d.id = li.delivery_id
  group by l.id;

grant select on public.lot_readiness to authenticated;
revoke all on public.lot_readiness from anon;

-- KPI cards and task queue counts (docs/PRD.md US-03). Weight stays in grams.
create function public.exporter_kpis() returns jsonb
language sql stable security invoker set search_path = '' as $$
  with latest as (
    select distinct on (c.plot_id) c.plot_id, c.id, c.status
    from public.plot_checks c
    order by c.plot_id, c.computed_at desc, c.id desc
  ), consented as (
    select f.id from public.farmers f where public.exporter_sees_farmer(f.id)
  ), ready as (
    select * from public.lot_readiness where market = 'eu' and deliveries > 0 and ineligible = 0
  )
  select jsonb_build_object(
    'plots', (select count(*) from public.plots),
    'plots_verified', (select count(*) from public.plot_verification where verified),
    'farmers_consented', (select count(*) from consented),
    'farmers_mapped', (select count(*) from consented c where exists (select 1 from public.plots p where p.farmer_id = c.id)),
    'farmers_without_consent', (
      select count(*) from public.farmers f
      where f.created_by_exporter = public.current_exporter_id() and not public.exporter_sees_farmer(f.id)
    ),
    'plots_to_review', (
      select count(*) from latest l
      where l.status <> 'HIJAU' and not exists (select 1 from public.reviews r where r.check_id = l.id)
    ),
    'lots_ready', (select count(*) from ready),
    'lots_blocked', (select count(*) from public.lot_readiness where market = 'eu' and ineligible > 0),
    'verified_eu_g', (select coalesce(sum(weight_g), 0) from ready)
  );
$$;

revoke execute on function public.exporter_kpis() from public, anon;
grant execute on function public.exporter_kpis() to authenticated;
