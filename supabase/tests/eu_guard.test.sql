-- lot_items_eu_guard cases from docs/skills/review-plot-status/SKILL.md, plus the
-- two bypasses the extra guards close. Runs as postgres: triggers fire regardless of RLS.
begin;
select plan(11);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a1@test.local');
insert into public.exporters (id, name) values ('00000000-0000-0000-0000-0000000000e1', 'Eksportir Satu');
insert into public.farmers (id, created_by_exporter, name) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'Petani aktif'),
  ('00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000e1', 'Petani cabut');
insert into public.consents (farmer_id, exporter_id, method, granted_at, revoked_at) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'app', now(), null),
  ('00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000e1', 'app', now() - interval '2 days', now());

-- c1 HIJAU, c2 BIRU with lolos_catatan, c3 BIRU reviewed on an older check only,
-- c4 MERAH no review (all farmer f1); c5 HIJAU of farmer f3 who revoked consent.
insert into public.plots (id, farmer_id, label, geom, declared_area_ha)
select ('00000000-0000-0000-0000-0000000000c' || n)::uuid,
       case when n = 5 then '00000000-0000-0000-0000-0000000000f3'::uuid
            else '00000000-0000-0000-0000-0000000000f1'::uuid end,
       'Kebun ' || n, 'SRID=4326;POINT(107.550000 -7.180000)', 0.5
from generate_series(1, 5) n;

create function pg_temp.add_check(p_plot uuid, p_status text, p_at timestamptz) returns uuid
language sql as $$
  insert into public.plot_checks (plot_id, analysis_area_ha, forest2020_ha, loss_ha_by_year,
    loss_total_ha, estate_overlap_ha, status, reason_codes, thresholds, data_version, computed_at)
  values (p_plot, 0.5, 0, '{}', 0, 0, p_status, '{}', '{}', 'test', p_at)
  returning id;
$$;

create function pg_temp.add_review(p_plot uuid, p_check uuid, p_decision text) returns void
language sql as $$
  insert into public.reviews (plot_id, check_id, exporter_id, reviewer_id, decision, reason)
  values (p_plot, p_check, '00000000-0000-0000-0000-0000000000e1',
          '00000000-0000-0000-0000-0000000000a1', p_decision, 'test');
$$;

do $$ begin
  perform pg_temp.add_check('00000000-0000-0000-0000-0000000000c1', 'HIJAU', '2026-11-01');
  perform pg_temp.add_review('00000000-0000-0000-0000-0000000000c2',
    pg_temp.add_check('00000000-0000-0000-0000-0000000000c2', 'BIRU', '2026-11-01'), 'lolos_catatan');
  perform pg_temp.add_review('00000000-0000-0000-0000-0000000000c3',
    pg_temp.add_check('00000000-0000-0000-0000-0000000000c3', 'BIRU', '2026-10-01'), 'lolos');
  perform pg_temp.add_check('00000000-0000-0000-0000-0000000000c3', 'BIRU', '2026-11-01');
  perform pg_temp.add_check('00000000-0000-0000-0000-0000000000c4', 'MERAH', '2026-11-01');
  perform pg_temp.add_check('00000000-0000-0000-0000-0000000000c5', 'HIJAU', '2026-11-01');
end $$;

-- Delivery dN comes from plot cN; d6 also from MERAH plot c4; d7 has no plot.
insert into public.deliveries (id, exporter_id, farmer_id, plot_id, weight_g, price_per_kg_rp, delivered_on)
select ('00000000-0000-0000-0000-0000000000d' || n)::uuid,
       '00000000-0000-0000-0000-0000000000e1',
       case when n = 5 then '00000000-0000-0000-0000-0000000000f3'::uuid
            else '00000000-0000-0000-0000-0000000000f1'::uuid end,
       case when n = 6 then '00000000-0000-0000-0000-0000000000c4'::uuid
            when n = 7 then null
            else ('00000000-0000-0000-0000-0000000000c' || n)::uuid end,
       60000, 110000, '2026-07-01'
