import { Suspense } from "react";
import { referenceUrls } from "@/lib/reference";
import { consentedFarmers } from "../data";
import { PlotEditor } from "../plot-editor";
import { Loading } from "@/components/skeleton";

async function NewPlotEditor() {
  const [farmers, references] = await Promise.all([consentedFarmers(), referenceUrls()]);
  return <PlotEditor farmers={farmers} references={references} />;
}

export default function NewPlotPage() {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1-semibold">Tambah kebun</h1>
        <p className="text-text-secondary">
          Kebun sampai 4 ha boleh dicatat sebagai titik, sedangkan kebun di atas 4 ha harus digambar sebagai poligon. Yang bisa
          dipilih hanya petani yang izin datanya masih aktif.
        </p>
      </div>
      <Suspense fallback={<Loading label="Memuat peta..." kind="map" />}>
        <NewPlotEditor />
      </Suspense>
    </section>
  );
}
