import { PageLoading } from "@/components/skeleton";

export default function Loading() {
  return <PageLoading title="Peta Risiko" note="Memuat citra satelit dan lapisan hutan" kinds={["map"]} />;
}
