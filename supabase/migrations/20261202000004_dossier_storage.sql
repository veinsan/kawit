-- Dossier GeoJSON files, written only by the API (service role) under <exporter_id>/<lot_id>/.
-- Private bucket: an exporter reads files in its own folder through signed URLs.

insert into storage.buckets (id, name, public)
values ('dossiers', 'dossiers', false)
on conflict (id) do nothing;

create policy dossiers_exporter_read on storage.objects for select to authenticated
  using (
    bucket_id = 'dossiers'
    and (storage.foldername(name))[1] = (select public.current_exporter_id())::text
  );
