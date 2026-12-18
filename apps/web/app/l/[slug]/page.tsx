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
import { isUiPreview, PREVIEW_PUBLIC_LOT } from "@/lib/ui-preview";
import { Loading } from "@/components/skeleton";

export const metadata: Metadata = pageMetadata("Asal-usul kopi | Kawit", "Profil kopi, penjual, dan asal kebun satu lot green bean.");

// Shape of GET /public/lots/{slug}: aggregate fields and the exporter's business contact, no farmer data.
type PublicLot = {
  code: string;
  market: "eu" | "reguler";
  exporter: string;
  exporter_city: string | null;
  exporter_email: string | null;
  is_demo: boolean;
  harvest_season: string | null;
  variety: string | null;
  process: string | null;
  altitude_min_m: number | null;
  altitude_max_m: number | null;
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
const row = "grid grid-cols-[112px_1fr] gap-3 py-2.5 first:pt-0 last:pb-0";

function altitude(lot: PublicLot): string | null {
  const { altitude_min_m: lo, altitude_max_m: hi } = lot;
  if (lo === null && hi === null) return null;
  const m = (n: number) => n.toLocaleString("id-ID");
  return lo !== null && hi !== null && lo !== hi ? `${m(lo)}-${m(hi)} mdpl` : `${m((lo ?? hi) as number)} mdpl`;
}

// A search for the kecamatan, never a plot's coordinates.
const mapLink = (kecamatan: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Kecamatan ${kecamatan}, Kabupaten Bandung, Jawa Barat`)}`;

async function Origin({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let lot: PublicLot;
  if (isUiPreview()) {
    lot = {
      ...PREVIEW_PUBLIC_LOT,
      code: slug === "contoh" ? PREVIEW_PUBLIC_LOT.code : slug.toUpperCase(),
    };
  } else {
    // Anonymous visitors never read Supabase; the API returns the public fields only.
    // For the public demo slug ("contoh"), fall back to PREVIEW_PUBLIC_LOT if the API is unreachable or down.
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL;
      if (!apiBase) throw new Error("NEXT_PUBLIC_API_URL not set");
      const response = await fetch(`${apiBase}/public/lots/${encodeURIComponent(slug)}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (response.status === 404) notFound();
      if (!response.ok) throw new Error(`public lot ${response.status}`);
      lot = await response.json();
    } catch (err) {
      if (slug === "contoh") {
        lot = PREVIEW_PUBLIC_LOT;
      } else {
        throw err;
      }
    }
  }
  const eu = lot.market === "eu";
  const kecamatan = [...new Set(lot.villages.map((v) => v.kecamatan))];
  const alt = altitude(lot);
  const profile = [
    { label: "Varietas", value: lot.variety },
    { label: "Proses", value: lot.process },
    { label: "Ketinggian", value: alt },
    { label: "Musim panen", value: lot.harvest_season },
    { label: "Masa setoran", value: lot.first_delivery && lot.last_delivery ? `${longDate(lot.first_delivery)} sampai ${longDate(lot.last_delivery)}` : null },
  ].filter((r) => r.value);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[5fr_7fr] lg:items-start lg:gap-8">
      {/* Sticky left column: dark evergreen provenance hero stage + seller contact */}
      <div className="flex flex-col gap-4 lg:sticky lg:top-20">
        <section className="relative overflow-hidden rounded-[28px] bg-accent-950 p-6 text-text-white sm:p-8">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full text-white/[0.08] [mask-image:radial-gradient(ellipse_at_bottom_right,black_15%,transparent_75%)]"
          >
            <defs>
              <pattern id="kawit-provenance-dots" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.2" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#kawit-provenance-dots)" />
          </svg>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-6 bottom-2 font-[family-name:var(--font-aksara)] text-[112px] leading-none text-white/[0.04] select-none sm:text-[148px]"
          >
            ᮊᮝᮤᮒ᮪
          </span>

          <div className="relative z-10 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4">
              <span className="text-body-2-regular text-white/70">Asal-usul lot</span>
              {eu ? <StatusBadge status="HIJAU" /> : <span className="text-body-2-regular text-white/70">Lot reguler</span>}
            </div>

            <header className="flex flex-col gap-1.5">
              <h1 className="text-display-3-semibold text-balance text-text-white">Lot {lot.code}</h1>
              <p className="text-body-regular text-white/75">
                Green bean arabika · Kabupaten Bandung, Jawa Barat{lot.is_demo && " (Data contoh)"}
              </p>
            </header>

            <dl className="grid grid-cols-3 divide-x divide-white/12 border-t border-white/12 pt-5">
              <div className="flex flex-col gap-1 pr-3">
                <dt className="text-caption-1-regular text-white/65">Berat lot</dt>
                <dd className="text-title-2-semibold tabular-nums text-text-white">{formatKg(lot.weight_g)}</dd>
              </div>
              <div className="flex flex-col gap-1 px-3">
                <dt className="text-caption-1-regular text-white/65">Kebun lolos</dt>
                <dd className="text-title-2-semibold tabular-nums text-text-white">
                  {lot.plots_verified}/{lot.plots}
                </dd>
              </div>
              <div className="flex flex-col gap-1 pl-3">
                <dt className="text-caption-1-regular text-white/65">{alt ? "Ketinggian" : "Setoran"}</dt>
                <dd className="text-title-2-semibold tabular-nums text-text-white">
                  {alt ?? `${lot.deliveries.toLocaleString("id-ID")} kali`}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption-1-regular text-white/65">Penjual</span>
                <p className="text-body-semibold text-text-white">{lot.exporter}</p>
                {lot.exporter_city && <p className="text-body-2-regular text-white/75">{lot.exporter_city}</p>}
              </div>
              {lot.exporter_email && (
                <a
                  href={`mailto:${lot.exporter_email}?subject=${encodeURIComponent(`Lot ${lot.code}`)}`}
                  className="inline-flex items-center justify-center rounded-full bg-background-primary-default px-5 py-2.5 text-body-2-semibold text-text-primary transition hover:bg-background-secondary-default"
                >
                  Hubungi penjual
                </a>
              )}
            </div>
          </div>
        </section>

        <p className="hidden px-1 text-body-2-regular text-text-secondary lg:block">
          Nama petani dan titik kebun tidak ditampilkan.{" "}
          <Link href="/metodologi" className="font-semibold text-accent-700 underline underline-offset-4">
            Cara Kawit memeriksa kebun
          </Link>
        </p>
      </div>

      {/* Right column: Apple-style two-column editorial specification ledger */}
      <div className="flex flex-col gap-4">
        <div className="divide-y divide-separator-border rounded-[28px] border border-separator-border bg-background-primary-default px-6 py-2 sm:px-8">
          {profile.length > 0 && (
            <section className="grid grid-cols-1 gap-4 py-7 md:grid-cols-[160px_1fr] md:gap-8" aria-labelledby="profil-kopi">
              <h2 id="profil-kopi" className="text-title-3-semibold text-text-primary">
                Profil kopi
              </h2>
              <dl className="divide-y divide-separator-border text-body-2-regular">
                {profile.map((r) => (
                  <div key={r.label} className={row}>
                    <dt className="text-text-secondary">{r.label}</dt>
                    <dd className="font-medium text-text-primary">{r.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className="grid grid-cols-1 gap-4 py-7 md:grid-cols-[160px_1fr] md:gap-8" aria-labelledby="asal-kebun">
            <h2 id="asal-kebun" className="text-title-3-semibold text-text-primary">
              Asal kebun
            </h2>
            <div className="flex flex-col gap-4">
              <p className="text-body-2-regular text-text-secondary">
                Gabungan {lot.deliveries.toLocaleString("id-ID")} setoran dari {lot.plots.toLocaleString("id-ID")} kebun petani kecil di{" "}
                {kecamatan.length} kecamatan, dikumpulkan dan disortir oleh penjual.
              </p>
              <ul className="divide-y divide-separator-border border-t border-separator-border">
                {kecamatan.map((k) => (
                  <li key={k} className="flex items-center justify-between gap-3 py-3 text-body-2-regular last:pb-0">
                    <span>
                      <span className="font-semibold text-text-primary">Kecamatan {k}:</span>{" "}
                      <span className="text-text-secondary">
                        {lot.villages
                          .filter((v) => v.kecamatan === k)
                          .map((v) => `Desa ${v.village}`)
                          .join(", ")}
                      </span>
                    </span>
                    <a href={mapLink(k)} target="_blank" rel="noopener noreferrer" className="shrink-0 font-semibold text-accent-700 underline-offset-4 hover:underline">
                      Peta
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 py-7 md:grid-cols-[160px_1fr] md:gap-8" aria-labelledby="bukti-eudr">
            <h2 id="bukti-eudr" className="text-title-3-semibold text-text-primary">
              Bukti EUDR
            </h2>
            {eu ? (
              <dl className="divide-y divide-separator-border text-body-2-regular">
                <div className={row}>
                  <dt className="text-text-secondary">Kebun</dt>
                  <dd className="flex flex-wrap items-center gap-2 text-text-primary">
                    <span className="tabular-nums">
                      {lot.plots_verified} dari {lot.plots} kebun terverifikasi
                    </span>{" "}
                    <StatusBadge status="HIJAU" />
                  </dd>
                </div>
                {lot.plots_clear + lot.plots_reviewed > 0 && (
                  <div className={row}>
                    <dt className="text-text-secondary">Rincian verifikasi</dt>
                    <dd className="tabular-nums text-text-primary">
                      {lot.plots_clear} langsung hijau, {lot.plots_reviewed} lolos dengan bukti lapangan
                    </dd>
                  </div>
                )}
                <div className={row}>
                  <dt className="text-text-secondary">Dossier</dt>
                  <dd className="text-text-primary">{lot.dossier_at ? `Dibuat ${longDate(lot.dossier_at)}` : "Belum dibuat"}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-body-2-regular text-text-secondary">Lot reguler, tidak disiapkan untuk pasar Eropa.</p>
            )}
          </section>
        </div>

        <p className="px-1 text-body-2-regular text-text-secondary lg:hidden">
          Nama petani dan titik kebun tidak ditampilkan.{" "}
          <Link href="/metodologi" className="font-semibold text-accent-700 underline underline-offset-4">
            Cara Kawit memeriksa kebun
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function OriginPage({ params }: PageProps<"/l/[slug]">) {
  return (
    <main id="konten-utama" className="mx-auto flex w-full max-w-[1120px] flex-col gap-6 p-4 pb-16 sm:p-6 lg:px-8">
      <div className="sticky top-3 z-30 flex items-center justify-between gap-2 rounded-full border border-separator-border bg-background-primary-default/85 py-1.5 pr-1.5 pl-4 backdrop-blur-md">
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
