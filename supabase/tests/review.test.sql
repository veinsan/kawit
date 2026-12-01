-- R-01: a review decision by the exporter writes an audit row and changes verification.
begin;
select plan(9);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a1@test.local');
insert into public.exporters (id, name) values ('00000000-0000-0000-0000-0000000000e1', 'Eksportir Satu');
insert into public.profiles (id, role, exporter_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'exporter', '00000000-0000-0000-0000-0000000000e1');
insert into public.farmers (id, created_by_exporter, name) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'Petani');
insert into public.consents (farmer_id, exporter_id, method, granted_at) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'app', now());
insert into public.plots (id, farmer_id, label, geom, declared_area_ha) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000f1', 'Kebun BIRU',
   'SRID=4326;POINT(107.596000 -7.272000)', 0.5);
insert into public.plot_checks (id, plot_id, analysis_area_ha, forest2020_ha, loss_ha_by_year, loss_total_ha,
  estate_overlap_ha, status, reason_codes, thresholds, data_version) values
  ('00000000-0000-0000-0000-00000000cc01', '00000000-0000-0000-0000-0000000000c1', 0.5, 0, '{}', 0, 0.5,
   'BIRU', '{in_forest_estate}', '{}', 'test');

select is(public.plot_is_verified('00000000-0000-0000-0000-0000000000c1'), false, 'BIRU without a decision is not verified');

-- The exporter records the decision through RLS, as the web does.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select lives_ok(
  $$insert into public.reviews (plot_id, check_id, exporter_id, reviewer_id, decision, reason) values
    ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000cc01',
     '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1',
     'lolos_catatan', 'Perjanjian LMDH ada, foto agroforestri cocok')$$,
  'exporter records lolos_catatan');

select is((select count(*)::int from public.audit_logs where entity_id = '00000000-0000-0000-0000-0000000000c1'),
  1, 'the decision wrote one audit row the exporter can read');
select is((select detail->>'decision' from public.audit_logs where entity_id = '00000000-0000-0000-0000-0000000000c1'),
  'lolos_catatan', 'audit row holds the decision');
select is((select detail->>'status' from public.audit_logs where entity_id = '00000000-0000-0000-0000-0000000000c1'),
  'BIRU', 'audit row holds the reviewed status');
select is(public.plot_is_verified('00000000-0000-0000-0000-0000000000c1'), true, 'lolos_catatan makes the plot verified');
select is((select verified from public.plot_verification where plot_id = '00000000-0000-0000-0000-0000000000c1'),
  true, 'plot_verification shows the exporter the same verdict');

-- Without consent the plot is hidden from the view too (security_invoker keeps plots RLS).
reset role;
update public.consents set revoked_at = now() where farmer_id = '00000000-0000-0000-0000-0000000000f1';
set local role authenticated;
select is((select count(*)::int from public.plot_verification), 0, 'plot_verification hides plots without consent');

select throws_ok(
  $$insert into public.reviews (plot_id, check_id, exporter_id, reviewer_id, decision, reason) values
    ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000cc01',
     '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000b9', 'lolos', 'x')$$,
  '42501', null, 'a decision cannot be recorded in another reviewer''s name');

reset role;
select * from finish();
rollback;
