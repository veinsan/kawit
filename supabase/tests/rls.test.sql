-- RLS checks for F-02: consent gates exporter access, farmers see only their own data.
begin;
select plan(28);

-- Fixture (as postgres) ------------------------------------------------------
-- e1, e2 exporters; a1 signs in for e1, a2 for e2; b1, b2 sign in as farmers f1, f2.
-- Both farmers were created by e1. Only f1 has given e1 consent.

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a1@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'a2@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'b1@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'b2@test.local');

insert into public.exporters (id, name) values
  ('00000000-0000-0000-0000-0000000000e1', 'Eksportir Satu'),
  ('00000000-0000-0000-0000-0000000000e2', 'Eksportir Dua');

insert into public.farmers (id, created_by_exporter, name) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 'Petani Satu'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000e1', 'Petani Dua');

insert into public.farmer_private (farmer_id, phone) values
  ('00000000-0000-0000-0000-0000000000f1', '0811'),
  ('00000000-0000-0000-0000-0000000000f2', '0812');

insert into public.profiles (id, role, exporter_id, farmer_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'exporter', '00000000-0000-0000-0000-0000000000e1', null),
  ('00000000-0000-0000-0000-0000000000a2', 'exporter', '00000000-0000-0000-0000-0000000000e2', null),
  ('00000000-0000-0000-0000-0000000000b1', 'farmer', null, '00000000-0000-0000-0000-0000000000f1'),
  ('00000000-0000-0000-0000-0000000000b2', 'farmer', null, '00000000-0000-0000-0000-0000000000f2');

insert into public.consents (id, farmer_id, exporter_id, method, granted_at) values
  ('00000000-0000-0000-0000-00000000cc01', '00000000-0000-0000-0000-0000000000f1',
   '00000000-0000-0000-0000-0000000000e1', 'app', now());

insert into public.plots (id, farmer_id, label, geom, declared_area_ha) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000f1', 'Kebun 1',
   'SRID=4326;POINT(107.550000 -7.180000)', 0.5),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000f2', 'Kebun 2',
   'SRID=4326;POINT(107.560000 -7.190000)', 0.5);

insert into public.deliveries (exporter_id, farmer_id, plot_id, weight_g, price_per_kg_rp, delivered_on) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f1',
   '00000000-0000-0000-0000-0000000000c1', 60000, 110000, '2026-07-01'),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f2',
   '00000000-0000-0000-0000-0000000000c2', 60000, 110000, '2026-07-01');

-- A regular lot holding f1's delivery: exporters and farmers both read lots through RLS.
insert into public.lots (id, exporter_id, code, market) values
  ('00000000-0000-0000-0000-0000000001a0', '00000000-0000-0000-0000-0000000000e1', 'REG-1', 'reguler');
insert into public.lot_items (lot_id, delivery_id)
  select '00000000-0000-0000-0000-0000000001a0', id from public.deliveries
  where farmer_id = '00000000-0000-0000-0000-0000000000f1';

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'every public table has RLS enabled');

-- Exporter e1 ----------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select is((select count(*)::int from public.plots), 1, 'e1 sees only the consented plot');
select is((select count(*)::int from public.plots where id = '00000000-0000-0000-0000-0000000000c2'),
  0, 'e1 cannot read a plot without consent');
select is((select count(*)::int from public.farmer_private), 1, 'e1 reads the phone of the consented farmer only');
select is((select count(*)::int from public.farmers), 2, 'e1 lists both farmers it created');
select is((select count(*)::int from public.deliveries), 2, 'e1 reads its own deliveries');
select is((select count(*)::int from public.lots), 1, 'e1 reads its lot (no policy recursion)');
select is((select count(*)::int from public.lot_items), 1, 'e1 reads the items of its lot');
select throws_ok(
  $$insert into public.plots (farmer_id, label, geom, declared_area_ha) values
    ('00000000-0000-0000-0000-0000000000f2', 'X', 'SRID=4326;POINT(107.57 -7.2)', 0.5)$$,
  '42501', null, 'e1 cannot add a plot for a farmer without consent');
select lives_ok(
  $$insert into public.farmers (created_by_exporter, name) values
    ('00000000-0000-0000-0000-0000000000e1', 'Petani Baru') returning id$$,
  'e1 creates a farmer and reads it back in the same statement');

-- Exporter e2, no consent from anyone -------------------------------------------
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';

select is((select count(*)::int from public.plots), 0, 'e2 reads no plots');
select is((select count(*)::int from public.farmers), 0, 'e2 reads no farmers');
select is((select count(*)::int from public.deliveries), 0, 'e2 reads no deliveries of e1');
select is((select count(*)::int from public.lots), 0, 'e2 reads no lots of e1');

-- Farmer f1 -------------------------------------------------------------------
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';

select is((select count(*)::int from public.plots), 1, 'f1 reads own plot only');
select is((select count(*)::int from public.farmers), 1, 'f1 reads own farmer row only');
select is((select count(*)::int from public.farmer_private), 1, 'f1 reads own phone only');
select is((select count(*)::int from public.deliveries), 1, 'f1 reads own deliveries only');
select is((select count(*)::int from public.lots), 1, 'f1 reads the lot holding its delivery');

-- Farmer f2 -------------------------------------------------------------------
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select is((select count(*)::int from public.lots), 0, 'f2 reads no lot without its delivery');

select is((select count(*)::int from public.plots where id = '00000000-0000-0000-0000-0000000000c1'),
  0, 'f2 cannot read the plot of f1');
select is((select count(*)::int from public.consents), 0, 'f2 cannot read consents of f1');

-- f1 revokes consent (Cabut) ------------------------------------------------------
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
update public.consents set revoked_at = now() where id = '00000000-0000-0000-0000-00000000cc01';

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.plots), 0, 'after Cabut, e1 reads no plot of f1');
select is((select count(*)::int from public.farmer_private), 0, 'after Cabut, e1 reads no phone of f1');
-- Exporters have no update policy on consents, so this touches no row.
update public.consents set revoked_at = null where id = '00000000-0000-0000-0000-00000000cc01';
select is((select revoked_at is not null from public.consents
  where id = '00000000-0000-0000-0000-00000000cc01'), true, 'revocation stays after e1 tries to undo it');

-- Anonymous --------------------------------------------------------------------
reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select is((select count(*)::int from public.plots), 0, 'anon reads no plots');
select is((select count(*)::int from public.farmers), 0, 'anon reads no farmers');
select is((select count(*)::int from public.lots), 0, 'anon reads no lots');

reset role;
select * from finish();
rollback;
