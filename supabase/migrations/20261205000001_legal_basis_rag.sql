-- Legal-basis RAG (docs/ARCHITECTURE.md section 7.1, A-02).
-- rag_sources and rag_chunks hold the approved corpus with full-text vectors and embeddings;
-- legal_basis holds one generated text per reason code, shown only after a person approves it.

create extension if not exists vector with schema extensions;

create table public.rag_sources (
  id text primary key,
  title text not null,
  publisher text not null,
  page_url text not null,
  licence text not null,
  language text not null check (language in ('english', 'indonesian'))
);

create table public.rag_chunks (
  id text primary key,
  source_id text not null references public.rag_sources (id) on delete cascade,
  locator text not null,
  heading text not null default '',
  content text not null,
  -- Written at ingest with the chunk's own language; a generated column cannot pick the configuration.
  tsv tsvector not null,
  embedding extensions.vector(768) not null,
  corpus_sha256 text not null
);
create index on public.rag_chunks using gin (tsv);
-- shortcut: about 540 chunks, so vector search is exact; add an HNSW index past a few thousand.

create table public.legal_basis (
  reason_code text primary key
    check (reason_code in ('forest_2020_present', 'loss_above_threshold', 'loss_below_threshold', 'in_forest_estate', 'clear')),
  -- [{text, quote, chunk_id, locator, source_id, source_title, page_url, language}], each claim passed every check.
  claims jsonb not null,
  dropped_claims integer not null default 0,
  model text not null,
  prompt_version text not null,
  retrieval text not null,
  corpus_sha256 text not null,
  created_at timestamptz not null default now(),
  approved_by text,
  approved_at timestamptz,
  check ((approved_by is null) = (approved_at is null))
);

alter table public.rag_sources enable row level security;
alter table public.rag_chunks enable row level security;
alter table public.legal_basis enable row level security;

-- The corpus is read by the API only (no policy). Approved legal-basis texts are public legal
-- reasoning, so any signed-in user may read them; unapproved drafts stay hidden.
create policy legal_basis_read_approved on public.legal_basis for select to authenticated
  using (approved_at is not null);
