// Shape of ai_evaluation in GET /public/methodology: the Gemini model comparison and the RAG
// evaluation (docs/ARCHITECTURE.md sections 7 and 7.1). Losing options are shown too.
export type AiEvaluationData = {
  models?: {
    chosen: string | null;
    results: { model: string; calls: number; ai_used: number; p50_s: number; max_s: number; fallbacks: Record<string, number> }[];
  };
  retrieval?: {
    labels_status: string;
    labels_reviewed_by: string | null;
    queries: number;
    corpus_chunks: number;
    chosen: string;
    variants: Record<string, { recall_at_5: number; mrr_at_10: number; production_recall_at_5: number; mean_seconds: number }>;
  };
  generation?: {
    claims_written: number;
    claims_kept: number;
    pass_rate: number;
    empty_texts: number;
    p50_seconds: number;
    tokens_per_text: number;
  };
};

const VARIANT_LABEL: Record<string, string> = {
  full_text: "Teks penuh (Postgres)",
  vector: "Vektor (embedding)",
  hybrid: "Hybrid, gabungan peringkat",
  hybrid_rerank: "Hybrid + urut ulang oleh model",
  hybrid_rewrite: "Hybrid + query ditulis ulang model",
};

const num = (value: number, digits = 2) => value.toLocaleString("id-ID", { maximumFractionDigits: digits });
const th = "py-xs font-medium";

export function AiEvaluation({ data }: { data: AiEvaluationData }) {
  const { models, retrieval, generation } = data;
  return (
    <>
      <p className="text-small text-muted">
        AI hanya menulis teks. Status kebun tetap dihitung engine. Semua angka di bawah diukur, termasuk pilihan yang kalah.
      </p>

      {models && (
        <>
          <h3 className="font-semibold">Pemilihan model teks</h3>
          <table className="w-full text-left text-small">
            <thead className="text-muted">
              <tr>
                <th className={th}>Model</th>
                <th className={`${th} text-right`}>Teks AI terpakai</th>
                <th className={`${th} text-right`}>Waktu p50</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {models.results.map((r) => (
                <tr key={r.model} className="border-t border-border">
                  <td className="py-xs">
                    {r.model}
                    {r.model === models.chosen && <span className="ml-sm font-semibold text-primary">dipakai</span>}
                  </td>
                  <td className="py-xs text-right">
                    {r.ai_used} dari {r.calls}
                  </td>
                  <td className="py-xs text-right">{r.ai_used ? `${num(r.p50_s)} s` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-small text-muted">
            Ringkasan reviewer dan pesan petani untuk tiga kebun inti, batas waktu 8 detik, dengan cek angka. Teks yang gagal diganti template.
          </p>
        </>
      )}

      {retrieval && (
        <>
          <h3 className="font-semibold">Pencarian dasar aturan (RAG)</h3>
          <table className="w-full text-left text-small">
            <thead className="text-muted">
              <tr>
                <th className={th}>Cara pencarian</th>
                <th className={`${th} text-right`}>Recall@5</th>
                <th className={`${th} text-right`}>MRR@10</th>
                <th className={`${th} text-right`}>Detik per query</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {Object.entries(retrieval.variants).map(([name, v]) => (
                <tr key={name} className="border-t border-border">
                  <td className="py-xs">
                    {VARIANT_LABEL[name] ?? name}
                    {name === retrieval.chosen && <span className="ml-sm font-semibold text-primary">dipakai</span>}
                  </td>
                  <td className="py-xs text-right">{num(v.recall_at_5)}</td>
                  <td className="py-xs text-right">{num(v.mrr_at_10)}</td>
                  <td className="py-xs text-right">{num(v.mean_seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-small text-muted">
            {retrieval.queries} query berlabel atas {retrieval.corpus_chunks.toLocaleString("id-ID")} potongan teks resmi.{" "}
            {retrieval.labels_status === "approved"
              ? `Label ditinjau ${retrieval.labels_reviewed_by}.`
              : "Label evaluasi masih draf dan belum ditinjau tim, jadi angka ini belum final."}
          </p>
        </>
      )}

      {generation && (
        <>
          <h3 className="font-semibold">Penulisan dasar aturan</h3>
          <p className="text-small">
            {generation.claims_kept} dari {generation.claims_written} klaim lolos semua cek ({num(generation.pass_rate * 100, 1)}%): kutipan
            persis ada di sumber, angka ada di sumber, ditulis dalam bahasa Indonesia, lalu dinilai didukung dan relevan oleh pemeriksa kedua. {generation.empty_texts} kode alasan tanpa
            klaim. Waktu p50 {num(generation.p50_seconds)} s, sekitar {generation.tokens_per_text.toLocaleString("id-ID")} token per teks.
          </p>
        </>
      )}
    </>
  );
}
