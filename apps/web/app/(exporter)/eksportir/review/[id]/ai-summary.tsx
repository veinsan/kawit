import { aiText } from "@/lib/ai";
import { splitNumbers } from "@/lib/numbers";

// Every number is a link to the measured values: the API accepted the text only because
// each number equals one of them (docs/ARCHITECTURE.md section 7).
export async function AiSummary({ checkId }: { checkId: string }) {
  const summary = await aiText(`/ai/plot-summary/${checkId}`);
  if (!summary) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <p className="text-small text-muted">Ringkasan belum tersedia karena server tidak bisa dihubungi. Hasil cek di bawah tetap lengkap.</p>
        {/* An empty href reloads this page, which asks the API again. */}
        <a href="" className="btn btn-secondary [--btn-h:36px] text-small">
          Coba lagi
        </a>
      </div>
    );
  }
  return (
    <>
      <p>
        {splitNumbers(summary.text).map((part, i) =>
          // Measured values carry decimals; whole numbers here are years and stay plain text.
          part.number && part.text.includes(",") ? (
            <a key={i} href="#hasil-cek" title="Lihat di hasil cek" className="rounded-sm bg-primary-soft px-[2px] font-semibold text-primary tabular-nums">
              {part.text}
            </a>
          ) : (
            part.text
          ),
        )}
      </p>
      <p className="text-small text-muted">
        {summary.is_fallback
          ? "Teks template dari hasil cek. Ringkasan AI belum aktif atau tidak lolos cek angka."
          : "Ditulis AI dari angka hasil cek saja; setiap angka sudah dicocokkan otomatis. Keputusan tetap di reviewer."}
      </p>
    </>
  );
}
