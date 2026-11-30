-- Kawit schema. Source: docs/ARCHITECTURE.md section 3.
-- Money is integer rupiah, weight is integer grams, area is numeric(8,4) hectares.

create extension if not exists postgis with schema extensions;

-- Organisations and people ------------------------------------------------

create table public.exporters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  is_demo boolean not null default false
);

create table public.farmer_groups (
  id uuid primary key default gen_random_uuid(),
  exporter_id uuid not null references public.exporters (id) on delete cascade,
  name text not null,
  village text not null,
  kecamatan text not null
);
create index on public.farmer_groups (exporter_id);

create table public.farmers (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.farmer_groups (id) on delete set null,
  created_by_exporter uuid not null references public.exporters (id),
  user_id uuid unique references auth.users (id) on delete set null,
  name text not null,
  doc_status text not null default 'none'
    check (doc_status in ('shm', 'stdb', 'lmdh', 'ps_permit', 'none')),
  is_demo boolean not null default false
);
create index on public.farmers (created_by_exporter);
create index on public.farmers (group_id);

create table public.farmer_private (
  farmer_id uuid primary key references public.farmers (id) on delete cascade,
  phone text
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('exporter', 'farmer')),
  exporter_id uuid references public.exporters (id),
  farmer_id uuid unique references public.farmers (id),
  display_name text,
  check (
    (role = 'exporter' and exporter_id is not null and farmer_id is null)
    or (role = 'farmer' and farmer_id is not null and exporter_id is null)
  )
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers (id) on delete cascade,
  exporter_id uuid not null references public.exporters (id) on delete cascade,
  method text not null check (method in ('app', 'paper_form')),
  evidence_path text,
  granted_at timestamptz,
  revoked_at timestamptz,
  check (revoked_at is null or granted_at is not null)
);
-- One open consent row per farmer and exporter.
create unique index consents_one_open on public.consents (farmer_id, exporter_id)
  where revoked_at is null;

-- Plots and checks ----------------------------------------------------------

create table public.plots (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers (id) on delete cascade,
  label text not null,
  geom extensions.geometry(Geometry, 4326) not null
    check (extensions.geometrytype(geom) in ('POINT', 'POLYGON')),
  declared_area_ha numeric(8, 4) not null check (declared_area_ha > 0),
  area_ha numeric(8, 4),
  is_polygon boolean generated always as (extensions.geometrytype(geom) = 'POLYGON') stored,
  updated_at timestamptz not null default now(),
  -- EUDR: a plot above 4 ha must be a polygon. The API validates first; this is the backstop.
  check (declared_area_ha <= 4 or extensions.geometrytype(geom) = 'POLYGON'),
  unique (id, farmer_id)
);
create index on public.plots (farmer_id);
create index on public.plots using gist (geom);

create table public.plot_checks (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid not null references public.plots (id) on delete cascade,
  analysis_area_ha numeric(8, 4) not null check (analysis_area_ha > 0),
  forest2020_ha numeric(8, 4) not null,
  loss_ha_by_year jsonb not null,
  loss_total_ha numeric(8, 4) not null,
  estate_overlap_ha numeric(8, 4) not null,
  status text not null check (status in ('HIJAU', 'KUNING', 'MERAH', 'BIRU')),
  reason_codes text[] not null,
  thresholds jsonb not null,
  data_version text not null,
  computed_at timestamptz not null default now(),
  unique (id, plot_id)
);
create index on public.plot_checks (plot_id, computed_at desc);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid not null,
  check_id uuid not null,
  exporter_id uuid not null references public.exporters (id),
  reviewer_id uuid not null references auth.users (id),
  decision text not null
    check (decision in ('lolos', 'lolos_catatan', 'verifikasi_lapangan', 'ditolak')),
  reason text not null,
  created_at timestamptz not null default now(),
  -- A review always belongs to a check of the same plot.
  foreign key (check_id, plot_id) references public.plot_checks (id, plot_id) on delete cascade
);
create index on public.reviews (check_id, created_at desc);

create table public.evidence_requests (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid not null references public.plots (id) on delete cascade,
  exporter_id uuid not null references public.exporters (id),
  message text not null,
  status text not null default 'terkirim' check (status in ('terkirim', 'dijawab', 'selesai')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (id, plot_id)
);
create index on public.evidence_requests (plot_id);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  request_id uuid,
  plot_id uuid not null references public.plots (id) on delete cascade,
  kind text not null check (kind in ('photo', 'gps', 'document')),
  storage_path text,
  lat numeric(9, 6),
  lon numeric(9, 6),
  accuracy_m numeric(8, 2),
  created_at timestamptz not null default now(),
  foreign key (request_id, plot_id) references public.evidence_requests (id, plot_id) on delete cascade
);
create index on public.evidence (plot_id);

-- Deliveries and lots ----------------------------------------------------------

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  exporter_id uuid not null references public.exporters (id),
  farmer_id uuid not null references public.farmers (id),
  plot_id uuid,
  weight_g bigint not null check (weight_g > 0),
  price_per_kg_rp bigint not null check (price_per_kg_rp >= 0),
  delivered_on date not null,
  -- The plot, when given, belongs to the delivering farmer.
  foreign key (plot_id, farmer_id) references public.plots (id, farmer_id)
);
create index on public.deliveries (exporter_id);
create index on public.deliveries (farmer_id);

create table public.lots (
  id uuid primary key default gen_random_uuid(),
  exporter_id uuid not null references public.exporters (id) on delete cascade,
  code text not null,
  market text not null check (market in ('eu', 'reguler')),
  status text not null default 'draft',
  public_slug text unique,
  harvest_season text,
  unique (exporter_id, code)
);

create table public.lot_items (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.lots (id) on delete cascade,
  -- A delivery sits in at most one lot.
  delivery_id uuid not null unique references public.deliveries (id) on delete cascade
);
create index on public.lot_items (lot_id);

create table public.dossiers (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.lots (id) on delete cascade,
  snapshot jsonb not null,
  geojson_path text,
  created_at timestamptz not null default now()
);
create index on public.dossiers (lot_id);

-- AI and audit ----------------------------------------------------------------

create table public.ai_texts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('plot_summary', 'farmer_message')),
  source_id uuid not null,
  text text not null,
  is_fallback boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.ai_texts (kind, source_id);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id),
  exporter_id uuid references public.exporters (id),
  action text not null,
  entity text not null,
  entity_id uuid,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.audit_logs (exporter_id, created_at desc);

-- Reference layers, written only by tools/geoprep -----------------------------

create table public.ref_forest2020 (
  id bigint generated always as identity primary key,
  geom extensions.geometry(Polygon, 4326) not null
);
create index on public.ref_forest2020 using gist (geom);

create table public.ref_loss (
  id bigint generated always as identity primary key,
  year smallint not null check (year between 2021 and 2025),
  geom extensions.geometry(Polygon, 4326) not null
);
create index on public.ref_loss using gist (geom);

create table public.ref_forest_estate (
  id bigint generated always as identity primary key,
  function text not null check (function in ('HL', 'HP', 'HPT', 'HK')),
  is_sample_data boolean not null default false,
  geom extensions.geometry(Polygon, 4326) not null
);
create index on public.ref_forest_estate using gist (geom);

create table public.ref_admin (
  id bigint generated always as identity primary key,
  level text not null,
  name text not null,
  geom extensions.geometry(MultiPolygon, 4326) not null
);
create index on public.ref_admin using gist (geom);

-- Keep plots.updated_at current -----------------------------------------------

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger plots_touch_updated_at before update on public.plots
  for each row execute function public.touch_updated_at();
