import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isUiPreview, PREVIEW_FARMER_REQUESTS } from "@/lib/ui-preview";
import { farmerPlots, farmerProfile } from "../../data";
import { FieldUpdate } from "./field-update";
import { Loading } from "@/components/skeleton";

async function Field({ params, searchParams }: PageProps<"/petani/kebunku/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const requestId = typeof query.permintaan === "string" ? query.permintaan : null;
  const [profile, plots] = await Promise.all([farmerProfile(), farmerPlots()]);
  const plot = plots.find((p) => p.id === id);
  if (!plot || !profile) notFound();

  let request: { id: string; message: string } | null = null;
  if (requestId) {
    if (isUiPreview()) {
      const match = PREVIEW_FARMER_REQUESTS.find((r) => r.id === requestId && r.plotId === id);
      request = match ? { id: match.id, message: match.message } : null;
    } else {
      const supabase = await createClient();
      const { data } = await supabase
        .from("evidence_requests")
        .select("id, message")
        .eq("id", requestId)
        .eq("plot_id", id)
        .maybeSingle();
      request = data;
    }
  }

  return (
    <>
      <div className="flex flex-col gap-1">
        <Link href="/petani/kebunku" className="inline-flex w-fit items-center gap-1 rounded-full py-1 pr-2 text-body-2-semibold text-accent-700 hover:underline">
          <ArrowLeftIcon size={16} />
          Kembali
        </Link>
        <h1 className="text-title-1-bold">{plot.label}</h1>
        <p className="text-text-secondary">Ambil lokasi dan foto saat Bapak atau Ibu berdiri di kebun.</p>
      </div>
      {request && (
        <div className="rounded-3xl border border-status-kuning bg-status-kuning-soft p-4">
          <p className="font-semibold">Permintaan dari eksportir</p>
          <p className="whitespace-pre-line">{request.message}</p>
        </div>
      )}
      <FieldUpdate farmerId={profile.id} plotId={plot.id} requestId={request?.id ?? null} />
    </>
  );
}

export default function FieldUpdatePage(props: PageProps<"/petani/kebunku/[id]">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<Loading label="Memuat kebun..." kind="card" />}>
        <Field {...props} />
      </Suspense>
    </section>
  );
}
