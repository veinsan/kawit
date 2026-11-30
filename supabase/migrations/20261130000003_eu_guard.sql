-- EU lot guard. Source: docs/ARCHITECTURE.md section 3.2.
-- Review changes here with docs/skills/review-plot-status/SKILL.md.

-- A plot is verified when its latest check is HIJAU, or the latest review of that
-- latest check is lolos or lolos_catatan. A new check (geometry change) resets it.
create function public.plot_is_verified(p_plot uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with latest_check as (
    select id, status from public.plot_checks
    where plot_id = p_plot
    order by computed_at desc, id desc
    limit 1
  ), latest_review as (
    select r.decision from public.reviews r
    join latest_check c on c.id = r.check_id
    order by r.created_at desc, r.id desc
    limit 1
  )
  select coalesce(
    (select status = 'HIJAU' from latest_check)
      or (select decision in ('lolos', 'lolos_catatan') from latest_review),
    false
  );
$$;

-- Raises when the delivery may not sit in an EU lot of this exporter.
create function public.assert_eu_eligible(p_delivery uuid, p_exporter uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  d record;
begin
  select farmer_id, plot_id into d from public.deliveries where id = p_delivery;
  if d.plot_id is null
     or not public.has_active_consent(d.farmer_id, p_exporter)
     or not public.plot_is_verified(d.plot_id) then
    raise exception 'Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa'
      using errcode = 'P0001', detail = format('delivery_id=%s', p_delivery);
  end if;
end;
$$;

create function public.lot_items_eu_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  l record;
begin
  select market, exporter_id into l from public.lots where id = new.lot_id;
  if l.market = 'eu' then
    perform public.assert_eu_eligible(new.delivery_id, l.exporter_id);
  end if;
  return new;
end;
$$;

create trigger lot_items_eu_guard before insert or update on public.lot_items
  for each row execute function public.lot_items_eu_guard();

-- Closes two ways around the insert guard: switching a regular lot to EU, and
-- moving a delivery that already sits in an EU lot to another plot or farmer.
create function public.lots_eu_market_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  item record;
begin
  if new.market = 'eu' and old.market is distinct from 'eu' then
    for item in select delivery_id from public.lot_items where lot_id = new.id loop
      perform public.assert_eu_eligible(item.delivery_id, new.exporter_id);
    end loop;
  end if;
  return new;
end;
$$;

create trigger lots_eu_market_guard before update of market on public.lots
  for each row execute function public.lots_eu_market_guard();

create function public.deliveries_eu_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  l record;
begin
  select lo.market, lo.exporter_id into l
  from public.lot_items li join public.lots lo on lo.id = li.lot_id
  where li.delivery_id = new.id;
  if l.market = 'eu' then
    perform public.assert_eu_eligible(new.id, l.exporter_id);
  end if;
  return new;
end;
$$;

-- AFTER, so assert_eu_eligible reads the updated row.
create trigger deliveries_eu_guard after update of plot_id, farmer_id on public.deliveries
  for each row execute function public.deliveries_eu_guard();

revoke execute on function public.plot_is_verified(uuid) from public, anon;
revoke execute on function public.assert_eu_eligible(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.lot_items_eu_guard() from public, anon, authenticated;
revoke execute on function public.lots_eu_market_guard() from public, anon, authenticated;
revoke execute on function public.deliveries_eu_guard() from public, anon, authenticated;
grant execute on function public.plot_is_verified(uuid) to authenticated;
