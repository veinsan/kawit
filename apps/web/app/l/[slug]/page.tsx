import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { formatKg } from "@/lib/format";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata("Asal-usul kopi · Kawit", "Asal kebun dan status verifikasi satu lot kopi.");

// Shape of GET /public/lots/{slug}: aggregate fields only, no names or coordinates.
type PublicLot = {
  code: string;
  market: "eu" | "reguler";
  exporter: string;
  is_demo: boolean;
  harvest_season: string | null;
  villages: { village: string; kecamatan: string }[];
  plots: number;
  plots_verified: number;
  plots_clear: number;
  plots_reviewed: number;
  deliveries: number;
  weight_g: number;
  first_delivery: string | null;
  last_delivery: string | null;
  dossier_at: string | null;
};

const longDate = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
const card = "flex flex-col gap-sm rounded-lg border border-border bg-surface p-md";

async function Origin({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Anonymous visitors never read Supabase; the API returns the public fields only.
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/lots/${encodeURIComponent(slug)}`, { cache: "no-store" });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`public lot ${response.status}`);
  const lot: PublicLot = await response.json();
  const eu = lot.market === "eu";
  const kecamatan = [...new Set(lot.villages.map((v) => v.kecamatan))];

  return (
    <>
      <header className="flex flex-col gap-xs">
        <p className="text-small font-semibold text-primary">
          Asal-usul kopi
          {lot.is_demo && <span className="ml-sm rounded-full bg-primary-soft px-sm">Data contoh</span>}
        </p>
        <h1 className="text-h1">Lot {lot.code}</h1>
        <p className="text-muted">
          Green bean arabika dari {lot.exporter}, Kabupaten Bandung, Jawa Barat, Indonesia.
        </p>
      </header>

      {eu ? (
        <section className={`${card} border-primary`}>
          <p className="text-metric tabular-nums text-primary">
            {lot.plots_verified} dari {lot.plots} kebun
          </p>
          <p className="font-semibold">terverifikasi tanpa tanda deforestasi setelah 31 Desember 2020.</p>
          <ul className="flex flex-col gap-xs text-small">
            <li className="flex items-center gap-sm">
              <StatusBadge status="HIJAU" /> {lot.plots_clear} kebun tanpa hutan 2020, kawasan hutan, atau kehilangan tutupan pohon
            </li>
            {lot.plots_reviewed > 0 && (
              <li>{lot.plots_reviewed} kebun lolos review dengan bukti dari petani, misalnya kopi naungan di lahan Perhutani</li>
            )}
          </ul>
        </section>
      ) : (
        <section className={card}>
          <p className="font-semibold">Lot reguler, tidak disiapkan untuk pasar Eropa.</p>
        </section>
      )}

      <section className={card}>
        <h2 className="text-h2">Asal kebun</h2>
        {kecamatan.map((k) => (
          <p key={k}>
            <span className="font-semibold">Kecamatan {k}:</span>{" "}
            {lot.villages.filter((v) => v.kecamatan === k).map((v) => `Desa ${v.village}`).join(", ")}
          </p>
        ))}
      </section>

      <section className={card}>
        <h2 className="text-h2">Panen</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-md gap-y-xs">
          <dt className="text-muted">Musim</dt>
          <dd>{lot.harvest_season ?? "–"}</dd>
          <dt className="text-muted">Setoran</dt>
          <dd className="tabular-nums">
            {lot.first_delivery && lot.last_delivery ? `${longDate(lot.first_delivery)} sampai ${longDate(lot.last_delivery)}` : "–"}
          </dd>
          <dt className="text-muted">Berat</dt>
          <dd className="tabular-nums">
            {formatKg(lot.weight_g)} dari {lot.deliveries} setoran
          </dd>
          {eu && (
            <>
              <dt className="text-muted">Dossier</dt>
              <dd>{lot.dossier_at ? `Dibuat ${longDate(lot.dossier_at)}` : "Belum dibuat"}</dd>
            </>
          )}
        </dl>
      </section>

      <p className="text-small text-muted">
        Nama petani dan titik kebun tidak ditampilkan di halaman ini untuk melindungi data petani. Kawit menyiapkan bukti.
        Keputusan kepatuhan EUDR ada di operator UE.{" "}
        <Link href="/metodologi" className="font-semibold text-primary underline">
          Cara Kawit memeriksa kebun
        </Link>
      </p>
    </>
  );
}

export default function OriginPage({ params }: PageProps<"/l/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-md p-md">
      <Logo />
      <Suspense fallback={<p className="text-muted">Memuat asal-usul lot...</p>}>
        <Origin params={params} />
      </Suspense>
      <p className="pt-md text-center italic text-muted">Unggal siki aya kawitna.</p>
    </main>
  );
}
