import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { StatusIcon } from "@/components/status-badge";
import { pageMetadata } from "@/lib/site";
import { Jelajah } from "./jelajah";
import { DemoButtons } from "./masuk/sign-in-forms";

export const metadata: Metadata = pageMetadata(
  "Kawit · Bukti kebun bebas deforestasi untuk lot kopi Eropa",
  "Kawit membantu eksportir kopi kecil membuktikan setiap kebun di balik lot Eropa bebas deforestasi, termasuk kopi naungan di lahan Perhutani.",
);

// Every figure carries its source ID from docs/BUSINESS.md; the links are in the footer.
const FACTS = [
  { value: "30 Des 2026", text: "EUDR berlaku untuk importir besar dan menengah di Uni Eropa.", source: "S1" },
  { value: "US$747 jt", text: "Nilai ekspor kopi Indonesia ke Uni Eropa pada 2025.", source: "S8" },
  { value: "23%", text: "Kebun kopi Perhutani di Jawa yang berada di kawasan hutan.", source: "S7" },
  { value: "18%", text: "Galat komisi kelas hutan peta JRC GFC2020; dokumentasinya mengakui kopi bernaungan terbaca hutan.", source: "S5" },
];

const STEPS = [
  { title: "Petakan kebun", text: "Impor dari spreadsheet atau gambar di peta. Titik untuk kebun sampai 4 ha, poligon di atasnya, enam desimal.", image: "/assets/step-map.webp" },
  { title: "Cek satelit", text: "Setiap kebun dicek terhadap hutan 2020, kehilangan tutupan pohon 2021 sampai 2025, dan kawasan hutan, dalam hitungan detik.", image: "/assets/step-satellite.webp" },
  { title: "Review dengan bukti", text: "Kebun yang ditandai diminta bukti ke petani lewat aplikasi dan WhatsApp. Reviewer memutuskan, semua tercatat di log audit.", image: "/assets/step-evidence.webp" },
  { title: "Lot dan dossier", text: "Lot Eropa menolak setoran dari kebun yang belum lolos. Satu klik menghasilkan GeoJSON format TRACES dan dossier siap cetak.", image: "/assets/step-dossier.webp" },
];

const BIRU_EVIDENCE = [
  "Perjanjian kerja sama LMDH atau izin perhutanan sosial",
  "Foto sistem agroforestri dari kebun, lengkap dengan lokasi GPS",
  "Pernyataan tidak ada tegakan yang dibuka setelah 2020",
  "Keputusan reviewer tercatat di log audit dan ikut masuk dossier",
];

