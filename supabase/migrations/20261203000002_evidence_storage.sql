-- U-01: field photos from the farmer view, stored at <farmer_id>/<plot_id>/<file>.jpg.
-- Private bucket: the farmer writes and reads own files; an exporter reads them only
-- while the farmer's consent for that exporter is active, like plots and evidence rows.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy evidence_farmer_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = (select public.current_farmer_id())::text
  );

create policy evidence_farmer_read on storage.objects for select to authenticated
  using (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = (select public.current_farmer_id())::text
  );

-- Compared as text, so a folder name that is not a uuid cannot raise a cast error.
create policy evidence_exporter_read on storage.objects for select to authenticated
  using (
    bucket_id = 'evidence'
    and exists (
      select 1 from public.consents c
      where c.farmer_id::text = (storage.foldername(name))[1]
        and c.exporter_id = (select public.current_exporter_id())
        and c.granted_at is not null and c.revoked_at is null
    )
  );
