-- R-02: evidence requests. The request writes an audit row, the farmer's answer moves it
-- from terkirim to dijawab, and both tables stream to open screens through Realtime.

-- Every request writes an audit row in the same transaction (FR-09), like reviews_audit.
create function public.evidence_requests_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs (actor_id, exporter_id, action, entity, entity_id, detail)
  values (
    auth.uid(),
    new.exporter_id,
    'evidence.requested',
    'plot',
    new.plot_id,
    jsonb_build_object('request_id', new.id, 'message', new.message)
  );
  return new;
end;
$$;

create trigger evidence_requests_audit after insert on public.evidence_requests
  for each row execute function public.evidence_requests_audit();

-- The farmer cannot update requests (RLS), so the answer is recorded by a definer trigger.
create function public.evidence_answers_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.request_id is not null then
    update public.evidence_requests
    set status = 'dijawab', answered_at = now()
    where id = new.request_id and status = 'terkirim';
  end if;
  return new;
end;
$$;

create trigger evidence_answers_request after insert on public.evidence
  for each row execute function public.evidence_answers_request();

revoke execute on function public.evidence_requests_audit() from public, anon, authenticated;
revoke execute on function public.evidence_answers_request() from public, anon, authenticated;

-- Realtime delivers a change only to subscribers whose select policy allows the row.
alter publication supabase_realtime add table public.evidence, public.evidence_requests;
