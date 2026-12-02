import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { farmerPlots, farmerProfile } from "../../data";
import { FieldUpdate } from "./field-update";

async function Field({ params, searchParams }: PageProps<"/petani/kebunku/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const requestId = typeof query.permintaan === "string" ? query.permintaan : null;
  const [profile, plots] = await Promise.all([farmerProfile(), farmerPlots()]);
  const plot = plots.find((p) => p.id === id);
  if (!plot || !profile) notFound();

  let request: { id: string; message: string } | null = null;
  if (requestId) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("evidence_requests")
      .select("id, message")
      .eq("id", requestId)
      .eq("plot_id", id)
      .maybeSingle();
    request = data;
  }

  return (
    <>
      <div className="flex flex-col gap-xs">
        <Link href="/petani/kebunku" className="inline-flex w-fit items-center gap-xs rounded-full py-xs pr-sm text-small font-semibold text-primary hover:underline">
          <ArrowLeftIcon size={16} />
          Kembali
        </Link>
        <h1 className="text-farmer-title">{plot.label}</h1>
        <p className="text-muted">Ambil lokasi dan foto saat Bapak atau Ibu berdiri di kebun.</p>
      </div>
      {request && (
        <div className="rounded-lg border border-status-kuning bg-status-kuning-soft p-md">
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
    <section className="flex flex-col gap-lg">
      <Suspense fallback={<p className="text-muted">Memuat kebun...</p>}>
        <Field {...props} />
      </Suspense>
    </section>
  );
}
