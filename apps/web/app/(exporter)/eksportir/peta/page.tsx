import { Suspense } from "react";
import { referenceUrls } from "@/lib/reference";
import { plotFeatures } from "./data";
import { RiskMap } from "./risk-map";
import { Loading } from "@/components/skeleton";

async function LoadedMap() {
  const [references, plots] = await Promise.all([referenceUrls(), plotFeatures()]);
  return <RiskMap references={references} plots={plots} />;
}

export default function PetaPage() {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1-semibold">Peta Risiko</h1>
        <p className="text-text-secondary">Klik kebun untuk melihat status, alasan, dan riwayat ceknya. Geser tahun untuk melihat kapan tutupan pohon hilang.</p>
      </div>
      <Suspense fallback={<Loading label="Memuat peta..." kind="map" />}>
        <LoadedMap />
      </Suspense>
    </section>
  );
}