const SOURCES: Record<string, { label: string; href: string }> = {
  S1: { label: "Regulasi (EU) 2025/2650", href: "https://eur-lex.europa.eu/eli/reg/2025/2650/oj" },
  S5: { label: "JRC, akurasi GFC2020; dokumentasi GFC2020", href: "https://publications.jrc.ec.europa.eu/repository/handle/JRC141231" },
  S7: { label: "Bisnis.com, kopi Perhutani di kawasan hutan", href: "https://ekonomi.bisnis.com/read/20250703/12/1890199/ri-minta-uni-eropa-kecualikan-kopi-dan-kakao-dari-eudr-ini-alasannya" },
  S8: { label: "Kontan, ekspor komoditas EUDR 2025", href: "https://industri.kontan.co.id/news/jelang-penerapan-eudr-traaceability-sawit-pekebun-swadaya-jadi-kendala" },
};

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="fixed inset-x-0 top-0 z-40 px-sm pt-sm sm:px-md sm:pt-md">
        <nav aria-label="Navigasi utama" className="liquid glass mx-auto flex w-full max-w-[1120px] items-center justify-between gap-md rounded-full py-xs pr-xs pl-md">
          <Link href="/" aria-label="Kawit, beranda">
            <Logo />
          </Link>
          <div className="flex items-center gap-xs">
            <a href="#cara-kerja" className="btn btn-ghost hidden md:inline-flex">
              Cara kerja
            </a>
            <a href="#biru" className="btn btn-ghost hidden md:inline-flex">
              Jalur BIRU
            </a>
            <Link href="/metodologi" className="btn btn-ghost hidden sm:inline-flex">
              Metodologi
            </Link>
            <Link href="/masuk" className="btn btn-primary">
              Masuk
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex flex-col">
        <Jelajah />

        <section aria-labelledby="mengapa" className="relative">
          <div className="mx-auto grid w-full max-w-[1120px] gap-xl px-md py-2xl lg:grid-cols-[2fr_3fr] lg:items-start">
            <div className="reveal flex flex-col gap-md">
              <h2 id="mengapa" className="font-display text-display font-semibold">
                Peta hutan global tidak bisa membedakan kopi naungan dari hutan.
              </h2>
              <p className="text-muted">
                Komisi Eropa menyatakan agroforestri bukan hutan. Tanpa alur bukti, eksportir kecil tidak bisa memisahkan alarm palsu
                dari pembukaan lahan nyata, dan berisiko mengeluarkan petani yang sah dari lot Eropa.
              </p>
            </div>
            <dl className="card reveal grid grid-cols-1 overflow-hidden sm:grid-cols-2">
              {FACTS.map((f, i) => (
                <div
                  key={f.value}
                  className={`flex flex-col gap-xs p-lg ${i % 2 === 1 ? "sm:border-l" : ""} ${i > 1 ? "border-t" : i === 1 ? "max-sm:border-t" : ""} border-border`}
                >
                  <dt className="font-display text-metric font-semibold tabular-nums text-primary">{f.value}</dt>
                  <dd className="text-small text-muted">
                    {f.text}{" "}
                    <a href={`#sumber-${f.source}`} className="font-semibold text-primary underline">
                      {f.source}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="cara-kerja" aria-labelledby="cara-kerja-title" className="scroll-mt-24">
          <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-xl px-md pb-2xl">
            <h2 id="cara-kerja-title" className="reveal max-w-[22ch] font-display text-display font-semibold">
              Dari titik kebun sampai dossier lot, dalam satu alur.
            </h2>
            <ol className="relative grid gap-xl sm:grid-cols-2 lg:grid-cols-4 lg:gap-lg">
              {/* The track joining the steps on wide screens. */}
              <span aria-hidden="true" className="absolute top-[88px] right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-transparent via-sage to-transparent lg:block" />
              {STEPS.map((step, i) => (
                <li key={step.title} className="reveal relative flex flex-col gap-sm">
                  <div className="liquid glass relative flex size-[176px] items-center justify-center rounded-full">
                    <Image src={step.image} alt="" width={150} height={150} className="size-[150px] rounded-full" />
                    <span aria-hidden="true" className="absolute top-sm right-sm flex size-8 items-center justify-center rounded-full bg-primary font-display text-small font-semibold text-on-primary tabular-nums">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="text-h2">{step.title}</h3>
                  <p className="text-small text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="biru" aria-labelledby="biru-title" className="scroll-mt-24 px-sm sm:px-md">
          <div className="liquid reveal mx-auto grid w-full max-w-[1152px] gap-xl overflow-hidden rounded-xl bg-gradient-to-br from-status-biru-soft via-surface/80 to-mist p-lg shadow-card sm:p-xl lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div className="relative mx-auto aspect-square w-full max-w-[380px]">
              <div aria-hidden="true" className="absolute inset-[8%] rounded-full bg-surface/70 blur-2xl" />
              <Image src="/assets/biru.webp" alt="" width={480} height={480} className="relative size-full" />
            </div>
            <div className="flex flex-col gap-md">
              <h2 id="biru-title" className="font-display text-display font-semibold">
                Jalur{" "}
                <span className="inline-flex items-baseline gap-xs text-status-biru">
                  <span className="self-center">
                    <StatusIcon status="BIRU" size={28} />
                  </span>
                  BIRU
                </span>{" "}
                untuk kopi di kawasan hutan
              </h2>
              <p className="text-ink/80">
                Kebun di lahan Perhutani tidak otomatis ditolak. Kawit memberinya status BIRU dan meminta bukti yang tepat, supaya kopi
                agroforestri yang sah tetap bisa masuk lot Eropa.
              </p>
              <ul className="flex flex-col gap-sm">
                {BIRU_EVIDENCE.map((item) => (
                  <li key={item} className="glass flex items-start gap-sm rounded-md p-sm">
                    <span className="mt-[2px] flex size-6 shrink-0 items-center justify-center rounded-full bg-status-biru text-on-primary">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section aria-label="Untuk petani dan eksportir" className="mx-auto w-full max-w-[1120px] px-md py-2xl">
          <div className="card reveal grid overflow-hidden md:grid-cols-2">
            {[
              {
                title: "Petani tetap memegang datanya",
                text: "Tampilan petani selalu gratis: status kebun dalam satu kalimat, kirim foto dari kebun, dan izin data per eksportir yang bisa dicabut kapan saja. Halaman untuk pembeli tidak pernah menampilkan nama petani atau titik kebun.",
                image: "/assets/consent.webp",
              },
              {
                title: "Eksportir membayar saat dossier dibuat",
                text: "Pemetaan dan cek kebun gratis. Biaya hanya saat dossier lot Eropa dibuat, dan bisa diteruskan ke pembeli sebagai biaya ketertelusuran. Harga masih hipotesis untuk diuji setelah lomba.",
                image: "/assets/dossier-fee.webp",
              },
            ].map((b, i) => (
              <article key={b.title} className={`flex flex-col gap-md p-lg sm:p-xl ${i === 1 ? "border-border max-md:border-t md:border-l" : ""}`}>
                <Image src={b.image} alt="" width={160} height={160} className="size-40 -mt-sm -ml-sm" />
                <h2 className="font-display text-h1 font-semibold">{b.title}</h2>
                <p className="max-w-[48ch] text-muted">{b.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="demo" aria-labelledby="demo-title" className="scroll-mt-24 px-sm pb-2xl sm:px-md">
          <div className="relative isolate mx-auto grid w-full max-w-[1152px] gap-xl overflow-hidden rounded-xl p-lg sm:p-xl lg:grid-cols-2 lg:items-center">
            <Image src="/assets/hero-landscape-sm.webp" alt="" fill sizes="(min-width: 1152px) 1152px, 100vw" className="-z-20 object-cover object-bottom" />
            <div className="liquid glass-strong reveal flex flex-col gap-md rounded-lg p-lg">
              <h2 id="demo-title" className="font-display text-display font-semibold">
                Coba alur lengkapnya dalam tiga menit.
              </h2>
              <p className="max-w-[44ch] text-ink/80">
                Satu ketukan, tanpa daftar. Masuk sebagai eksportir untuk mereview kebun dan membuat dossier, sebagai petani untuk
                mengirim bukti, atau buka halaman pembeli dari QR karung.
              </p>
            </div>
            <div className="reveal">
              <DemoButtons />
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1120px] flex-col gap-md px-md pb-xl text-small text-muted">
        <div className="flex flex-wrap items-center justify-between gap-md border-t border-border pt-lg">
          <Logo />
          <p className="italic">Unggal siki aya kawitna. Kawit, Techcomfest 2027.</p>
        </div>
        <p>
          Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.{" "}
          <Link href="/metodologi" className="font-semibold text-primary underline">
            Metodologi dan batasan data
          </Link>
        </p>
        <ul className="flex flex-col gap-xs">
          {Object.entries(SOURCES).map(([id, s]) => (
            <li key={id} id={`sumber-${id}`}>
              {id}:{" "}
              <a href={s.href} className="underline" rel="noopener" target="_blank">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
