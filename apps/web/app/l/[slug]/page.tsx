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
const card = "flex flex-col gap-2 card p-4";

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
      <header className="flex flex-col gap-1">
        <h1 className="text-title-1-semibold">
          Asal-usul lot <span className="whitespace-nowrap">{lot.code}</span>
          {lot.is_demo && <span className="ml-2 rounded-full bg-accent-50 px-2 align-middle font-sans text-body-2-semibold text-accent-700">Data contoh</span>}
        </h1>
        <p className="text-text-secondary">
          Green bean arabika dari {lot.exporter}, Kabupaten Bandung, Jawa Barat, Indonesia.
        </p>
      </header>

      {eu ? (
        <section className={`${card} border-accent-600`}>
          <p className="text-title-1-semibold tabular-nums text-accent-700">
            {lot.plots_verified} dari {lot.plots} kebun
          </p>
          <p className="font-semibold">terverifikasi tanpa tanda deforestasi setelah 31 Desember 2020.</p>
          <ul className="flex flex-col gap-1 text-body-2-regular">
            <li className="flex items-center gap-2">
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
        <h2 className="text-title-3-semibold">Asal kebun</h2>
        {kecamatan.map((k) => (
          <p key={k}>
            <span className="font-semibold">Kecamatan {k}:</span>{" "}
            {lot.villages.filter((v) => v.kecamatan === k).map((v) => `Desa ${v.village}`).join(", ")}
          </p>
        ))}
      </section>

      <section className={card}>
        <h2 className="text-title-3-semibold">Panen</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-text-secondary">Musim</dt>
          <dd>{lot.harvest_season ?? "–"}</dd>
          <dt className="text-text-secondary">Setoran</dt>
          <dd className="tabular-nums">
            {lot.first_delivery && lot.last_delivery ? `${longDate(lot.first_delivery)} sampai ${longDate(lot.last_delivery)}` : "–"}
          </dd>
          <dt className="text-text-secondary">Berat</dt>
          <dd className="tabular-nums">
            {formatKg(lot.weight_g)} dari {lot.deliveries} setoran
          </dd>
          {eu && (
            <>
              <dt className="text-text-secondary">Dossier</dt>
              <dd>{lot.dossier_at ? `Dibuat ${longDate(lot.dossier_at)}` : "Belum dibuat"}</dd>
            </>
          )}
        </dl>
      </section>

      <p className="text-body-2-regular text-text-secondary">
        Nama petani dan titik kebun tidak ditampilkan di halaman ini untuk melindungi data petani. Kawit menyiapkan bukti.
        Keputusan kepatuhan EUDR ada di operator UE.{" "}
        <Link href="/metodologi" className="font-semibold text-accent-700 underline">
          Cara Kawit memeriksa kebun
        </Link>
      </p>
    </>
  );
}

export default function OriginPage({ params }: PageProps<"/l/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-4 p-4">
      <Logo />
      <Suspense fallback={<p className="text-text-secondary">Memuat asal-usul lot...</p>}>
        <Origin params={params} />
      </Suspense>
      <p className="pt-4 text-center italic text-text-secondary">Unggal siki aya kawitna.</p>
    </main>
  );
}
