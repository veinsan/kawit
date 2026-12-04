import { PageLoading } from "@/components/skeleton";

export default function Loading() {
  return <PageLoading title="Dasbor" note="Menyiapkan data kebun dan lot musim ini" kinds={["stats", "map"]} />;
}
