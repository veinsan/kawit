import { Suspense } from "react";
import { referenceUrls } from "@/lib/reference";
import { plotFeatures } from "./data";
import { RiskMap } from "./risk-map";

async function LoadedMap() {
  const [references, plots] = await Promise.all([referenceUrls(), plotFeatures()]);
  return <RiskMap references={references} plots={plots} />;
}

export default function PetaPage() {
  return (
    <section className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <h1 className="text-h1">Peta Risiko</h1>
        <p className="text-muted">Klik kebun untuk melihat status, alasan, dan riwayat ceknya. Geser tahun untuk melihat kapan tutupan pohon hilang.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Memuat peta...</p>}>
        <LoadedMap />
      </Suspense>
    </section>
  );
}
