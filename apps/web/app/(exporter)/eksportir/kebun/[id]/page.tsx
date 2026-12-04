import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/status-badge";
import { DeleteButton } from "@/components/delete-button";
import { deletePlot, type PlotGeometry } from "../actions";
import { referenceUrls } from "@/lib/reference";
import { plotDetail } from "../data";
import { PlotEditor } from "../plot-editor";
import { buttonClass } from "@/lib/ui";
import { Loading } from "@/components/skeleton";

async function EditPlot({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [plot, references] = await Promise.all([plotDetail(id), referenceUrls()]);
  if (!plot) notFound();
  const status = plot.plot_checks[0]?.status;
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1-semibold">{plot.label}</h1>
        <p className="flex items-center gap-2 text-text-secondary">
          {plot.farmers?.name}, status saat ini {status ? <StatusBadge status={status} /> : "belum dicek"}
        </p>
        <p className="text-body-2-regular text-text-secondary">Kalau bentuk kebun diubah, Kawit menjalankan cek baru, dan keputusan review untuk bentuk lama tidak berlaku lagi.</p>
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
        className={buttonClass("ghost")}
      />
    </>
  );
}

export default function EditPlotPage({ params }: PageProps<"/eksportir/kebun/[id]">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<Loading label="Memuat kebun..." kind="map" />}>
        <EditPlot params={params} />
      </Suspense>
    </section>
  );
}
