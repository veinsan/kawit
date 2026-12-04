import { PageLoading } from "@/components/skeleton";

export default function Loading() {
  return <PageLoading title="Lot" note="Memuat lot dan alur setoran" kinds={["table", "card"]} />;
}
