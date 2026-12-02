import { aiText } from "@/lib/ai";
import { splitNumbers } from "@/lib/numbers";
import { buttonClass } from "@/lib/ui";

// Every number is a link to the measured values: the API accepted the text only because
// each number equals one of them (docs/ARCHITECTURE.md section 7).
export async function AiSummary({ checkId }: { checkId: string }) {
  const summary = await aiText(`/ai/plot-summary/${checkId}`);
  if (!summary) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body-2-regular text-text-secondary">Ringkasan belum tersedia karena server tidak bisa dihubungi. Hasil cek di bawah tetap lengkap.</p>
        {/* An empty href reloads this page, which asks the API again. */}
        <a href="" className={buttonClass("secondary", "medium", "text-body-2-regular")}>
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
            <a key={i} href="#hasil-cek" title="Lihat di hasil cek" className="rounded-2lg bg-accent-50 px-[2px] font-semibold text-accent-700 tabular-nums">
              {part.text}
            </a>
          ) : (
            part.text
          ),
        )}
      </p>
      <p className="text-body-2-regular text-text-secondary">
        {summary.is_fallback
          ? "Teks template dari hasil cek. Ringkasan AI belum aktif atau tidak lolos cek angka."
          : "Ditulis AI dari angka hasil cek saja; setiap angka sudah dicocokkan otomatis. Keputusan tetap di reviewer."}
      </p>
    </>
  );
}
