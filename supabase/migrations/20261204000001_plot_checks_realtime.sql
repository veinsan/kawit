-- A new check reaches an open review workspace without a reload, like evidence does.
-- Realtime applies plot_checks RLS, so each user only receives checks they may select.
alter publication supabase_realtime add table public.plot_checks;
