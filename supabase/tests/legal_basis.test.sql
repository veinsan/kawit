-- A-02: only approved legal-basis texts reach users, and the RAG corpus is never read from the browser.
begin;
select plan(6);

-- Existing rows are cleared inside this transaction so the counts below are exact; rollback restores them.
delete from public.legal_basis;
delete from public.rag_sources;

insert into public.rag_sources (id, title, publisher, page_url, licence, language) values
  ('src', 'Sumber uji', 'Uji', 'https://example.org', 'CC BY 4.0', 'english');
insert into public.rag_chunks (id, source_id, locator, content, tsv, embedding, corpus_sha256) values
  ('src-001', 'src', 'Article 1', 'forest text', to_tsvector('english', 'forest text'),
   array_fill(0, array[768])::extensions.vector, 'sha');
insert into public.legal_basis (reason_code, claims, model, prompt_version, retrieval, corpus_sha256, approved_by, approved_at) values
  ('clear', '[]', 'm', 'p', 'r', 'sha', 'tim', now()),
  ('in_forest_estate', '[]', 'm', 'p', 'r', 'sha', null, null);

select throws_ok(
  $$insert into public.legal_basis (reason_code, claims, model, prompt_version, retrieval, corpus_sha256, approved_by)
    values ('loss_above_threshold', '[]', 'm', 'p', 'r', 'sha', 'tim')$$,
  '23514', null, 'an approver without an approval time is refused');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a1@test.local');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*) from public.legal_basis)::int, 1, 'a signed-in user sees the approved text only');
select is((select reason_code from public.legal_basis), 'clear', 'the unapproved draft stays hidden');
select is((select count(*) from public.rag_chunks)::int, 0, 'a signed-in user cannot read the corpus');
select is((select count(*) from public.rag_sources)::int, 0, 'a signed-in user cannot read the source list');

reset role;
set local role anon;
select is((select count(*) from public.legal_basis)::int, 0, 'an anonymous visitor sees no legal-basis text');

select * from finish();
rollback;
