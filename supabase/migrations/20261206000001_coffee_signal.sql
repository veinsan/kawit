-- Coffee probability signal for the reviewer (docs/ARCHITECTURE.md section 5.2, G-04).
-- Evidence only: the status engine never reads it. The layer is loaded by tools/geoprep/coffee.py load,
-- which refuses unless the local evaluation passed the bar fixed before labelling.

create table public.ref_coffee (
  id bigint generated always as identity primary key,
  geom extensions.geometry(Polygon, 4326) not null
);
create index on public.ref_coffee using gist (geom);

alter table public.ref_coffee enable row level security;
create policy ref_coffee_select on public.ref_coffee for select to authenticated using (true);

-- Area of the analysis geometry the validated coffee model reads as coffee. Null while no layer is loaded.
alter table public.plot_checks add column coffee_ha numeric(8, 4);
