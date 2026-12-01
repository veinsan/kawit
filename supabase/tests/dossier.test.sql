-- L-03: dossier rows and GeoJSON files are readable only by the exporter that owns the lot.
begin;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a1@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'a2@test.local');
insert into public.exporters (id, name) values
  ('00000000-0000-0000-0000-0000000000e1', 'Eksportir Satu'),
  ('00000000-0000-0000-0000-0000000000e2', 'Eksportir Dua');
insert into public.profiles (id, role, exporter_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'exporter', '00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-0000000000a2', 'exporter', '00000000-0000-0000-0000-0000000000e2');
insert into public.lots (id, exporter_id, code, market) values
  ('00000000-0000-0000-0000-00000000101a', '00000000-0000-0000-0000-0000000000e1', 'EU-T', 'eu');
-- Written by the API as the table owner and service role, as in POST /lots/{id}/dossier.
insert into public.dossiers (id, lot_id, snapshot, geojson_path) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000000101a', '{}',
   '00000000-0000-0000-0000-0000000000e1/00000000-0000-0000-0000-00000000101a/d1.geojson');
insert into storage.objects (bucket_id, name) values
  ('dossiers', '00000000-0000-0000-0000-0000000000e1/00000000-0000-0000-0000-00000000101a/d1.geojson');

select is((select public from storage.buckets where id = 'dossiers'), false, 'dossiers bucket is private');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.dossiers), 1, 'owner exporter reads its dossier');
select is((select count(*)::int from storage.objects where bucket_id = 'dossiers'), 1, 'owner exporter reads its GeoJSON file');

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is((select count(*)::int from public.dossiers), 0, 'another exporter reads no dossier');
select is((select count(*)::int from storage.objects where bucket_id = 'dossiers'), 0, 'another exporter reads no GeoJSON file');

reset role;
set local role anon;
select is((select count(*)::int from storage.objects where bucket_id = 'dossiers'), 0, 'anonymous reads no GeoJSON file');

select * from finish();
rollback;
