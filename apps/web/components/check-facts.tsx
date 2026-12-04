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
  // Years without loss carry no information, so only years with loss get their own row.
  const lossYears = Object.entries(check.lossByYear)
    .filter(([, ha]) => ha > 0)
    .sort(([a], [b]) => a.localeCompare(b));
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body-2-regular">
      <dt className="text-text-secondary">Luas analisis</dt>
      <dd className="text-right tabular-nums">{formatHa(check.analysisAreaHa)}</dd>
      <dt className="text-text-secondary">Hutan 2020</dt>
      <dd className="text-right tabular-nums">{formatHa(check.forest2020Ha)}</dd>
      <dt className="text-text-secondary">Kawasan hutan</dt>
      <dd className="text-right tabular-nums">{formatHa(check.estateOverlapHa)}</dd>
      {lossYears.map(([year, ha]) => (
        <div key={year} className="contents">
          <dt className="text-text-secondary">Kehilangan {year}</dt>
          <dd className="text-right tabular-nums">{formatHa(ha)}</dd>
        </div>
      ))}
      <dt className="font-semibold">Kehilangan 2021–2025</dt>
      <dd className="text-right font-semibold tabular-nums">
        {formatHa(check.lossTotalHa)}
        {check.lossTotalHa === 0 && <span className="font-normal text-text-secondary"> (tidak ada)</span>}
      </dd>
    </dl>
  );
}
