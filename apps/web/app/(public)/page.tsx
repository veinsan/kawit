import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { KawitSplash } from "@/components/kawit-splash";
import { KawungDivider, KawungMark } from "@/components/kawung-ornament";
import { PrianganAudio } from "@/components/priangan-audio";
import { Logo } from "@/components/logo";
import { StatusBadge, StatusIcon, type PlotStatus } from "@/components/status-badge";
import { pageMetadata } from "@/lib/site";
import { Jelajah } from "./jelajah";
import { DemoButtons } from "./masuk/sign-in-forms";
import { buttonClass } from "@/lib/ui";

export const metadata: Metadata = pageMetadata(
  "Kawit · Bukti kebun bebas deforestasi untuk lot kopi Eropa",
  "Kawit membantu eksportir kopi kecil membuktikan setiap kebun di balik lot Eropa bebas deforestasi, termasuk kopi naungan di lahan Perhutani.",
);

// Every figure carries its source ID from docs/BUSINESS.md; the links are in the footer.
const FACTS = [
  { value: "30 Des 2026", text: "EUDR berlaku untuk importir besar dan menengah di Uni Eropa.", source: "S1" },
  { value: "US$747 jt", text: "Nilai ekspor kopi Indonesia ke Uni Eropa pada 2025.", source: "S8" },
  { value: "23%", text: "Kebun kopi Perhutani di Jawa yang berada di kawasan hutan.", source: "S7" },
  { value: "18%", text: "Area yang ditandai hutan oleh peta JRC GFC2020 tetapi ternyata bukan hutan. Dokumentasinya mengakui kopi naungan ikut terbaca hutan.", source: "S5" },
];

