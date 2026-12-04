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
  judge?: {
    model: string;
    retrieval: {
      variants: Record<string, { precision_at_5: number; ndcg_at_5: number }>;
      calibration: { labels_status: string; labels_reviewed_by: string | null; pairs: number; kappa: number | null };
    };
    legal_basis: { claims: number; faithful: number; relevant: number; clear: number; overclaims: number };
    texts: Partial<Record<"summary" | "farmer", { texts: number; faithful: number; status_correct: number; useful: number; plain: number }>>;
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
const th = "py-1 font-medium whitespace-nowrap";
// Wide tables scroll inside the card on phones instead of widening the whole page.
const scroll = "w-full min-w-0 overflow-x-auto [-webkit-overflow-scrolling:touch]";

export function AiEvaluation({ data }: { data: AiEvaluationData }) {
  const { models, retrieval, generation, judge } = data;
  const judged = judge?.retrieval.variants;
  const calibrated = judge?.retrieval.calibration.labels_status === "approved";
  return (
    <>
      <p className="text-body-2-regular text-text-secondary">
        AI hanya menulis teks. Status kebun tetap dihitung engine. Semua angka di bawah diukur, termasuk pilihan yang kalah.
      </p>

      {models && (
        <>
          <h3 className="font-semibold">Pemilihan model teks</h3>
          <div className={scroll}>
          <table className="bui-table bui-table-sm">
            <thead className="text-text-secondary">
              <tr>
                <th className={th}>Model</th>
                <th className={`${th} text-right`}>Teks AI terpakai</th>
                <th className={`${th} text-right`}>Waktu p50</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {models.results.map((r) => (
                <tr key={r.model}>
                  <td className="py-1 whitespace-nowrap">
                    {r.model}
                    {r.model === models.chosen && <span className="ml-2 font-semibold text-accent-700">dipakai</span>}
                  </td>
                  <td className="py-1 text-right">
                    {r.ai_used} dari {r.calls}
                  </td>
                  <td className="py-1 text-right">{r.ai_used ? `${num(r.p50_s)} s` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="text-body-2-regular text-text-secondary">
            Ringkasan reviewer dan pesan petani untuk tiga kebun inti, batas waktu 8 detik, dengan cek angka. Teks yang gagal diganti template.
          </p>
          {judge?.texts.summary && judge.texts.farmer && (
            <p className="text-body-2-regular">
              Penilaian juri {judge.model} (skala 1 sampai 5) untuk model yang dipakai: ringkasan reviewer setia pada angka{" "}
              {num(judge.texts.summary.faithful)}, arti status benar {num(judge.texts.summary.status_correct)}, berguna{" "}
              {num(judge.texts.summary.useful)}; pesan petani berbahasa sederhana {num(judge.texts.farmer.plain)}, berguna{" "}
              {num(judge.texts.farmer.useful)}.
            </p>
          )}
        </>
      )}

      {retrieval && (
        <>
          <h3 className="font-semibold">Pencarian dasar aturan (RAG)</h3>
          <div className={scroll}>
          <table className="bui-table bui-table-sm">
            <thead className="text-text-secondary">
              <tr>
                <th className={th}>Cara pencarian</th>
                <th className={`${th} text-right`}>Recall@5</th>
                <th className={`${th} text-right`}>MRR@10</th>
                {judged && <th className={`${th} text-right`}>Presisi@5 juri</th>}
                <th className={`${th} text-right`}>Detik per query</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {Object.entries(retrieval.variants).map(([name, v]) => (
                <tr key={name}>
                  <td className="py-1 whitespace-nowrap">
                    {VARIANT_LABEL[name] ?? name}
                    {name === retrieval.chosen && <span className="ml-2 font-semibold text-accent-700">dipakai</span>}
                  </td>
                  <td className="py-1 text-right">{num(v.recall_at_5)}</td>
                  <td className="py-1 text-right">{num(v.mrr_at_10)}</td>
                  {judged && <td className="py-1 text-right">{judged[name] ? num(judged[name].precision_at_5) : "–"}</td>}
                  <td className="py-1 text-right">{num(v.mean_seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="text-body-2-regular text-text-secondary">
            {retrieval.queries} query berlabel atas {retrieval.corpus_chunks.toLocaleString("id-ID")} potongan teks resmi.{" "}
            {retrieval.labels_status === "approved"
              ? `Label ditinjau ${retrieval.labels_reviewed_by}.`
              : "Label evaluasi masih draf dan belum ditinjau tim, jadi angka ini belum final."}
            {judge && (
              <>
                {" "}
                Presisi@5 juri dinilai {judge.model} tanpa label: bagian dari 5 teratas yang menurut juri ikut menjawab.{" "}
                {calibrated && judge.retrieval.calibration.kappa !== null
                  ? `Kesepakatan juri dengan label tim: kappa ${num(judge.retrieval.calibration.kappa)} atas ${judge.retrieval.calibration.pairs} pasangan.`
                  : "Kesepakatan juri dengan manusia baru dihitung setelah label ditinjau tim."}
              </>
            )}
          </p>
        </>
      )}

      {generation && (
        <>
          <h3 className="font-semibold">Penulisan dasar aturan</h3>
          <p className="text-body-2-regular">
            {generation.claims_kept} dari {generation.claims_written} klaim lolos semua cek ({num(generation.pass_rate * 100, 1)}%): kutipan
            persis ada di sumber, angka ada di sumber, ditulis dalam bahasa Indonesia, lalu dinilai didukung dan relevan oleh pemeriksa kedua. {generation.empty_texts} kode alasan tanpa
            klaim. Waktu p50 {num(generation.p50_seconds)} s, sekitar {generation.tokens_per_text.toLocaleString("id-ID")} token per teks.
          </p>
          {judge && judge.legal_basis.claims > 0 && (
            <p className="text-body-2-regular">
              Penilaian juri atas {judge.legal_basis.claims} klaim (skala 1 sampai 5): setia pada sumber {num(judge.legal_basis.faithful)},
              relevan {num(judge.legal_basis.relevant)}, bahasa jelas {num(judge.legal_basis.clear)};{" "}
              {judge.legal_basis.overclaims} klaim dinilai menjanjikan kepatuhan atau memutuskan.
            </p>
          )}
        </>
      )}
    </>
  );
}
