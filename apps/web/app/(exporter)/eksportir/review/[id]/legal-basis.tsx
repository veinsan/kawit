import { formatDate } from "@/lib/format";
import { REASON_TEXT } from "@/lib/reasons";
import { createClient } from "@/lib/supabase/server";

type LegalClaim = {
  text: string;
  quote: string;
  chunk_id: string;
  locator: string;
  source_title: string;
  page_url: string;
  language: "english" | "indonesian";
};
type LegalBasisRow = { reason_code: string; claims: LegalClaim[]; approved_at: string };

// Approved texts only: RLS hides drafts. Each claim's quote was checked word for word against its
// source before a person approved it (docs/ARCHITECTURE.md section 7.1).
export async function LegalBasis({ reasonCodes }: { reasonCodes: string[] }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("legal_basis")
    .select("reason_code, claims, approved_at")
    .in("reason_code", reasonCodes)
    .returns<LegalBasisRow[]>();
  const rows = (data ?? []).filter((row) => row.claims.length > 0);
  if (rows.length === 0) {
    return <p className="text-body-2-regular text-text-secondary">Dasar aturan untuk hasil cek ini belum disetujui tim.</p>;
  }
  const approvedOn = rows.map((row) => row.approved_at).sort().at(-1)!;
  return (
    <>
      {rows.map((row) => (
        <div key={row.reason_code} className="flex flex-col gap-2">
          <h3 className="text-body-2-semibold text-text-secondary">{REASON_TEXT[row.reason_code] ?? row.reason_code}</h3>
          <ul className="flex flex-col gap-4">
            {row.claims.map((claim) => (
              <li key={`${claim.chunk_id}-${claim.text}`} className="flex flex-col gap-1">
                <p>{claim.text}</p>
                <blockquote lang={claim.language === "indonesian" ? "id" : "en"} className="text-body-2-regular italic text-text-secondary">
                  “{claim.quote}”
                </blockquote>
                <a href={claim.page_url} target="_blank" rel="noopener" className="text-body-2-semibold text-accent-700 underline">
                  {claim.source_title}
                  {claim.locator !== claim.source_title && `, ${claim.locator}`}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="text-body-2-regular text-text-secondary">
        Disusun AI hanya dari teks resmi. Setiap kutipan dicek persis ada di sumbernya, lalu disetujui tim pada{" "}
        {formatDate(approvedOn)}. Keputusan kepatuhan tetap di operator UE.
      </p>
    </>
  );
}
