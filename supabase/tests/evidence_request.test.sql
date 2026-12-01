-- R-02: an evidence request writes an audit row, the farmer sees it, and the farmer's
-- evidence moves it to dijawab. Only the exporter that owns the plot's consent can request.
begin;
select plan(8);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'exporter@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'farmer@test.local'),
  ('00000000-0000-0000-0000-0000000000a4', 'other-exporter@test.local');
insert into public.exporters (id, name) values
  ('00000000-0000-0000-0000-0000000000e1', 'Eksportir Satu'),
  ('00000000-0000-0000-0000-0000000000e2', 'Eksportir Dua');
insert into public.farmers (id, created_by_exporter, name) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'Petani Satu');
insert into public.profiles (id, role, exporter_id, farmer_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'exporter', '00000000-0000-0000-0000-0000000000e1', null),
  ('00000000-0000-0000-0000-0000000000a2', 'farmer', null, '00000000-0000-0000-0000-0000000000f1'),
  ('00000000-0000-0000-0000-0000000000a4', 'exporter', '00000000-0000-0000-0000-0000000000e2', null);
insert into public.consents (farmer_id, exporter_id, method, granted_at) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'paper_form', now());
insert into public.plots (id, farmer_id, label, geom, declared_area_ha) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'Kebun', 'SRID=4326;POINT(107.6 -7.2)', 0.5);

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$insert into public.evidence_requests (id, plot_id, exporter_id, message) values
    ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-0000000000b1',
     '00000000-0000-0000-0000-0000000000e1', 'Mohon kirim foto agroforestri')$$,
  'exporter with consent requests evidence');
select is(
  (select detail->>'request_id' from public.audit_logs where action = 'evidence.requested'),
  '00000000-0000-0000-0000-00000000e001', 'the request wrote an audit row');
select is((select actor_id::text from public.audit_logs where action = 'evidence.requested'),
  '00000000-0000-0000-0000-0000000000a1', 'the audit row names the requesting user');

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select throws_ok(
  $$insert into public.evidence_requests (plot_id, exporter_id, message) values
    ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000e2', 'x')$$,
  '42501', null, 'an exporter without consent cannot request evidence');

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is((select status from public.evidence_requests), 'terkirim', 'the farmer sees the open request');
-- No update policy for farmers: the statement matches no visible row and changes nothing.
update public.evidence_requests set status = 'selesai';
select is((select status from public.evidence_requests), 'terkirim', 'the farmer cannot change the request status directly');
insert into public.evidence (request_id, plot_id, kind, lat, lon, accuracy_m) values
  ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-0000000000b1', 'gps', -7.2, 107.6, 6);
select is((select status from public.evidence_requests), 'dijawab', 'the farmer''s evidence answers the request');
select isnt((select answered_at from public.evidence_requests), null, 'answered_at is set');

select * from finish();
rollback;