from generate_series(1, 7) n;

insert into public.lots (id, exporter_id, code, market) values
  ('00000000-0000-0000-0000-00000000a0e0', '00000000-0000-0000-0000-0000000000e1', 'EU-1', 'eu'),
  ('00000000-0000-0000-0000-00000000a0f0', '00000000-0000-0000-0000-0000000000e1', 'REG-1', 'reguler');

-- Case: EU, latest check HIJAU, active consent -> accepted.
select lives_ok($$insert into public.lot_items (lot_id, delivery_id) values
  ('00000000-0000-0000-0000-00000000a0e0', '00000000-0000-0000-0000-0000000000d1')$$,
  'eu: HIJAU with consent is accepted');

-- Case: EU, BIRU with lolos_catatan on the latest check -> accepted.
select lives_ok($$insert into public.lot_items (lot_id, delivery_id) values
  ('00000000-0000-0000-0000-00000000a0e0', '00000000-0000-0000-0000-0000000000d2')$$,
  'eu: BIRU with lolos_catatan on the latest check is accepted');

-- Case: EU, BIRU with a review on an older check only -> refused.
select throws_ok($$insert into public.lot_items (lot_id, delivery_id) values
  ('00000000-0000-0000-0000-00000000a0e0', '00000000-0000-0000-0000-0000000000d3')$$,
  'P0001', 'Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa',
  'eu: BIRU reviewed on an older check only is refused');

-- Case: EU, MERAH without review -> refused.
select throws_ok($$insert into public.lot_items (lot_id, delivery_id) values
  ('00000000-0000-0000-0000-00000000a0e0', '00000000-0000-0000-0000-0000000000d4')$$,
  'P0001', 'Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa',
  'eu: MERAH without review is refused');

-- Case: EU, HIJAU but consent revoked -> refused.
select throws_ok($$insert into public.lot_items (lot_id, delivery_id) values
  ('00000000-0000-0000-0000-00000000a0e0', '00000000-0000-0000-0000-0000000000d5')$$,
  'P0001', 'Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa',
  'eu: HIJAU with revoked consent is refused');

-- Case: regular lot, MERAH -> accepted.
select lives_ok($$insert into public.lot_items (lot_id, delivery_id) values
  ('00000000-0000-0000-0000-00000000a0f0', '00000000-0000-0000-0000-0000000000d6')$$,
  'reguler: MERAH is accepted');

-- Extra: a delivery without a mapped plot never enters an EU lot.
select throws_ok($$insert into public.lot_items (lot_id, delivery_id) values
  ('00000000-0000-0000-0000-00000000a0e0', '00000000-0000-0000-0000-0000000000d7')$$,
  'P0001', 'Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa',
  'eu: delivery without a plot is refused');

-- Extra: switching a regular lot holding a MERAH delivery to EU is refused.
select throws_ok($$update public.lots set market = 'eu' where id = '00000000-0000-0000-0000-00000000a0f0'$$,
  'P0001', 'Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa',
  'switching a regular lot with a MERAH delivery to EU is refused');

-- Extra: moving a delivery inside an EU lot to a MERAH plot is refused.
select throws_ok($$update public.deliveries set plot_id = '00000000-0000-0000-0000-0000000000c4'
  where id = '00000000-0000-0000-0000-0000000000d1'$$,
  'P0001', 'Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa',
  'moving an EU lot delivery to a MERAH plot is refused');

-- A new check on a reviewed plot resets verification.
do $$ begin
  perform pg_temp.add_check('00000000-0000-0000-0000-0000000000c2', 'BIRU', '2026-11-15');
end $$;
select is(public.plot_is_verified('00000000-0000-0000-0000-0000000000c2'), false,
  'a new check on a reviewed plot is no longer verified');
select is(public.plot_is_verified('00000000-0000-0000-0000-0000000000c1'), true,
  'a HIJAU plot is verified');

select * from finish();
rollback;
