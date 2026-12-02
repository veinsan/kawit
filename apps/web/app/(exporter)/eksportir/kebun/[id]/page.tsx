import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/status-badge";
import { DeleteButton } from "@/components/delete-button";
import { deletePlot, type PlotGeometry } from "../actions";
import { referenceUrls } from "@/lib/reference";
import { plotDetail } from "../data";
import { PlotEditor } from "../plot-editor";

async function EditPlot({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [plot, references] = await Promise.all([plotDetail(id), referenceUrls()]);
  if (!plot) notFound();
  const status = plot.plot_checks[0]?.status;
  return (
    <>
      <div className="flex flex-col gap-xs">
        <h1 className="text-h1">{plot.label}</h1>
        <p className="flex items-center gap-sm text-muted">
          {plot.farmers?.name} · status saat ini {status ? <StatusBadge status={status} /> : "belum dicek"}
        </p>
        <p className="text-small text-muted">Mengubah bentuk membuat cek baru. Keputusan review atas bentuk lama tidak berlaku lagi.</p>
      </div>
      <PlotEditor
        plotId={plot.id}
        farmers={[]}
        references={references}
        initial={{
          farmerId: plot.farmer_id,
          label: plot.label,
          declaredAreaHa: String(plot.declared_area_ha),
          geometry: { type: plot.geometry.type, coordinates: plot.geometry.coordinates } as PlotGeometry,
        }}
      />
      <DeleteButton
        action={deletePlot}
        id={plot.id}
        label="Hapus kebun"
        confirmText={`Hapus ${plot.label} beserta riwayat cek, review, dan buktinya? Tindakan ini tidak bisa dibatalkan.`}
        className="min-h-[40px] rounded-md border border-border px-md font-semibold text-muted hover:bg-primary-soft"
      />
    </>
  );
}

export default function EditPlotPage({ params }: PageProps<"/eksportir/kebun/[id]">) {
  return (
    <section className="flex flex-col gap-lg">
      <Suspense fallback={<p className="text-muted">Memuat kebun...</p>}>
        <EditPlot params={params} />
      </Suspense>
    </section>
  );
}
