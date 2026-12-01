import { Suspense } from "react";
import { referenceUrls } from "@/lib/reference";
import { consentedFarmers } from "../data";
import { PlotEditor } from "../plot-editor";

async function NewPlotEditor() {
  const [farmers, references] = await Promise.all([consentedFarmers(), referenceUrls()]);
  return <PlotEditor farmers={farmers} references={references} />;
}

export default function NewPlotPage() {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="text-h1">Tambah kebun</h1>
        <p className="text-muted">
          Kebun sampai 4 ha boleh berupa titik. Kebun di atas 4 ha wajib poligon. Hanya petani dengan izin aktif yang
          bisa dipilih.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Memuat peta...</p>}>
        <NewPlotEditor />
      </Suspense>
    </section>
  );
}
