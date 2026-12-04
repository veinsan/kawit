import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { formatKg } from "@/lib/format";
import { pageMetadata } from "@/lib/site";
import { buttonClass } from "@/lib/ui";
import { Loading } from "@/components/skeleton";

export const metadata: Metadata = pageMetadata("Asal-usul kopi | Kawit", "Asal kebun dan status verifikasi satu lot kopi.");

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
const card = "flex flex-col gap-3 card p-5";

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
      <section className="card flex flex-col gap-4 p-6">
        <header className="flex flex-col gap-1.5">
          <h1 className="text-display-4-semibold">
            Asal-usul lot <span className="whitespace-nowrap">{lot.code}</span>
          </h1>
          <p className="text-body-2-regular text-text-secondary">
            Green bean arabika dari {lot.exporter}, Kabupaten Bandung, Jawa Barat, Indonesia.
            {lot.is_demo && <span className="text-text-tertiary"> Data contoh.</span>}
          </p>
        </header>

        {eu ? (
          <div className="flex flex-col gap-3 border-t border-separator-border pt-4">
            <div className="flex flex-col gap-0.5">
              <p className="text-display-4-semibold tabular-nums text-accent-700">
                {lot.plots_verified} dari {lot.plots} kebun
              </p>
              <p className="text-body-2-regular text-text-secondary">terverifikasi tanpa tanda deforestasi setelah 31 Desember 2020</p>
            </div>
            <ul className="flex flex-col gap-2 text-body-2-regular">
              <li className="flex items-start gap-2.5 rounded-2xl bg-background-secondary-default px-3.5 py-2.5">
                <span className="mt-0.5 shrink-0">
                  <StatusBadge status="HIJAU" />
                </span>
                <span>{lot.plots_clear} kebun tanpa hutan 2020, kawasan hutan, atau kehilangan tutupan pohon</span>
              </li>
              {lot.plots_reviewed > 0 && (
                <li className="rounded-2xl bg-background-secondary-default px-3.5 py-2.5">
                  {lot.plots_reviewed} kebun lolos review dengan bukti dari petani, misalnya kopi naungan di lahan Perhutani
                </li>
              )}
            </ul>
          </div>
        ) : (
          <p className="rounded-2xl bg-background-secondary-default px-4 py-3 font-semibold">Lot reguler, tidak disiapkan untuk pasar Eropa.</p>
        )}
      </section>

      <section className={card}>
        <h2 className="text-title-3-semibold">Asal kebun</h2>
        <div className="flex flex-col gap-2">
          {kecamatan.map((k) => (
            <p key={k} className="rounded-2xl bg-background-secondary-default/70 px-3.5 py-2.5 text-body-2-regular">
              <span className="font-semibold text-accent-700">Kecamatan {k}:</span>{" "}
              <span className="text-text-secondary">
                {lot.villages
                  .filter((v) => v.kecamatan === k)
                  .map((v) => `Desa ${v.village}`)
                  .join(", ")}
              </span>
            </p>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-title-3-semibold">Panen</h2>
        <dl className="divide-y divide-separator-border text-body-2-regular">
          <div className="grid grid-cols-[92px_1fr] gap-3 py-2 first:pt-0 last:pb-0">
            <dt className="text-text-secondary">Musim</dt>
            <dd className="font-medium text-text-primary">{lot.harvest_season ?? "–"}</dd>
          </div>
          <div className="grid grid-cols-[92px_1fr] gap-3 py-2 first:pt-0 last:pb-0">
            <dt className="text-text-secondary">Setoran</dt>
            <dd className="tabular-nums text-text-primary">
              {lot.first_delivery && lot.last_delivery ? `${longDate(lot.first_delivery)} sampai ${longDate(lot.last_delivery)}` : "–"}
            </dd>
          </div>
          <div className="grid grid-cols-[92px_1fr] gap-3 py-2 first:pt-0 last:pb-0">
            <dt className="text-text-secondary">Berat</dt>
            <dd className="font-semibold tabular-nums text-accent-700">
              {formatKg(lot.weight_g)} dari {lot.deliveries} setoran
            </dd>
          </div>
          {eu && (
            <div className="grid grid-cols-[92px_1fr] gap-3 py-2 first:pt-0 last:pb-0">
              <dt className="text-text-secondary">Dossier</dt>
              <dd className="text-text-primary">{lot.dossier_at ? `Dibuat ${longDate(lot.dossier_at)}` : "Belum dibuat"}</dd>
            </div>
          )}
        </dl>
      </section>

      <p className="text-body-2-regular text-text-secondary">
        Nama petani dan titik kebun sengaja tidak ditampilkan untuk melindungi data petani. Kawit menyiapkan bukti, sedangkan
        keputusan kepatuhan EUDR ada di tangan operator UE.{" "}
        <Link href="/metodologi" className="font-semibold text-accent-700 underline">
          Cara Kawit memeriksa kebun
        </Link>
      </p>
    </>
  );
}

export default function OriginPage({ params }: PageProps<"/l/[slug]">) {
  return (
    <main id="konten-utama" className="mx-auto flex w-full max-w-[480px] flex-col gap-5 p-4 pb-10">
      <div className="sticky top-3 z-30 flex items-center justify-between gap-2 rounded-full border border-separator-border bg-background-primary-default/90 py-1.5 pr-1.5 pl-4 backdrop-blur-md">
        <Link href="/" aria-label="Beranda Kawit">
          <Logo />
        </Link>
        <Link href="/" className={buttonClass("secondary", "small", "rounded-full px-3.5")}>
          <ArrowLeftIcon size={16} /> Beranda
        </Link>
      </div>
      <Suspense fallback={<Loading label="Memuat asal-usul lot..." kind="card" />}>
        <Origin params={params} />
      </Suspense>
      <p className="flex items-center justify-center gap-2 pt-2 text-center text-body-2-regular text-text-secondary">
        <span aria-hidden="true" className="font-[family-name:var(--font-aksara)] text-accent-gold">
          ᮊᮝᮤᮒ᮪
        </span>
        Unggal siki aya kawitna.
      </p>
    </main>
  );
}
