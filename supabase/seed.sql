-- Local demo data. Every name is fictional and flagged is_demo ("Data contoh").
-- S-01 extends this file with groups, farmers, plots, and deliveries.
--
-- The password below is for the local stack only and must equal DEMO_PASSWORD in
-- apps/web/.env.local. The hosted project (Q-01) gets its demo users with a secret password.

create function pg_temp.add_demo_user(p_id uuid, p_email text) returns void
language sql as $$
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('kawit-demo-lokal', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), p_id, p_id::text,
          jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
          'email', now(), now(), now());
$$;

select pg_temp.add_demo_user('d0000000-0000-0000-0000-000000000001', 'eksportir@demo.kawit.test');
select pg_temp.add_demo_user('d0000000-0000-0000-0000-000000000002', 'petani@demo.kawit.test');

insert into public.exporters (id, name, is_demo, city, contact_email) values
  ('d0000000-0000-0000-0000-0000000000e1', 'Kopi Raka Preanger', true, 'Kabupaten Bandung, Jawa Barat', 'pemasaran@kopi-raka-preanger.example');

insert into public.farmer_groups (id, exporter_id, name, village, kecamatan) values
  ('d0000000-0000-0000-0000-0000000000a1', 'd0000000-0000-0000-0000-0000000000e1',
   'Kelompok Tani Margamulya', 'Margamulya', 'Pangalengan');

insert into public.farmers (id, group_id, created_by_exporter, user_id, name, doc_status, is_demo) values
  ('d0000000-0000-0000-0000-0000000000f1', 'd0000000-0000-0000-0000-0000000000a1',
   'd0000000-0000-0000-0000-0000000000e1', 'd0000000-0000-0000-0000-000000000002',
   'Pak Asep', 'lmdh', true),
  ('d0000000-0000-0000-0000-0000000000f2', 'd0000000-0000-0000-0000-0000000000a1',
   'd0000000-0000-0000-0000-0000000000e1', null, 'Ibu Euis', 'stdb', true),
  ('d0000000-0000-0000-0000-0000000000f3', 'd0000000-0000-0000-0000-0000000000a1',
   'd0000000-0000-0000-0000-0000000000e1', null, 'Pak Dadang', 'none', true);

insert into public.profiles (id, role, exporter_id, farmer_id, display_name) values
  ('d0000000-0000-0000-0000-000000000001', 'exporter', 'd0000000-0000-0000-0000-0000000000e1', null, 'Raka Pradipta'),
  ('d0000000-0000-0000-0000-000000000002', 'farmer', null, 'd0000000-0000-0000-0000-0000000000f1', 'Pak Asep');

insert into public.consents (farmer_id, exporter_id, method, granted_at) values
  ('d0000000-0000-0000-0000-0000000000f1', 'd0000000-0000-0000-0000-0000000000e1', 'app', now()),
  ('d0000000-0000-0000-0000-0000000000f2', 'd0000000-0000-0000-0000-0000000000e1', 'paper_form', now()),
  ('d0000000-0000-0000-0000-0000000000f3', 'd0000000-0000-0000-0000-0000000000e1', 'paper_form', now());

-- Point plots of 0.5 ha. No status here: statuses come only from the engine via
-- POST /plots/{id}/check. The locations were picked against the G-01 layers so the demo
-- shows one plot per status (HIJAU, BIRU in the sample forest estate, KUNING, MERAH).
insert into public.plots (id, farmer_id, label, geom, declared_area_ha) values
  ('d0000000-0000-0000-0000-0000000000c1', 'd0000000-0000-0000-0000-0000000000f1',
   'Kebun Cibeureum', 'SRID=4326;POINT(107.500000 -7.148000)', 0.5),
  ('d0000000-0000-0000-0000-0000000000c2', 'd0000000-0000-0000-0000-0000000000f1',
   'Kebun Leuweung Malabar', 'SRID=4326;POINT(107.596000 -7.272000)', 0.5),
  ('d0000000-0000-0000-0000-0000000000c3', 'd0000000-0000-0000-0000-0000000000f2',
   'Kebun Pasir Jambu', 'SRID=4326;POINT(107.604000 -7.300000)', 0.5),
  ('d0000000-0000-0000-0000-0000000000c4', 'd0000000-0000-0000-0000-0000000000f3',
   'Kebun Cikembang', 'SRID=4326;POINT(107.568000 -7.214000)', 0.5);