const STEPS = [
  { title: "Petakan kebun", text: "Impor dari spreadsheet atau gambar di peta. Kebun sampai 4 ha cukup satu titik, kebun yang lebih luas digambar batasnya.", image: "/assets/step-map.webp" },
  { title: "Cek satelit", text: "Setiap kebun dicocokkan dengan peta hutan 2020, hilangnya tutupan pohon 2021 sampai 2025, dan kawasan hutan negara, dalam kurang dari satu detik.", image: "/assets/step-satellite.webp" },
  { title: "Review dengan bukti", text: "Kebun yang ditandai diminta bukti ke petani lewat aplikasi dan WhatsApp. Reviewer memutuskan, dan setiap keputusan tercatat.", image: "/assets/step-evidence.webp" },
  { title: "Lot dan dossier", text: "Lot Eropa menolak setoran dari kebun yang belum lolos. Satu klik menyusun berkas bukti untuk importir, dalam format sistem TRACES milik Uni Eropa.", image: "/assets/step-dossier.webp" },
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

// Plain meanings for the words a judge meets on every screen.
const TERMS: { term: string; text: string; status?: true }[] = [
  { term: "EUDR", text: "Aturan Uni Eropa tentang produk bebas deforestasi (Regulasi 2023/1115). Kopi hanya boleh dijual di sana kalau kebunnya tidak membuka hutan setelah 31 Desember 2020." },
  { term: "Kopi naungan atau agroforestri", text: "Kopi yang ditanam di bawah pohon pelindung. Dari satelit tampak seperti hutan, padahal Komisi Eropa menganggapnya lahan pertanian." },
  { term: "Kawasan hutan dan LMDH", text: "Lahan hutan negara, di Jawa banyak dikelola Perhutani. Petani boleh berkebun di sana lewat kerja sama Lembaga Masyarakat Desa Hutan (LMDH) atau izin perhutanan sosial." },
  { term: "Status kebun", text: "Hasil cek satelit, selalu dalam empat warna. Semua status selain HIJAU diperiksa manusia sebelum setorannya boleh masuk lot Eropa.", status: true },
  { term: "Lot", text: "Kumpulan setoran kopi yang dikirim bersama, misalnya satu kontainer. Lot Eropa hanya menerima setoran dari kebun yang sudah lolos." },
  { term: "Dossier dan TRACES", text: "Dossier adalah berkas bukti satu lot untuk importir. TRACES adalah sistem Komisi Eropa tempat importir melapor; Kawit menyiapkan file kebun dalam formatnya." },
];

const STATUS_MEANING: { status: PlotStatus; text: string }[] = [
  { status: "HIJAU", text: "tidak ada tanda hutan" },
  { status: "KUNING", text: "peta membaca pohon, sering naungan" },
  { status: "MERAH", text: "tutupan pohon hilang setelah 2020" },
  { status: "BIRU", text: "di kawasan hutan negara" },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Splash and music belong to the landing only, never to the working screens. */}
      <KawitSplash />
      <PrianganAudio />
      <header className="fixed inset-x-0 top-0 z-40 px-3 pt-2.5 sm:px-4 sm:pt-4">
        <nav
          aria-label="Navigasi utama"
          className="kawung-nav mx-auto flex w-full max-w-[1120px] items-center justify-between gap-2 rounded-full border border-accent-gold/40 bg-accent-950/90 py-1.5 pr-1.5 pl-4 text-text-white backdrop-blur-xl sm:gap-4 sm:pl-5"
        >
          <Link href="/" aria-label="Kawit, beranda">
            <Logo tone="dark" />
          </Link>
          <div className="flex items-center gap-1">
            <KawungMark size={14} className="mr-1 hidden opacity-75 md:inline-block" />
            <a
              href="#cara-kerja"
              className="hidden rounded-full px-3.5 py-2 text-body-medium text-text-white/80 outline-none transition-[background-color,color] duration-150 hover:bg-white/12 hover:text-text-white focus-visible:ring-2 focus-visible:ring-accent-gold md:inline-flex"
            >
              Cara kerja
            </a>
            <a
              href="#biru"
              className="hidden rounded-full px-3.5 py-2 text-body-medium text-text-white/80 outline-none transition-[background-color,color] duration-150 hover:bg-white/12 hover:text-text-white focus-visible:ring-2 focus-visible:ring-accent-gold md:inline-flex"
            >
              Jalur BIRU
            </a>
            <a
              href="#istilah"
              className="hidden rounded-full px-3.5 py-2 text-body-medium text-text-white/80 outline-none transition-[background-color,color] duration-150 hover:bg-white/12 hover:text-text-white focus-visible:ring-2 focus-visible:ring-accent-gold md:inline-flex"
            >
              Istilah
            </a>
            <Link
              href="/metodologi"
              className="hidden rounded-full px-3.5 py-2 text-body-medium text-text-white/80 outline-none transition-[background-color,color] duration-150 hover:bg-white/12 hover:text-text-white focus-visible:ring-2 focus-visible:ring-accent-gold sm:inline-flex"
            >
              Metodologi
            </Link>
            <Link href="/masuk" className={buttonClass("secondary", "medium", "rounded-full px-5 font-semibold text-accent-900")}>
              Masuk
            </Link>
            <details className="relative md:hidden">
              <summary
                aria-label="Buka menu navigasi"
                className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-white/15 bg-white/10 text-text-white outline-none transition-colors duration-150 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-accent-gold [&::-webkit-details-marker]:hidden"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </summary>
              <div className="absolute right-0 mt-2.5 flex w-52 flex-col gap-1 rounded-2xl border border-accent-gold/45 bg-accent-950/95 p-2 text-text-white shadow-[0_20px_48px_-14px_rgba(4,20,15,0.75)] backdrop-blur-xl">
                <a
                  href="#cara-kerja"
                  className="flex min-h-11 items-center rounded-xl px-3.5 text-body-medium text-text-white/90 transition-colors hover:bg-white/12 hover:text-text-white"
                >
                  Cara kerja
                </a>
                <a
                  href="#biru"
                  className="flex min-h-11 items-center rounded-xl px-3.5 text-body-medium text-text-white/90 transition-colors hover:bg-white/12 hover:text-text-white"
                >
                  Jalur BIRU
                </a>
                <a
                  href="#istilah"
                  className="flex min-h-11 items-center rounded-xl px-3.5 text-body-medium text-text-white/90 transition-colors hover:bg-white/12 hover:text-text-white"
                >
                  Istilah
                </a>
                <Link
                  href="/metodologi"
                  className="flex min-h-11 items-center rounded-xl px-3.5 text-body-medium text-text-white/90 transition-colors hover:bg-white/12 hover:text-text-white"
                >
                  Metodologi
                </Link>
              </div>
            </details>
          </div>
        </nav>
      </header>

      <main id="konten-utama" className="flex flex-col">
        <Jelajah />

        <section aria-labelledby="mengapa" className="relative px-4 sm:px-6">
          <div className="mx-auto grid w-full max-w-[1120px] gap-8 py-12 sm:gap-10 sm:py-18 lg:grid-cols-[2fr_3fr] lg:items-start">
            <div data-parallax="-16" className="reveal flex flex-col gap-4">
              <h2 id="mengapa" className="text-display-4-semibold">
                Peta hutan global tidak bisa membedakan kopi naungan dari hutan.
              </h2>
              <p className="text-text-secondary">
                Banyak kopi Jawa tumbuh di bawah pohon pelindung, sebagian di lahan hutan negara. Dari satelit, kebun seperti ini tampak seperti
                hutan, padahal Komisi Eropa menganggap agroforestri sebagai lahan pertanian. Tanpa alur bukti, eksportir kecil tidak bisa memisahkan
                alarm palsu dari pembukaan hutan sungguhan, dan berisiko mencoret petani yang sah dari lot Eropa.
              </p>
            </div>
            <dl data-parallax="18" className="card kawung-pattern reveal grid grid-cols-1 overflow-hidden sm:grid-cols-2">
              {FACTS.map((f, i) => (
                <div
                  key={f.value}
                  className={`flex flex-col gap-1.5 bg-background-primary-default/85 p-6 transition-colors duration-200 hover:bg-accent-50/55 ${i % 2 === 1 ? "sm:border-l" : ""} ${i > 1 ? "border-t" : i === 1 ? "max-sm:border-t" : ""} border-separator-border`}
                >
                  <dt className="text-title-1-semibold tabular-nums text-accent-700">{f.value}</dt>
                  <dd className="text-body-2-regular text-text-secondary">
                    {f.text}{" "}
                    <a href={`#sumber-${f.source}`} className="font-semibold text-accent-700 underline">
                      {f.source}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="cara-kerja" aria-labelledby="cara-kerja-title" className="scroll-mt-24 px-4 sm:px-6">
          <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 pb-12 sm:gap-10 sm:pb-18">
            <h2 id="cara-kerja-title" data-parallax="-14" className="reveal max-w-[22ch] text-display-4-semibold">
              Dari titik kebun sampai dossier lot, dalam satu alur.
            </h2>
            <ol className="relative grid gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4 lg:gap-6">
              {/* The track joining the steps on wide screens. */}
              <span aria-hidden="true" className="absolute top-[88px] right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-transparent via-accent-gold/55 to-transparent lg:block" />
              {STEPS.map((step, i) => (
                <li key={step.title} data-parallax={String(10 + i * 7)} className="group reveal relative flex flex-col gap-2.5">
                  <div className="liquid glass relative flex size-[144px] items-center justify-center rounded-full border border-border transition-[transform,border-color,box-shadow] duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-1.5 group-hover:border-accent-gold/55 group-hover:shadow-[0_18px_36px_-18px_rgba(15,59,46,0.28)] sm:size-[176px]">
                    <Image src={step.image} alt="" width={150} height={150} className="size-[122px] rounded-full transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:scale-[1.04] sm:size-[150px]" />
                    <span aria-hidden="true" className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full border border-accent-gold/55 bg-accent-700 text-body-2-semibold text-text-white tabular-nums shadow-xs">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="text-title-3-semibold">{step.title}</h3>
                  <p className="text-body-2-regular text-text-secondary">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="biru" aria-labelledby="biru-title" className="scroll-mt-24 px-4 sm:px-6">
          <div className="relative isolate mx-auto grid w-full max-w-[1120px] gap-8 overflow-hidden rounded-3xl border border-accent-gold/30 bg-gradient-to-br from-[#0A2540] via-[#123A63] to-[#1A4E82] p-5 text-text-white shadow-[0_28px_70px_-28px_rgba(10,37,64,0.55)] sm:gap-10 sm:p-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-center lg:gap-12 lg:p-12">
            {/* Crisp vector topographic contours & warm Kawung-gold wash matching #demo */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1120 560"
              fill="none"
              preserveAspectRatio="xMidYMid slice"
              data-parallax="24"
              className="pointer-events-none absolute -inset-6 -z-10 size-[calc(100%+48px)] opacity-35"
            >
              <defs>
                <radialGradient id="biru-glow" cx="24%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#5CA4EA" stopOpacity="0.4" />
                  <stop offset="60%" stopColor="#1F5FAD" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#0A2540" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="biru-gold" cx="90%" cy="15%" r="45%">
                  <stop offset="0%" stopColor="#B8892B" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#B8892B" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="1120" height="560" fill="url(#biru-glow)" />
              <rect width="1120" height="560" fill="url(#biru-gold)" />
              <path d="M-40 420C150 330 310 380 510 310C710 240 870 285 1160 170" stroke="#93C5FD" strokeWidth="1" opacity="0.34" />
              <path d="M-40 465C170 380 340 420 540 350C740 280 900 320 1160 215" stroke="#93C5FD" strokeWidth="1" opacity="0.24" />
              <path d="M-40 505C190 425 360 455 565 390C765 325 920 355 1160 265" stroke="#B8892B" strokeWidth="1" opacity="0.28" />
            </svg>

            {/* Subtle Sundanese aksara watermark */}
            <span
              aria-hidden="true"
              data-parallax="-20"
              className="pointer-events-none absolute -top-6 right-8 -z-10 font-[family-name:var(--font-aksara)] text-[130px] leading-none text-accent-gold/[0.08] select-none sm:text-[170px]"
            >
              ᮘᮤᮛᮥ
            </span>

            <div data-parallax="26" className="relative mx-auto aspect-square w-full max-w-[240px] sm:max-w-[340px] lg:max-w-[380px]">
              <div aria-hidden="true" className="absolute inset-[10%] rounded-full bg-white/18 blur-3xl" />
              <Image src="/assets/biru.webp" alt="" width={480} height={480} className="relative size-full drop-shadow-[0_24px_38px_rgba(4,16,32,0.45)]" />
            </div>

            <div data-parallax="-12" className="flex flex-col gap-5">
              <h2 id="biru-title" className="text-display-4-semibold text-text-white md:text-display-3-semibold">
                Jalur{" "}
                <span className="inline-flex items-baseline gap-1.5 rounded-xl border border-white/20 bg-white/12 px-2.5 py-0.5 text-status-biru-soft backdrop-blur-sm">
                  <span className="self-center">
                    <StatusIcon status="BIRU" size={26} />
                  </span>
                  BIRU
                </span>{" "}
                untuk kopi di kawasan hutan
              </h2>
              <p className="max-w-[52ch] text-headline-regular text-text-white/78">
                Kebun di lahan Perhutani tidak otomatis ditolak. Kawit memberinya status BIRU dan meminta bukti yang tepat, supaya kopi
                agroforestri yang sah tetap bisa masuk lot Eropa.
              </p>
              <ul className="flex flex-col gap-2.5">
                {BIRU_EVIDENCE.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl border border-white/14 bg-white/[0.08] px-4 py-3 text-text-white/92 backdrop-blur-md transition-[transform,background-color,border-color] duration-250 ease-[var(--ease-out-expo)] hover:translate-x-1 hover:border-accent-gold/60 hover:bg-white/[0.14]"
                  >
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-gold/25 text-accent-gold ring-1 ring-accent-gold/55">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

        <section aria-label="Untuk petani dan eksportir" className="px-4 py-12 sm:px-6 sm:py-18">
          <div className="card kawung-pattern reveal mx-auto grid w-full max-w-[1120px] overflow-hidden md:grid-cols-2">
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
              <article
                key={b.title}
                className={`group flex flex-col gap-4 bg-background-primary-default/85 p-7 transition-colors duration-250 hover:bg-background-primary-default sm:p-10 ${i === 1 ? "border-separator-border max-md:border-t md:border-l" : ""}`}
              >
                <Image
                  src={b.image}
                  alt=""
                  width={160}
                  height={160}
                  data-parallax={i === 0 ? "18" : "24"}
                  className="size-40 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-1.5 group-hover:scale-[1.03]"
                />
                <h2 className="text-title-1-semibold">{b.title}</h2>
                <p className="max-w-[48ch] text-text-secondary">{b.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="istilah" aria-labelledby="istilah-title" className="scroll-mt-24 px-4 pb-12 sm:px-6 sm:pb-18">
          <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6">
            <h2 id="istilah-title" className="reveal text-display-4-semibold">
              Istilah yang akan kamu temui
            </h2>
            <dl className="reveal grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TERMS.map((t) => (
                <div key={t.term} className="card flex flex-col gap-2 p-5">
                  <dt className="text-title-3-semibold">{t.term}</dt>
                  <dd className="text-body-2-regular text-text-secondary">{t.text}</dd>
                  {t.status && (
                    <dd>
                      <ul className="flex flex-col gap-1.5 text-body-2-regular">
                        {STATUS_MEANING.map((m) => (
                          <li key={m.status} className="flex items-center gap-2">
                            <StatusBadge status={m.status} /> {m.text}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="demo" aria-labelledby="demo-title" className="scroll-mt-24 px-4 pb-12 sm:px-6 sm:pb-18">
          <div className="relative isolate mx-auto grid w-full max-w-[1120px] gap-8 overflow-hidden rounded-3xl border border-accent-gold/30 bg-gradient-to-br from-accent-900 via-accent-800 to-accent-700 p-5 text-text-white shadow-[0_28px_70px_-28px_rgba(4,20,15,0.55)] sm:gap-10 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:p-12">
            {/* Crisp vector highland topographic contours & warm sunlight wash (razor-sharp at any DPI) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1120 520"
              fill="none"
              preserveAspectRatio="xMidYMid slice"
              data-parallax="26"
              className="pointer-events-none absolute -inset-6 -z-10 size-[calc(100%+48px)] opacity-35"
            >
              <defs>
                <radialGradient id="demo-glow" cx="18%" cy="15%" r="65%">
                  <stop offset="0%" stopColor="#3F8F6C" stopOpacity="0.45" />
                  <stop offset="55%" stopColor="#1F5E49" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#04140F" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="demo-gold" cx="88%" cy="85%" r="48%">
                  <stop offset="0%" stopColor="#B8892B" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#B8892B" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="1120" height="520" fill="url(#demo-glow)" />
              <rect width="1120" height="520" fill="url(#demo-gold)" />
              <path d="M-40 390C140 310 280 350 470 290C660 230 820 265 1160 155" stroke="#8FB5A0" strokeWidth="1" opacity="0.38" />
              <path d="M-40 430C160 350 310 385 500 325C690 265 860 300 1160 195" stroke="#8FB5A0" strokeWidth="1" opacity="0.28" />
              <path d="M-40 470C180 395 340 420 530 360C720 300 890 335 1160 240" stroke="#B8892B" strokeWidth="1" opacity="0.26" />
              <path d="M-40 345C120 270 260 305 445 250C630 195 790 225 1160 115" stroke="#8FB5A0" strokeWidth="0.9" opacity="0.2" />
            </svg>

            {/* Subtle Sundanese aksara watermark drifting in background parallax */}
            <span
              aria-hidden="true"
              data-parallax="-22"
              className="pointer-events-none absolute -bottom-8 left-6 -z-10 font-[family-name:var(--font-aksara)] text-[140px] leading-none text-accent-gold/[0.08] select-none sm:text-[180px]"
            >
              ᮊᮝᮤᮒ᮪
            </span>

            <div data-parallax="-12" className="reveal flex flex-col gap-5">
              <h2 id="demo-title" className="text-display-4-semibold text-text-white md:text-display-3-semibold">
                Coba alur lengkapnya dalam tiga menit.
              </h2>
              <p className="max-w-[46ch] text-headline-regular text-text-white/75">
                Satu ketukan, tanpa daftar. Masuk sebagai eksportir untuk mereview kebun dan membuat dossier, sebagai petani untuk
                mengirim bukti, atau buka halaman pembeli dari QR karung.
              </p>
              <ul className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/12 pt-4 text-body-2-regular text-text-white/70">
                <li className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-1.5 rotate-45 rounded-[1px] bg-accent-gold" />
                  Tanpa email &amp; kata sandi
                </li>
                <li className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-1.5 rotate-45 rounded-[1px] bg-accent-gold" />
                  3 sudut pandang peran
                </li>
                <li className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-1.5 rotate-45 rounded-[1px] bg-accent-gold" />
                  Data contoh siap pakai
                </li>
              </ul>
            </div>

            <div data-parallax="14" className="reveal">
              <DemoButtons tone="dark" />
            </div>
          </div>
        </section>
      </main>

      <footer className="px-4 pb-10 sm:px-6 sm:pb-12">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5 text-body-2-regular text-text-secondary">
          <KawungDivider />
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <Logo />
            <p className="flex items-center gap-2 italic">
              <span aria-hidden="true" className="font-[family-name:var(--font-aksara)] not-italic text-accent-gold/75">
                ᮊᮝᮤᮒ᮪
              </span>
              Unggal siki aya kawitna. Kawit, Techcomfest 2027.
            </p>
          </div>
          <p>
            Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.{" "}
            <Link href="/metodologi" className="font-semibold text-accent-700 underline">
              Metodologi dan batasan data
            </Link>
          </p>
          <ul className="flex flex-col gap-1">
            {Object.entries(SOURCES).map(([id, s]) => (
              <li key={id} id={`sumber-${id}`}>
                {id}:{" "}
                <a href={s.href} className="underline" rel="noopener" target="_blank">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}
