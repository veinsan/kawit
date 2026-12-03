import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { KawungDivider } from "@/components/kawung-ornament";
import { Logo } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { formatKg } from "@/lib/format";
import { pageMetadata } from "@/lib/site";
import { buttonClass } from "@/lib/ui";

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
const card = "flex flex-col gap-3 card kawung-pattern p-5";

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
      <section
        data-parallax="-10"
        className="relative isolate flex flex-col gap-4 overflow-hidden rounded-3xl border border-accent-gold/35 bg-gradient-to-br from-accent-950 via-accent-900 to-accent-800 p-6 text-text-white shadow-[0_24px_56px_-22px_rgba(4,20,15,0.55)]"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 460 320"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 -z-10 size-full opacity-35"
        >
          <path d="M-20 230C110 170 250 210 480 120" stroke="#8FB5A0" strokeWidth="1" opacity="0.4" />
          <path d="M-20 270C130 210 270 245 480 165" stroke="#B8892B" strokeWidth="1" opacity="0.34" />
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 -bottom-4 -z-10 font-[family-name:var(--font-aksara)] text-[96px] leading-none text-accent-gold/[0.08] select-none"
        >
          ᮊᮝᮤᮒ᮪
        </span>

        <header className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-title-1-semibold text-text-white">
              Asal-usul lot <span className="whitespace-nowrap">{lot.code}</span>
            </h1>
            {lot.is_demo && (
              <span className="rounded-full border border-accent-gold/45 bg-white/10 px-2.5 py-0.5 text-caption-1-semibold text-accent-200">
                Data contoh
              </span>
            )}
          </div>
          <p className="text-body-2-regular text-text-white/75">
            Green bean arabika dari {lot.exporter}, Kabupaten Bandung, Jawa Barat, Indonesia.
          </p>
        </header>

        {eu ? (
          <div className="flex flex-col gap-3 border-t border-white/12 pt-4">
            <div className="flex flex-col gap-0.5">
              <p className="text-display-4-semibold tabular-nums text-text-white">
                {lot.plots_verified} dari {lot.plots} kebun
              </p>
              <p className="text-body-2-semibold text-accent-200">terverifikasi tanpa tanda deforestasi setelah 31 Desember 2020.</p>
            </div>
            <ul className="flex flex-col gap-2 text-body-2-regular text-text-white/90">
              <li className="flex items-start gap-2.5 rounded-2xl border border-white/14 bg-white/[0.08] px-3.5 py-2.5 backdrop-blur-md">
                <span className="mt-0.5 shrink-0">
                  <StatusBadge status="HIJAU" />
                </span>
                <span>{lot.plots_clear} kebun tanpa hutan 2020, kawasan hutan, atau kehilangan tutupan pohon</span>
              </li>
              {lot.plots_reviewed > 0 && (
                <li className="rounded-2xl border border-white/14 bg-white/[0.08] px-3.5 py-2.5 backdrop-blur-md">
                  {lot.plots_reviewed} kebun lolos review dengan bukti dari petani, misalnya kopi naungan di lahan Perhutani
                </li>
              )}
            </ul>
          </div>
        ) : (
          <p className="rounded-2xl border border-white/14 bg-white/[0.08] px-4 py-3 font-semibold text-text-white">
            Lot reguler, tidak disiapkan untuk pasar Eropa.
          </p>
        )}
      </section>

      <section data-parallax="14" className={card}>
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

      <section data-parallax="18" className={card}>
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
    <main id="konten-utama" className="mx-auto flex w-full max-w-[480px] flex-col gap-5 p-4 pb-10">
      <div className="kawung-nav sticky top-3 z-30 flex items-center justify-between gap-2 rounded-full border border-accent-gold/40 bg-accent-950/90 py-1.5 pr-1.5 pl-4 text-text-white backdrop-blur-xl">
        <Link href="/" aria-label="Beranda Kawit">
          <Logo tone="dark" />
        </Link>
        <Link href="/" className={buttonClass("secondary", "small", "rounded-full px-3.5 text-accent-900")}>
          <ArrowLeftIcon size={16} /> Beranda
        </Link>
      </div>
      <Suspense fallback={<p className="text-text-secondary">Memuat asal-usul lot...</p>}>
        <Origin params={params} />
      </Suspense>
      <KawungDivider className="pt-2" />
      <p className="flex items-center justify-center gap-2 text-center text-body-2-regular italic text-text-secondary">
        <span aria-hidden="true" className="font-[family-name:var(--font-aksara)] not-italic text-accent-gold/75">
          ᮊᮝᮤᮒ᮪
        </span>
        Unggal siki aya kawitna.
      </p>
    </main>
  );
}
