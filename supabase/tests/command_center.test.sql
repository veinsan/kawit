-- C-01: every KPI equals the hand-counted value of a small fixture, under the exporter's RLS.
begin;
select plan(11);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a1@test.local');
insert into public.exporters (id, name) values ('00000000-0000-0000-0000-0000000000e1', 'Eksportir Satu');
insert into public.profiles (id, role, exporter_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'exporter', '00000000-0000-0000-0000-0000000000e1');

-- f1: consent, plots p1 (HIJAU) and p2 (BIRU, no decision). f2: consent, no plot.
-- f3: never consented, plot p3. f4: consented, HIJAU plot p4 in lot L2, revokes later.
insert into public.farmers (id, created_by_exporter, name) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'Satu'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000e1', 'Dua'),
  ('00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000e1', 'Tiga'),
  ('00000000-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-0000000000e1', 'Empat');
insert into public.consents (id, farmer_id, exporter_id, method, granted_at) values
  ('00000000-0000-0000-0000-000000000c01', '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'app', now()),
  ('00000000-0000-0000-0000-000000000c02', '00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000e1', 'app', now()),
  ('00000000-0000-0000-0000-000000000c04', '00000000-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-0000000000e1', 'app', now());
insert into public.plots (id, farmer_id, label, geom, declared_area_ha) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'P1', 'SRID=4326;POINT(107.6 -7.2)', 0.5),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000f1', 'P2', 'SRID=4326;POINT(107.61 -7.2)', 0.5),
  ('00000000-0000-0000-0000-0000000000b3', '00000000-0000-0000-0000-0000000000f3', 'P3', 'SRID=4326;POINT(107.62 -7.2)', 0.5),
  ('00000000-0000-0000-0000-0000000000b4', '00000000-0000-0000-0000-0000000000f4', 'P4', 'SRID=4326;POINT(107.63 -7.2)', 0.5);
insert into public.plot_checks (plot_id, analysis_area_ha, forest2020_ha, loss_ha_by_year, loss_total_ha,
  estate_overlap_ha, status, reason_codes, thresholds, data_version) values
  ('00000000-0000-0000-0000-0000000000b1', 0.5, 0, '{}', 0, 0, 'HIJAU', '{clear}', '{}', 'test'),
  ('00000000-0000-0000-0000-0000000000b2', 0.5, 0.5, '{}', 0, 0.5, 'BIRU', '{in_forest_estate}', '{}', 'test'),
  ('00000000-0000-0000-0000-0000000000b3', 0.5, 0.5, '{}', 0, 0, 'KUNING', '{forest_2020_present}', '{}', 'test'),
  ('00000000-0000-0000-0000-0000000000b4', 0.5, 0, '{}', 0, 0, 'HIJAU', '{clear}', '{}', 'test');
insert into public.deliveries (id, exporter_id, farmer_id, plot_id, weight_g, price_per_kg_rp, delivered_on) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f1',
   '00000000-0000-0000-0000-0000000000b1', 60000, 110000, '2026-06-01'),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f4',
   '00000000-0000-0000-0000-0000000000b4', 40000, 110000, '2026-06-02'),
  ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f1',
   '00000000-0000-0000-0000-0000000000b2', 25000, 100000, '2026-06-03');
insert into public.lots (id, exporter_id, code, market) values
  ('00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-0000000000e1', 'L1', 'eu'),
  ('00000000-0000-0000-0000-00000000a002', '00000000-0000-0000-0000-0000000000e1', 'L2', 'eu'),
  ('00000000-0000-0000-0000-00000000a003', '00000000-0000-0000-0000-0000000000e1', 'R1', 'reguler'),
  ('00000000-0000-0000-0000-00000000a004', '00000000-0000-0000-0000-0000000000e1', 'L3', 'eu');
insert into public.lot_items (lot_id, delivery_id) values
  ('00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-0000000000d1'),
  ('00000000-0000-0000-0000-00000000a002', '00000000-0000-0000-0000-0000000000d4'),
  ('00000000-0000-0000-0000-00000000a003', '00000000-0000-0000-0000-0000000000d5');
-- f4 revokes after the delivery entered the EU lot L2, so L2 is now blocked.
update public.consents set revoked_at = now() where id = '00000000-0000-0000-0000-000000000c04';

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select is((public.exporter_kpis()->>'plots')::int, 2, 'plots: P1 and P2; P3 and P4 are hidden without consent');
select is((public.exporter_kpis()->>'plots_verified')::int, 1, 'plots_verified: P1 (HIJAU)');
select is((public.exporter_kpis()->>'farmers_consented')::int, 2, 'farmers_consented: Satu and Dua');
select is((public.exporter_kpis()->>'farmers_mapped')::int, 1, 'farmers_mapped: Satu has plots, Dua has none');
select is((public.exporter_kpis()->>'farmers_without_consent')::int, 2, 'farmers_without_consent: Tiga and Empat');
select is((public.exporter_kpis()->>'plots_to_review')::int, 1, 'plots_to_review: P2 is BIRU without a decision');
select is((public.exporter_kpis()->>'lots_ready')::int, 1, 'lots_ready: L1; L3 is empty and R1 is regular');
select is((public.exporter_kpis()->>'lots_blocked')::int, 1, 'lots_blocked: L2 after the revoked consent');
select is((public.exporter_kpis()->>'verified_eu_g')::bigint, 60000::bigint, 'verified_eu_g: only the ready lot L1');
select is((select ineligible from public.lot_readiness where code = 'L2'), 1, 'lot_readiness names the blocked delivery');

-- A passing decision on P2 removes it from the queue and makes it verified.
reset role;
insert into public.reviews (plot_id, check_id, exporter_id, reviewer_id, decision, reason)
  select plot_id, id, '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1', 'lolos_catatan', 'Perjanjian LMDH ada'
  from public.plot_checks where plot_id = '00000000-0000-0000-0000-0000000000b2';
set local role authenticated;
select is(public.exporter_kpis() - 'farmers_consented' - 'farmers_mapped' - 'farmers_without_consent' - 'lots_ready'
            - 'lots_blocked' - 'verified_eu_g' - 'plots',
          '{"plots_verified": 2, "plots_to_review": 0}'::jsonb, 'a decision moves P2 from the queue to verified');

select * from finish();
rollback;
