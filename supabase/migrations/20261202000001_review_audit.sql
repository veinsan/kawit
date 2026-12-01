-- Every review decision writes an audit row in the same transaction (FR-09, R-01).
-- A trigger, not the web, so no client path can record a decision without its audit row.

create function public.reviews_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs (actor_id, exporter_id, action, entity, entity_id, detail)
  values (
    new.reviewer_id,
    new.exporter_id,
    'review.decision',
    'plot',
    new.plot_id,
    jsonb_build_object(
      'review_id', new.id,
      'check_id', new.check_id,
      'decision', new.decision,
      'reason', new.reason,
      'status', (select status from public.plot_checks where id = new.check_id)
    )
  );
  return new;
end;
$$;

create trigger reviews_audit after insert on public.reviews
  for each row execute function public.reviews_audit();

revoke execute on function public.reviews_audit() from public, anon, authenticated;
