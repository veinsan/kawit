-- U-01: the farmer revokes consent from the app (Izin Data, Cabut), after which the exporter
-- reads neither the plot, the phone number, the evidence row, nor the evidence photo.
begin;
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'exporter@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'farmer@test.local'),
  ('00000000-0000-0000-0000-0000000000a3', 'other-farmer@test.local');
insert into public.exporters (id, name) values ('00000000-0000-0000-0000-0000000000e1', 'Eksportir Satu');
insert into public.farmers (id, created_by_exporter, name) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'Petani Satu'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000e1', 'Petani Dua');
insert into public.profiles (id, role, exporter_id, farmer_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'exporter', '00000000-0000-0000-0000-0000000000e1', null),
  ('00000000-0000-0000-0000-0000000000a2', 'farmer', null, '00000000-0000-0000-0000-0000000000f1'),
  ('00000000-0000-0000-0000-0000000000a3', 'farmer', null, '00000000-0000-0000-0000-0000000000f2');
insert into public.consents (farmer_id, exporter_id, method, granted_at) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'paper_form', now());
insert into public.farmer_private (farmer_id, phone) values ('00000000-0000-0000-0000-0000000000f1', '6281200000000');
insert into public.plots (id, farmer_id, label, geom, declared_area_ha) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'Kebun', 'SRID=4326;POINT(107.6 -7.2)', 0.5);

-- The farmer sends a field photo for own plot, as the farmer view does.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values
    ('evidence', '00000000-0000-0000-0000-0000000000f1/00000000-0000-0000-0000-0000000000b1/foto.jpg', '00000000-0000-0000-0000-0000000000a2')$$,
  'farmer uploads into own folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values
    ('evidence', '00000000-0000-0000-0000-0000000000f2/x/foto.jpg', '00000000-0000-0000-0000-0000000000a2')$$,
  '42501', null, 'farmer cannot upload into another farmer''s folder');
select lives_ok(
  $$insert into public.evidence (plot_id, kind, storage_path, lat, lon, accuracy_m) values
    ('00000000-0000-0000-0000-0000000000b1', 'photo',
     '00000000-0000-0000-0000-0000000000f1/00000000-0000-0000-0000-0000000000b1/foto.jpg', -7.2, 107.6, 8)$$,
  'farmer records the evidence row');

-- Another farmer sees none of it.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select is((select count(*)::int from storage.objects where bucket_id = 'evidence'), 0, 'another farmer reads no photo');
select is((select count(*)::int from public.evidence), 0, 'another farmer reads no evidence row');

-- With consent the exporter sees the plot, phone, evidence row, and photo.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select count(*)::int from public.plots) + (select count(*)::int from public.farmer_private)
    + (select count(*)::int from public.evidence) + (select count(*)::int from storage.objects where bucket_id = 'evidence'),
  4, 'exporter with consent reads plot, phone, evidence row, and photo');

-- Cabut: the farmer revokes through RLS.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select lives_ok(
  $$update public.consents set revoked_at = now() where exporter_id = '00000000-0000-0000-0000-0000000000e1' and revoked_at is null$$,
  'farmer revokes consent');

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.plots), 0, 'after Cabut the exporter reads no plot geometry');
select is((select count(*)::int from public.farmer_private), 0, 'after Cabut the exporter reads no phone number');
select is((select count(*)::int from public.evidence), 0, 'after Cabut the exporter reads no evidence row');
select is((select count(*)::int from storage.objects where bucket_id = 'evidence'), 0, 'after Cabut the exporter reads no photo');

-- Izinkan again: a new app consent restores access.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
insert into public.consents (farmer_id, exporter_id, method, granted_at) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'app', now());
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.plots), 1, 'after Izinkan the exporter reads the plot again');

select * from finish();
rollback;
