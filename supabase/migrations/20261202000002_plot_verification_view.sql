-- Verification of every plot the caller can see, with the same rule as lot_items_eu_guard.
-- security_invoker keeps the plots RLS of the caller, so an exporter sees only consented plots.

create view public.plot_verification with (security_invoker = true) as
  select p.id as plot_id, public.plot_is_verified(p.id) as verified
  from public.plots p;

grant select on public.plot_verification to authenticated;
revoke all on public.plot_verification from anon;
