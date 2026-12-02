import { formatHa } from "@/lib/format";

export type CheckValues = {
  analysisAreaHa: number;
  forest2020Ha: number;
  estateOverlapHa: number;
  lossByYear: Record<string, number>;
  lossTotalHa: number;
};

// The measured areas of one plot check, as stored. Shared by the map panel and the review workspace.
export function CheckFacts({ check }: { check: CheckValues }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body-2-regular">
      <dt className="text-text-secondary">Luas analisis</dt>
      <dd className="text-right tabular-nums">{formatHa(check.analysisAreaHa)}</dd>
      <dt className="text-text-secondary">Hutan 2020</dt>
      <dd className="text-right tabular-nums">{formatHa(check.forest2020Ha)}</dd>
      <dt className="text-text-secondary">Kawasan hutan</dt>
      <dd className="text-right tabular-nums">{formatHa(check.estateOverlapHa)}</dd>
      {Object.entries(check.lossByYear)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([year, ha]) => (
          <div key={year} className="contents">
            <dt className="text-text-secondary">Kehilangan {year}</dt>
            <dd className="text-right tabular-nums">{formatHa(ha)}</dd>
          </div>
        ))}
      <dt className="font-semibold">Kehilangan 2021–2025</dt>
      <dd className="text-right font-semibold tabular-nums">{formatHa(check.lossTotalHa)}</dd>
    </dl>
  );
}
