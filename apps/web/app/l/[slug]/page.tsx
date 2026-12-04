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
const card = "flex flex-col gap-3 card p-5";
const row = "grid grid-cols-[112px_1fr] gap-3 py-2 first:pt-0 last:pb-0";

function altitude(lot: PublicLot): string | null {
  const { altitude_min_m: lo, altitude_max_m: hi } = lot;
  if (lo === null && hi === null) return null;
  const m = (n: number) => n.toLocaleString("id-ID");
  return lo !== null && hi !== null && lo !== hi ? `${m(lo)}–${m(hi)} mdpl` : `${m((lo ?? hi) as number)} mdpl`;
}

// A search for the kecamatan, never a plot's coordinates.
const mapLink = (kecamatan: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Kecamatan ${kecamatan}, Kabupaten Bandung, Jawa Barat`)}`;

async function Origin({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Anonymous visitors never read Supabase; the API returns the public fields only.
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/lots/${encodeURIComponent(slug)}`, { cache: "no-store" });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`public lot ${response.status}`);
  const lot: PublicLot = await response.json();
  const eu = lot.market === "eu";
  const kecamatan = [...new Set(lot.villages.map((v) => v.kecamatan))];
  const profile = [
    { label: "Varietas", value: lot.variety },
    { label: "Proses", value: lot.process },
    { label: "Ketinggian", value: altitude(lot) },
    { label: "Musim panen", value: lot.harvest_season },
    { label: "Masa setoran", value: lot.first_delivery && lot.last_delivery ? `${longDate(lot.first_delivery)} sampai ${longDate(lot.last_delivery)}` : null },
  ].filter((r) => r.value);

  return (
    <>
      <section className="card flex flex-col gap-4 p-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-display-4-semibold">Lot {lot.code}</h1>
          <p className="text-body-regular text-text-secondary">
            Green bean arabika dari Kabupaten Bandung, Jawa Barat{lot.is_demo && " (Data contoh)"}
          </p>
        </header>
        <div className="flex flex-col gap-0.5 border-t border-separator-border pt-4">
          <p className="text-display-4-semibold tabular-nums text-accent-700">{formatKg(lot.weight_g)}</p>
          <p className="text-body-2-regular text-text-secondary">green bean dalam lot ini, dari {lot.deliveries.toLocaleString("id-ID")} setoran</p>
        </div>
      </section>

      {profile.length > 0 && (
        <section className={card} aria-labelledby="profil-kopi">
          <h2 id="profil-kopi" className="text-title-3-semibold">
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

      <section className={card} aria-labelledby="penjual">
        <h2 id="penjual" className="text-title-3-semibold">
          Penjual
        </h2>
        <div className="flex flex-col gap-0.5">
          <p className="text-body-semibold">{lot.exporter}</p>
          {lot.exporter_city && <p className="text-body-2-regular text-text-secondary">{lot.exporter_city}</p>}
        </div>
        {lot.exporter_email && (
          <a href={`mailto:${lot.exporter_email}?subject=${encodeURIComponent(`Lot ${lot.code}`)}`} className={buttonClass("primary", "medium", "w-fit")}>
            Hubungi penjual
          </a>
        )}
      </section>

      <section className={card} aria-labelledby="asal-kebun">
        <h2 id="asal-kebun" className="text-title-3-semibold">
          Asal kebun
        </h2>
        <p className="text-body-2-regular text-text-secondary">
          Gabungan setoran dari {lot.plots.toLocaleString("id-ID")} kebun petani kecil di {kecamatan.length} kecamatan, dikumpulkan dan disortir oleh
          penjual.
        </p>
        <ul className="flex flex-col gap-2">
          {kecamatan.map((k) => (
            <li key={k} className="flex items-center justify-between gap-3 rounded-2xl bg-background-secondary-default px-3.5 py-2.5 text-body-2-regular">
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
      </section>

      {eu ? (
        <section className={card} aria-labelledby="bukti-eudr">
          <h2 id="bukti-eudr" className="flex items-center gap-2 text-title-3-semibold">
            Bukti EUDR
          </h2>
          <dl className="divide-y divide-separator-border text-body-2-regular">
            <div className={row}>
              <dt className="text-text-secondary">Kebun</dt>
              <dd className="flex flex-wrap items-center gap-2 text-text-primary">
                {lot.plots_verified} dari {lot.plots} kebun terverifikasi <StatusBadge status="HIJAU" />
              </dd>
            </div>
            <div className={row}>
              <dt className="text-text-secondary">Dossier</dt>
              <dd className="text-text-primary">{lot.dossier_at ? `Dibuat ${longDate(lot.dossier_at)}` : "Belum dibuat"}</dd>
            </div>
          </dl>
        </section>
      ) : (
        <p className="rounded-2xl bg-background-secondary-default px-4 py-3 text-body-2-regular">Lot reguler, tidak disiapkan untuk pasar Eropa.</p>
      )}

      <p className="text-body-2-regular text-text-secondary">
        Nama petani dan titik kebun tidak ditampilkan.{" "}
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
