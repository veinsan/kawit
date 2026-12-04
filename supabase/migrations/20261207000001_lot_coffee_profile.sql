-- What a buyer asks for on the origin page (docs/PRD.md US-16, revised 2026-12-04): who sells the lot and how
-- to reach them, and what the coffee is. Business contact of the exporter only; farmers stay private.

alter table public.lots
  add column variety text check (char_length(variety) <= 120),
  add column process text check (char_length(process) <= 60),
  add column altitude_min_m integer check (altitude_min_m between 0 and 4000),
  add column altitude_max_m integer check (altitude_max_m between 0 and 4000),
  add constraint lots_altitude_range check (altitude_min_m is null or altitude_max_m is null or altitude_min_m <= altitude_max_m);

alter table public.exporters
  add column city text check (char_length(city) <= 80),
  add column contact_email text check (contact_email ~ '^[^@\s]+@[^@\s]+$');

-- Sample values for the demo exporter and its lots, labelled "Data contoh" on every screen. The e-mail uses a
-- reserved example domain; no phone number is invented, because one could belong to a real person.
update public.exporters
set city = 'Kabupaten Bandung, Jawa Barat', contact_email = 'pemasaran@kopi-raka-preanger.example'
where is_demo;

update public.lots l
set variety = 'Sigarar Utang, Lini S 795', process = 'Full washed', altitude_min_m = 1300, altitude_max_m = 1600
from public.exporters e
where e.id = l.exporter_id and e.is_demo and l.market = 'eu';

update public.lots l
set variety = 'Sigarar Utang', process = 'Natural', altitude_min_m = 1200, altitude_max_m = 1500
from public.exporters e
where e.id = l.exporter_id and e.is_demo and l.market = 'reguler';
