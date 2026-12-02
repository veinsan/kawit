"""Build the review sheet people use to correct the RAG evaluation labels (A-02, section 7.1).

    uv run python -m scripts.rag_review_sheet      # writes evals/rag_review.html, open it in a browser

For each query it lists the chunks now labelled relevant (ticked) and every other chunk any
retrieval variant put in its top 5 (unticked), in id order, with their text. It never shows the
LLM judge's grades or the variants' ranks, so the people's labels stay independent of both. The
page saves progress in the browser and downloads a new evals/rag_queries.json marked reviewed.
"""

import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CORPUS = ROOT.parents[1] / "tools" / "rag"
LABELS, RESULTS, OUT = ROOT / "evals" / "rag_queries.json", ROOT / "benchmark" / "rag_results.json", ROOT / "evals" / "rag_review.html"


def source_titles() -> dict[str, str]:
    spec = importlib.util.spec_from_file_location("rag_sources", CORPUS / "sources.py")
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return {s["id"]: s["title"] for s in module.SOURCES}


def main() -> None:
    from app.rag.legal_basis import REASON_QUERIES

    labels = json.loads(LABELS.read_text(encoding="utf-8"))
    variants = json.loads(RESULTS.read_text(encoding="utf-8"))["retrieval"]["variants"]
    chunks = {c["id"]: c for c in map(json.loads, (CORPUS / "corpus" / "chunks.jsonl").read_text(encoding="utf-8").splitlines())}
    titles = source_titles()
    items = []
    for q in labels["queries"]:
        found = {c for v in variants.values() for row in v["queries"] if row["id"] == q["id"] for c in row["top5"]}
        ids = sorted(set(q["relevant"]) | found)
        items.append({
            "id": q["id"], "kind": q["kind"], "reason_code": q.get("reason_code"),
            "query": q.get("query") or REASON_QUERIES[q["reason_code"]],
            "chunks": [{"id": i, "relevant": i in q["relevant"], "source": titles[chunks[i]["source"]],
                        "locator": chunks[i]["locator"], "text": chunks[i]["text"]} for i in ids],
        })
    data = {"labels": {k: v for k, v in labels.items() if k != "queries"}, "items": items}
    OUT.write_text(PAGE.replace("__DATA__", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(items)} queries, {sum(len(i['chunks']) for i in items)} chunks to review")


PAGE = """<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Review label RAG · Kawit</title>
<style>
  body { margin: 0; background: #F6F0E4; color: #1E1B16; font: 15px/1.5 system-ui, sans-serif; }
  main { max-width: 860px; margin: 0 auto; padding: 24px 16px 96px; display: flex; flex-direction: column; gap: 16px; }
  h1 { font-size: 24px; margin: 0; }
  .card { background: #fff; border: 1px solid #E4DACB; border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 8px; }
  .muted { color: #6B6358; font-size: 13px; }
  .query { font-weight: 600; }
  .chunk { border-top: 1px solid #E4DACB; padding-top: 8px; }
  .chunk label { display: flex; gap: 8px; align-items: flex-start; font-weight: 600; }
  .chunk p { margin: 4px 0 0 26px; font-size: 13px; }
  details { margin-left: 26px; font-size: 13px; }
  input[type=checkbox] { width: 18px; height: 18px; margin-top: 2px; accent-color: #1F4D3A; }
  input[type=text], textarea { font: inherit; border: 1px solid #E4DACB; border-radius: 6px; padding: 6px 8px; }
  textarea { width: 100%; box-sizing: border-box; min-height: 40px; }
  .bar { position: fixed; inset: auto 0 0 0; background: #fff; border-top: 1px solid #E4DACB; padding: 12px 16px; display: flex; gap: 12px; justify-content: center; align-items: center; }
  button { font: inherit; font-weight: 600; min-height: 44px; padding: 0 16px; border-radius: 10px; border: 0; background: #1F4D3A; color: #fff; cursor: pointer; }
  button:hover { background: #173B2C; }
  :focus-visible { outline: 2px solid #1F5FAD; outline-offset: 2px; }
  .dropped { opacity: 0.55; }
</style>
</head>
<body>
<main>
  <h1>Review label evaluasi RAG</h1>
  <section class="card">
    <p>Untuk setiap pertanyaan, centang semua potongan yang <strong>menjawab atau ikut menjawab</strong> pertanyaan itu, dan hapus
      centang yang tidak. Potongan yang sudah dicentang adalah draf dari model; potongan lain ditemukan oleh pencarian. Urutannya
      menurut id, bukan menurut peringkat. Pertanyaan yang tidak masuk akal untuk eksportir boleh dibuang.</p>
    <p class="muted">Kemajuan tersimpan otomatis di browser ini. Setelah selesai, unduh file dan simpan sebagai
      <code>apps/api/evals/rag_queries.json</code>.</p>
    <label>Nama peninjau <input type="text" id="reviewer" autocomplete="name"></label>
  </section>
  <div id="items"></div>
</main>
<div class="bar"><span class="muted" id="progress"></span><button type="button" id="download">Unduh rag_queries.json</button></div>
<script type="application/json" id="data">__DATA__</script>
<script>
const data = JSON.parse(document.getElementById('data').textContent);
const key = 'kawit-rag-review';
const saved = JSON.parse(localStorage.getItem(key) || '{}');
const state = saved.items || Object.fromEntries(data.items.map(q => [q.id, {
  relevant: q.chunks.filter(c => c.relevant).map(c => c.id), dropped: false, note: '' }]));
document.getElementById('reviewer').value = saved.reviewer || '';
const save = () => { localStorage.setItem(key, JSON.stringify({ reviewer: document.getElementById('reviewer').value, items: state })); progress(); };
const progress = () => {
  const kept = data.items.filter(q => !state[q.id].dropped);
  const empty = kept.filter(q => state[q.id].relevant.length === 0).length;
  document.getElementById('progress').textContent = `${kept.length} pertanyaan dipakai` + (empty ? `, ${empty} tanpa potongan relevan` : '');
};
const root = document.getElementById('items');
for (const q of data.items) {
  const card = document.createElement('section');
  card.className = 'card';
  const s = state[q.id];
  card.innerHTML = `<div class="muted">${q.id} · ${q.kind === 'production' ? 'query produksi untuk ' + q.reason_code : 'pertanyaan'}</div>
    <div class="query"></div><div class="chunks"></div>
    <label class="muted"><input type="checkbox" class="drop"> Buang pertanyaan ini</label>
    <textarea placeholder="Catatan (opsional)"></textarea>`;
  card.querySelector('.query').textContent = q.query;
  const list = card.querySelector('.chunks');
  for (const c of q.chunks) {
    const row = document.createElement('div');
    row.className = 'chunk';
    row.innerHTML = `<label><input type="checkbox"><span></span></label><p></p><details><summary>Teks lengkap</summary><p></p></details>`;
    row.querySelector('span').textContent = `${c.id} · ${c.source}` + (c.locator !== c.source ? ` · ${c.locator}` : '');
    row.querySelector('p').textContent = c.text.slice(0, 420) + (c.text.length > 420 ? '…' : '');
    row.querySelector('details p').textContent = c.text;
    const box = row.querySelector('input');
    box.checked = s.relevant.includes(c.id);
    box.addEventListener('change', () => {
      s.relevant = box.checked ? [...new Set([...s.relevant, c.id])] : s.relevant.filter(i => i !== c.id);
      save();
    });
    list.append(row);
  }
  const drop = card.querySelector('.drop');
  drop.checked = s.dropped;
  card.classList.toggle('dropped', s.dropped);
  drop.addEventListener('change', () => { s.dropped = drop.checked; card.classList.toggle('dropped', s.dropped); save(); });
  const note = card.querySelector('textarea');
  note.value = s.note;
  note.addEventListener('input', () => { s.note = note.value; save(); });
  root.append(card);
}
document.getElementById('reviewer').addEventListener('input', save);
document.getElementById('download').addEventListener('click', () => {
  const reviewer = document.getElementById('reviewer').value.trim();
  if (!reviewer) { alert('Isi nama peninjau dulu.'); return; }
  const kept = data.items.filter(q => !state[q.id].dropped);
  const empty = kept.filter(q => state[q.id].relevant.length === 0);
  if (empty.length) { alert('Pertanyaan tanpa potongan relevan: ' + empty.map(q => q.id).join(', ') + '. Centang satu atau buang pertanyaannya.'); return; }
  const out = { ...data.labels, status: 'approved', reviewed_by: reviewer, reviewed_at: new Date().toISOString().slice(0, 10),
    queries: kept.map(q => ({ id: q.id, kind: q.kind, ...(q.kind === 'production' ? { reason_code: q.reason_code } : { query: q.query }),
      relevant: [...state[q.id].relevant].sort(), ...(state[q.id].note ? { note: state[q.id].note } : {}) })) };
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2) + '\\n'], { type: 'application/json' }));
  link.download = 'rag_queries.json';
  link.click();
});
progress();
</script>
</body>
</html>
"""


if __name__ == "__main__":
    main()
