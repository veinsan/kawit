-- Reference layer metadata and display files. Written only by tools/geoprep.

-- data_version, sources, licences, and the demo area, read by the API (G-03) and /metodologi.
create table public.ref_meta (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.ref_meta enable row level security;

create policy ref_meta_select on public.ref_meta for select to authenticated using (true);

-- Simplified GeoJSON for the map. Private bucket: signed-in users read, nobody writes from the web.
insert into storage.buckets (id, name, public)
values ('reference', 'reference', false)
on conflict (id) do nothing;

create policy reference_read on storage.objects for select to authenticated
  using (bucket_id = 'reference');
