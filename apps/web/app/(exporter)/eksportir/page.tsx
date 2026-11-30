import { STATUS_STYLES, StatusBadge, type PlotStatus } from "@/components/status-badge";

const LEGEND: { status: PlotStatus; meaning: string }[] = [
  { status: "HIJAU", meaning: "Tidak ada hutan 2020, kawasan hutan, atau kehilangan tutupan di atas ambang." },
  { status: "KUNING", meaning: "Ada hutan 2020 di kebun, sering pohon naungan, atau kehilangan kecil." },
  { status: "MERAH", meaning: "Kehilangan tutupan pohon setelah 2020 di atas ambang." },
  { status: "BIRU", meaning: "Kebun berada di kawasan hutan negara." },
];

export default function DasborPage() {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="text-h1">Dasbor</h1>
        <p className="text-muted">KPI, peta mini, dan antrean tugas dibangun di task C-01.</p>
      </div>
      <div className="grid grid-cols-12 gap-lg">
        {LEGEND.map(({ status, meaning }) => (
          <div
            key={status}
            className={`col-span-12 flex flex-col gap-sm rounded-md border border-border border-l-4 bg-surface p-md md:col-span-6 xl:col-span-3 ${STATUS_STYLES[status].border}`}
          >
            <StatusBadge status={status} />
            <p className="text-small text-muted">{meaning}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
