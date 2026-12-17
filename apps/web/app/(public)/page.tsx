import type { Metadata } from "next";
import Link from "next/link";
import { KawitSplash } from "@/components/kawit-splash";
import { KawungDivider } from "@/components/kawung-ornament";
import { PrianganAudio } from "@/components/priangan-audio";
import { Logo } from "@/components/logo";
import { DotFingerprintLog, DotImage } from "@/components/dot-art";
import { DotNumber } from "@/components/dot-number";
import { ExportGlobe } from "@/components/export-globe";
import { Magnetic } from "@/components/magnetic";
import { SatelliteTerrain } from "@/components/satellite-terrain";
import { StatusBadge } from "@/components/status-badge";
import { pageMetadata } from "@/lib/site";
import { ArrowRightIcon } from "@/components/icons";
import { HeroStage } from "./hero-scene";
import { Istilah } from "./istilah";
import { KawasanHutan } from "./kawasan-hutan";
import { LandingMotion } from "./landing-motion";
import { Langkah } from "./langkah";
import { DemoButtons, TryExporterButton } from "./masuk/sign-in-forms";

export const metadata: Metadata = pageMetadata(
  "Kawit | Bukti kebun bebas deforestasi untuk lot kopi Eropa",
  "Kawit membantu eksportir kopi kecil membuktikan bahwa setiap kebun di balik lot Eropa bebas deforestasi, termasuk kopi naungan di lahan Perhutani.",
);

// Every figure carries its source ID from docs/BUSINESS.md; the links are in the footer.
// The executive summary in figures; every one carries its source ID from docs/BUSINESS.md.
const FIGURES = [
  { value: 13.5, decimals: 1, prefix: "Rp", suffix: " triliun", text: "Nilai ekspor kopi Indonesia ke Uni Eropa sepanjang 2025 (US$747 juta).", source: "S8" },
  { value: 8556, decimals: 0, prefix: "", suffix: " ton", text: "Arabika dari Kabupaten Bandung pada 2025, lebih dari dua kali daerah terbesar kedua di Jawa Barat.", source: "S12" },
  { value: 126.68, decimals: 2, prefix: "", suffix: " ribu ton", text: "Kopi Indonesia yang dikirim ke Belgia, Jerman, dan Italia pada 2025.", source: "S9" },
  { value: 1, decimals: 0, prefix: "<", suffix: "%", text: "Petani kecil independen yang sudah memenuhi syarat ketertelusuran dan legalitas EUDR.", source: "S10" },
];

// Who Kawit is for: the three people on the chain, each drawn in dots from the role illustrations.
const ROLES = [
  {
    name: "Eksportir",
    image: "/assets/role-exporter.webp",
    text: "Memetakan kebun pemasok, meninjau hasil cek satelit, lalu menyusun lot Eropa dan dossier untuk importir.",
  },
  {
    name: "Petani",
    image: "/assets/role-farmer.webp",
    text: "Melihat status kebunnya dari HP, mengirim foto bukti saat diminta, dan memberi atau mencabut izin berbagi data.",
  },
  {
    name: "Pembeli di Eropa",
    image: "/assets/role-buyer.webp",
    text: "Memindai QR di karung untuk melihat desa asal, jumlah kebun, dan status verifikasi, tanpa nama petani atau titik kebun.",
  },
];

const FACTS = [
  { value: "30 Des 2026", text: "EUDR mulai berlaku untuk importir besar dan menengah di Uni Eropa.", source: "S1" },
  { value: "23%", text: "Porsi kebun kopi Perhutani di Jawa yang berada di kawasan hutan.", source: "S7" },
  { value: "18%", text: "Area yang ditandai hutan oleh peta JRC GFC2020, padahal bukan hutan. Dokumentasi peta itu sendiri menyebut kopi naungan ikut terbaca sebagai hutan.", source: "S5" },
];

// Card grounds for the fact row: one brand field, one deep field, then quiet paper cards.
const FACT_TONE = [
  "bg-accent-700 text-text-white",
  "bg-accent-950 text-text-white",
  "bg-background-primary-default text-text-primary",
  "bg-background-primary-default text-text-primary",
];

const SOURCES: Record<string, { label: string; href: string }> = {
  S1: { label: "Regulasi (EU) 2025/2650", href: "https://eur-lex.europa.eu/eli/reg/2025/2650/oj" },
  S5: { label: "JRC, akurasi GFC2020; dokumentasi GFC2020", href: "https://publications.jrc.ec.europa.eu/repository/handle/JRC141231" },
  S6: { label: "EU Green Forum, EUDR myth buster (agroforestri bukan hutan)", href: "https://green-forum.ec.europa.eu/deforestation-regulation-implementation/eudr-myth-buster_pt" },
  S7: { label: "Bisnis.com, kopi Perhutani di kawasan hutan", href: "https://ekonomi.bisnis.com/read/20250703/12/1890199/ri-minta-uni-eropa-kecualikan-kopi-dan-kakao-dari-eudr-ini-alasannya" },
  S8: { label: "Kontan, ekspor komoditas EUDR 2025", href: "https://industri.kontan.co.id/news/jelang-penerapan-eudr-traaceability-sawit-pekebun-swadaya-jadi-kendala" },
  S9: { label: "GoodStats, volume ekspor kopi Indonesia 2025", href: "https://goodstats.id/article/volume-ekspor-kopi-indonesia-2025-tembus-508-juta-ton-jadi-yang-tertinggi-dalam-1-dekade-terakhir-Wlef4" },
  S10: { label: "ERIA TradePAG, kesiapan EUDR petani kecil (2026)", href: "https://www.eria.org/uploads/1781508057-policy-brief-tradepag-navigating-the-european-union-deforestation-regulation-eudr-challenges-and-opportunities-for-indonesias-trade-bah" },
  S11: { label: "JawaPos, 43.143 ha kopi Perhutani dan 75.872 petani hutan", href: "https://www.jawapos.com/ekonomi/2606030077/perhutani-perkuat-bisnis-kopi-berbasis-kelestarian-hutan-libatkan-puluhan-ribu-petani" },
  S12: { label: "GoodStats, daerah penghasil arabika terbesar di Jawa Barat 2025", href: "https://goodstats.id/article/10-daerah-penghasil-kopi-arabika-terbesar-di-jawa-barat-V56X1" },
  S14: { label: "IISD & IIED, kesiapan dan kepemilikan data petani kecil EUDR (2026)", href: "https://www.iisd.org/publications/report/smallholders-european-union-deforestation-regulation" },
  S15: { label: "Kontan, eksportir kopi meneruskan biaya ketertelusuran ke pembeli", href: "https://industri.kontan.co.id/news/aturan-eudr-berlaku-akhir-2027-eksportir-kopi-ri-bakal-kenakan-biaya-ke-pembeli" },
  S28: { label: "StoneX, premi kopi patuh EUDR di Vietnam (~US$50/ton)", href: "https://www.stonex.com/en/insights/eudr-compliance-begins-to-command-a-premium-in-vietnam-s-coffee-market/" },
};

// Minimalist ecosystem and standard marks referenced by Kawit's checks and dossier output.
const ECOSYSTEM_STANDARDS = [
  { name: "Regulation (EU) 2023/1115", role: "Standar kepatuhan EUDR", mark: "eu" as const },
  { name: "TRACES NT", role: "Ekspor GeoJSON resmi", mark: "traces" as const },
  { name: "JRC GFC2020", role: "Peta tutupan hutan 2020", mark: "jrc" as const },
  { name: "Copernicus Sentinel-2", role: "Citra satelit bebas awan", mark: "sentinel" as const },
  { name: "Perhutani / LMDH", role: "Jalur bukti agroforestri", mark: "forest" as const },
];

function StandardEmblem({ mark }: { mark: (typeof ECOSYSTEM_STANDARDS)[number]["mark"] }) {
  if (mark === "eu") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" strokeDasharray="2 2.4" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  if (mark === "traces") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M5 7h14M5 12h10M5 17h7" strokeLinecap="round" />
        <circle cx="17.5" cy="15.5" r="3" />
      </svg>
    );
  }
  if (mark === "jrc") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M4 17l4.5-6 4 3.5L17 8l3 4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      </svg>
    );
  }
  if (mark === "sentinel") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="2.5" />
        <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)" />
        <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(30 12 12)" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 4v16M12 8c-3.5 0-6 2-6 5h12c0-3-2.5-5-6-5Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Named in the hero strip; every one is used by the checks or the dossier (docs/ARCHITECTURE.md).
const DATA_SOURCES = ["JRC Global Forest Cover 2020", "UMD Global Forest Change", "Sentinel-2 cloudless", "Regulation (EU) 2023/1115", "GeoJSON untuk TRACES"];

// Lit word by word over the sky after the hero; strong parts carry the weight.
const PROMISE = [
  { text: "Mulai 30 Desember 2026, Eropa hanya membeli kopi dari kebun yang terbukti tidak membuka hutan." },
  { text: "Kawit membantu" },
  { text: "eksportir kopi kecil", strong: true },
  { text: "membuktikan" },
  { text: "setiap kebun pemasoknya,", strong: true },
  { text: "termasuk" },
  { text: "kopi naungan di lahan Perhutani.", strong: true },
];

const NAV = [
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#biru", label: "Kawasan hutan" },
  { href: "#istilah", label: "Istilah" },
  { href: "/metodologi", label: "Metodologi" },
];

const navLink =
  "rounded-full px-3.5 py-2 text-body-medium text-text-white/85 outline-none transition-colors duration-150 hover:bg-white/12 hover:text-text-white focus-visible:ring-2 focus-visible:ring-accent-gold";

// White pill with a dark arrow tile: the one action style on dark and photographic grounds.
const pillAction =
  "group inline-flex h-12 items-center gap-3 rounded-[14px] bg-background-primary-default py-1.5 pr-1.5 pl-5 text-body-semibold text-text-primary shadow-md outline-none transition-[background-color,transform] duration-150 hover:bg-accent-50 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-accent-gold disabled:opacity-70";

function ArrowTile() {
  return (
    <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-[10px] bg-accent-950 text-text-white">
      <span className="-rotate-45 transition-transform duration-200 group-hover:translate-x-0.5">
        <ArrowRightIcon size={16} />
      </span>
    </span>
  );
}

export default function Home() {
  return (
    // The evergreen ground frames the page; the paper sheet rises over it and the footer returns to it.
    <div className="landing flex flex-1 flex-col bg-accent-800">
      <LandingMotion />
      {/* Splash and music belong to the landing only, never to the working screens. */}
      <KawitSplash />
      <header className="absolute inset-x-0 top-0 z-40 px-4 pt-4 sm:px-8 sm:pt-5">
        <nav aria-label="Navigasi utama" className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-3 text-text-white">
          <Link href="/" aria-label="Kawit, beranda" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent-gold">
            <Logo tone="dark" />
          </Link>
          <div className="flex items-center gap-1">
            {NAV.map((n) =>
              n.href.startsWith("/") ? (
                <Link key={n.href} href={n.href} className={`hidden md:inline-flex ${navLink}`}>
                  {n.label}
                </Link>
              ) : (
                <a key={n.href} href={n.href} className={`hidden md:inline-flex ${navLink}`}>
                  {n.label}
                </a>
              ),
            )}
            <span className="mx-1 hidden h-5 w-px bg-white/25 md:block" aria-hidden="true" />
            <PrianganAudio />
            <Magnetic strength={0.25} className="ml-1">
            <Link href="/masuk" className="inline-flex h-10 items-center rounded-full bg-background-primary-default px-5 text-body-semibold text-text-primary outline-none transition-colors duration-150 hover:bg-accent-50 focus-visible:ring-2 focus-visible:ring-accent-gold">
              Masuk
            </Link>
            </Magnetic>
            <details className="relative md:hidden">
              <summary
                aria-label="Buka menu navigasi"
                className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full border border-white/20 bg-white/10 text-text-white outline-none transition-colors duration-150 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-accent-gold [&::-webkit-details-marker]:hidden"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </summary>
              <div className="absolute right-0 mt-2.5 flex w-52 flex-col gap-1 rounded-2xl bg-accent-950/95 p-2 text-text-white shadow-[0_20px_48px_-14px_rgba(4,20,15,0.75)] backdrop-blur-xl">
                {NAV.map((n) => (
                  <a key={n.href} href={n.href} className="flex min-h-11 items-center rounded-xl px-3.5 text-body-medium text-text-white/90 transition-colors hover:bg-white/12 hover:text-text-white">
                    {n.label}
                  </a>
                ))}
              </div>
            </details>
          </div>
        </nav>
      </header>

      <main id="konten-utama" className="flex flex-col">
        {/* One highland photograph stays pinned behind the hero and the promise until the paper sheet slides over it. */}
        <div className="relative isolate">
          <HeroStage promise={PROMISE} />

        {/* Hero: the highland itself, with the line centred in its sky and the data Kawit checks against along its foot. */}
        <section
          aria-labelledby="hero-title"
          className="relative flex min-h-[680px] flex-col px-4 [filter:blur(calc(var(--fly,0)*40px))] [opacity:calc(1-var(--fly,0)*6)] sm:px-6 lg:h-[100dvh]"
        >
          <div className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col items-center justify-center pt-24 pb-[16vh] text-center">
            {/* Larger than the display-1 step on purpose: the hero line is the page's one oversized word. */}
            <h1
              id="hero-title"
              className="animate-rise text-balance text-display-3-regular text-text-white md:text-display-1-regular lg:text-[4.5rem] lg:leading-[1.08] lg:tracking-[-0.02em]"
            >
              Setiap biji kopi punya asal-usulnya.
            </h1>
            <p className="animate-rise mt-6 max-w-[58ch] text-balance text-body-regular text-text-white/90 sm:text-headline-regular [--i:1]">
              Kawit memetakan kebun pemasok, mengeceknya dengan citra satelit, dan menyiapkan dossier EUDR untuk eksportir kopi kecil di
              Kabupaten Bandung.
            </p>
            <div className="animate-rise mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 [--i:2]">
              <Magnetic>
                <TryExporterButton className={pillAction}>
                  Coba sebagai eksportir <ArrowTile />
                </TryExporterButton>
              </Magnetic>
              <Magnetic strength={0.25}>
              <a
                href="#cara-kerja"
                className="inline-flex h-12 items-center gap-2 rounded-lg px-1 text-body-medium text-text-white outline-none transition-opacity duration-150 hover:opacity-80 focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                Lihat cara kerja
                <span aria-hidden="true" className="rotate-90">
                  <ArrowRightIcon size={16} />
                </span>
              </a>
              </Magnetic>
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-[1320px] flex-col items-center gap-5 pb-8">
            <p className="text-center text-body-2-regular text-text-white/85">Dicek dengan data dan standar yang dipakai Uni Eropa</p>
            <div className="w-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
              <ul className="flex w-max [animation:marquee_38s_linear_infinite] motion-reduce:animate-none">
                {[...DATA_SOURCES, ...DATA_SOURCES].map((d, i) => (
                  <li key={`${d}-${i}`} aria-hidden={i >= DATA_SOURCES.length || undefined} className="shrink-0 pr-14 text-title-3-semibold whitespace-nowrap text-text-white/80">
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Scroll room for the flight and the promise, which the pinned stage draws; the sheet then covers it. */}
        <section id="janji" aria-label="Apa yang dilakukan Kawit" className="h-[180vh]">
          <p className="sr-only">{PROMISE.map((p) => p.text).join(" ")}</p>
        </section>

        {/* The paper sheet: everything a visitor reads and tries sits on it, sliding up over the pinned photo. */}
        <div className="relative z-10 mx-2 rounded-[24px] bg-background px-4 sm:mx-4 sm:rounded-[32px] sm:px-8 lg:px-14">
          <div className="mx-auto w-full max-w-[1200px]">
            {/* What Kawit is for, before how it works: the three people who use it. */}
            <section id="untuk-siapa" aria-labelledby="untuk-siapa-title" className="scroll-mt-8 pt-20 sm:pt-28">
              <div className="grid gap-6 lg:grid-cols-[6fr_5fr] lg:items-end lg:gap-16">
                <h2 id="untuk-siapa-title" data-split className="max-w-[18ch] text-balance text-display-4-regular text-text-primary md:text-display-2-regular">
                  Satu sistem untuk tiga orang di rantai kopi.
                </h2>
                <p className="max-w-[50ch] text-body-regular text-text-secondary sm:text-headline-regular">
                  Kawit membantu eksportir kopi kecil membuktikan ke pembeli di Eropa bahwa setiap kebun pemasoknya bebas deforestasi.
                  Petani ikut memegang datanya, dan pembeli bisa memeriksa asal kopinya sendiri.
                </p>
              </div>
              <ul data-reveal className="mt-12 grid gap-3 md:grid-cols-3">
                {ROLES.map((role) => (
                  <li key={role.name} className="flex flex-col gap-4 rounded-[18px] bg-background-primary-default p-6 sm:p-8">
                    <DotImage src={role.image} pitch={3.5} className="aspect-square w-full max-w-[260px] self-center" />
                    <h3 className="text-title-1-semibold text-text-primary">{role.name}</h3>
                    <p className="text-body-regular text-text-secondary">{role.text}</p>
                  </li>
                ))}
              </ul>
            </section>

            <Langkah />

            {/* The deforestation line itself: a plot's trace beside a felled tree, drawn in dots. */}
            <section aria-labelledby="hutan-title" className="pt-20 sm:pt-28">
              <div className="grid items-center gap-10 lg:grid-cols-[6fr_5fr] lg:gap-16">
                <DotFingerprintLog pitch={10} size={0.24} className="aspect-[17/10] w-full" />
                <div className="flex flex-col gap-6">
                  <h2 id="hutan-title" data-split className="max-w-[18ch] text-balance text-display-4-regular text-text-primary md:text-display-2-regular">
                    Kopi dari kebun yang membuka hutan setelah 2020 tidak boleh masuk Eropa.
                  </h2>
                  <p className="max-w-[52ch] text-body-regular text-text-secondary sm:text-headline-regular">
                    EUDR memakai 31 Desember 2020 sebagai garis batas{" "}
                    <a href="#sumber-S1" className="font-semibold text-accent-700 underline underline-offset-2">
                      S1
                    </a>
                    . Kawit mencocokkan jejak setiap kebun, yaitu titik dan batasnya, dengan citra satelit sebelum dan sesudah tanggal itu.
                    Kebun yang membuka hutan tertahan di lot reguler, dan kebun yang sah tetap bisa masuk lot Eropa.
                  </p>
                </div>
              </div>
            </section>

            <section aria-labelledby="mengapa" className="py-20 sm:py-28">
              <div className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
              <div>
              <h2 id="mengapa" data-split className="max-w-[22ch] text-balance text-display-4-regular text-text-primary md:text-display-2-regular">
                Peta hutan global tidak bisa membedakan kopi naungan dari hutan.
              </h2>
              <p className="mt-6 max-w-[62ch] text-body-regular text-text-secondary sm:text-headline-regular">
                Banyak kopi di Jawa tumbuh di bawah pohon pelindung, sebagian di lahan hutan negara. Dari satelit, kebun seperti ini mirip hutan,
                padahal Komisi Eropa menggolongkan agroforestri sebagai lahan pertanian. Tanpa cara mengumpulkan bukti, eksportir kecil memilih
                aman dengan mencoret petani yang sebenarnya sah.
              </p>
              </div>
              <figure className="flex flex-col gap-3">
                <SatelliteTerrain className="relative aspect-[4/3] w-full overflow-hidden rounded-[30px] bg-accent-950" />
                <figcaption className="flex flex-col gap-3 text-body-2-regular text-text-secondary">
                  Ilustrasi: satelit menyapu medan, dan setiap kebun yang dilewati mendapat statusnya.
                  {/* Status is never colour alone: the legend gives each colour its name and icon. */}
                  <span className="flex flex-wrap gap-2">
                    {(["HIJAU", "KUNING", "BIRU", "MERAH"] as const).map((s) => (
                      <StatusBadge key={s} status={s} />
                    ))}
                  </span>
                </figcaption>
              </figure>
              </div>
              <dl data-reveal className="mt-12 grid gap-3 sm:grid-cols-3">
                {FACTS.map((f, i) => (
                  <div key={f.value} className={`flex min-h-[220px] flex-col justify-between gap-6 rounded-[18px] p-6 shadow-card ${FACT_TONE[i]}`}>
                    <dt className="text-display-4-regular tabular-nums">{f.value}</dt>
                    <dd className={`text-body-2-regular ${i < 2 ? "text-text-white/80" : "text-text-secondary"}`}>
                      {f.text}{" "}
                      <a href={`#sumber-${f.source}`} className={`font-semibold underline underline-offset-2 ${i < 2 ? "text-text-white" : "text-accent-700"}`}>
                        {f.source}
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          {/* The export route as a dotted globe: land is dots, sea is empty, one flight from Bandung to Europe. */}
          <section
            id="ekspor"
            aria-labelledby="ekspor-title"
            className="mx-auto flex w-full max-w-[1320px] scroll-mt-8 flex-col items-center overflow-hidden rounded-[30px] bg-accent-950 px-5 pt-16 text-center sm:px-12 sm:pt-24"
          >
            <h2 id="ekspor-title" data-split className="max-w-[18ch] text-balance text-display-4-regular text-text-white md:text-display-2-regular">
              Dari kebun di Bandung ke cangkir di Eropa.
            </h2>
            <p className="mt-5 max-w-[56ch] text-balance text-body-regular text-text-white/75 sm:text-headline-regular">
              Kopi Java Preanger dari Kabupaten Bandung dikirim ke importir di Uni Eropa. Kawit memastikan setiap karung berangkat bersama
              buktinya: titik kebun, hasil cek satelit, dan dossier yang dibaca importir saat lot tiba.
            </p>
            <Magnetic strength={0.25} className="mt-8">
              <Link
                href="/l/contoh"
                className="inline-flex h-12 items-center rounded-full border border-white/30 px-5 text-body-medium text-text-white outline-none transition-colors duration-150 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                Lihat halaman pembeli
              </Link>
            </Magnetic>
            {/* The globe runs past both sides and the panel's bottom edge: only its top cap is seen. */}
            <figure className="relative mt-12 -mx-5 w-[calc(100%+2.5rem)] sm:-mx-12 sm:w-[calc(100%+6rem)]">
              <ExportGlobe fromLabel="Kabupaten Bandung" toLabel="Eropa" className="relative h-[300px] w-full sm:h-[440px] lg:h-[560px]" />
              <figcaption className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-body-2-regular text-text-white/60">
                Ilustrasi rute ekspor. Titik menandai daratan.
              </figcaption>
            </figure>
          </section>

          <div className="mx-auto w-full max-w-[1200px]">
            {/* The case for Bandung in four figures; each counts up as dots, then settles into text. */}
            <section id="angka" aria-labelledby="angka-title" className="scroll-mt-8 pt-20 pb-4 sm:pt-28">
              <div className="grid gap-6 lg:grid-cols-[5fr_6fr] lg:items-end lg:gap-16">
                <h2 id="angka-title" data-split className="max-w-[16ch] text-balance text-display-4-regular text-text-primary md:text-display-2-regular">
                  Kenapa mulai dari Kabupaten Bandung.
                </h2>
                <p className="max-w-[52ch] text-body-regular text-text-secondary sm:text-headline-regular">
                  Pasar Eropanya besar, arabikanya tumbuh di sini, dan hampir semua petaninya belum siap untuk aturan yang berlaku akhir
                  Desember 2026. Banyak kebunnya ada di lahan Perhutani, kasus yang paling sering salah dibaca satelit.
                </p>
              </div>
              <dl className="mt-14 grid border-t border-separator-border sm:grid-cols-2">
                {FIGURES.map((f, i) => (
                  <div
                    key={f.source}
                    className={`flex flex-col gap-3 border-b border-separator-border py-8 sm:py-10 ${i % 2 === 0 ? "sm:pr-10" : "sm:border-l sm:pl-10"}`}
                  >
                    <dt className="order-2 max-w-[40ch] text-body-regular text-text-secondary">
                      {f.text}{" "}
                      <a href={`#sumber-${f.source}`} className="font-semibold text-accent-700 underline underline-offset-2">
                        {f.source}
                      </a>
                    </dt>
                    <dd className="order-1">
                      <DotNumber
                        value={f.value}
                        decimals={f.decimals}
                        prefix={f.prefix}
                        suffix={f.suffix}
                        className="text-display-3-semibold tabular-nums text-text-primary md:text-display-1-semibold lg:text-[4.5rem] lg:leading-[1.05]"
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <Istilah />
          </div>

          <KawasanHutan />

          <div className="mx-auto w-full max-w-[1200px]">
            <section aria-labelledby="peran-title" className="py-20 sm:py-28">
              <div className="grid gap-6 lg:grid-cols-[6fr_5fr] lg:items-end lg:gap-16">
                <h2 id="peran-title" data-split className="max-w-[18ch] text-balance text-display-4-regular text-text-primary md:text-display-2-regular">
                  Petani memegang datanya. Eksportir membayar saat dossier dibuat.
                </h2>
                <p className="max-w-[48ch] text-body-regular text-text-secondary sm:text-headline-regular">
                  Tidak ada langganan bulanan atau syarat sertifikasi. Biaya hanya muncul ketika lot Eropa benar-benar siap dikirim.
                </p>
              </div>

              <div data-reveal className="mt-12 grid gap-4 md:grid-cols-2">
                <article className="flex flex-col justify-between gap-10 rounded-[24px] bg-background-primary-default p-8 shadow-card sm:p-11">
                  <div className="flex flex-col gap-3">
                    <p className="text-display-3-semibold tabular-nums text-text-primary md:text-display-1-semibold">
                      Rp0
                    </p>
                    <h3 className="text-title-2-semibold text-text-primary">Untuk petani, selamanya gratis</h3>
                  </div>
                  <div className="flex flex-col gap-4 border-t border-separator-border pt-6">
                    <p className="max-w-[46ch] text-body-regular text-text-secondary">
                      Studi IIED mencatat hampir 30% petani kecil yang sudah dipetakan tidak memegang data geolokasinya sendiri{" "}
                      <a href="#sumber-S14" className="font-semibold text-accent-700 underline underline-offset-2">
                        S14
                      </a>
                      . Di Kawit, petani hanya memakai empat menu ringan di HP, memegang izin berbagi data per eksportir, dan bisa
                      mencabutnya kapan saja.
                    </p>
                    <p className="text-body-2-regular text-text-tertiary">
                      Halaman pembeli tidak pernah menampilkan nama petani, nomor telepon, atau titik koordinat kebun.
                    </p>
                  </div>
                </article>

                <article className="flex flex-col justify-between gap-10 rounded-[24px] bg-accent-900 p-8 text-text-white sm:p-11">
                  <div className="flex flex-col gap-3">
                    <p className="text-display-3-semibold tabular-nums text-text-white md:text-display-1-semibold">
                      Rp200<span className="text-title-2-regular text-text-white/65"> / kg</span>
                    </p>
                    <h3 className="text-title-2-semibold text-text-white">Untuk eksportir, bayar per dossier lot Eropa</h3>
                  </div>
                  <div className="flex flex-col gap-4 border-t border-white/15 pt-6">
                    <p className="max-w-[46ch] text-body-regular text-text-white/80">
                      Pemetaan kebun dan cek satelit gratis tanpa batas. Hipotesis biaya dossier Rp200/kg (minimum Rp250.000 per lot),
                      sekitar seperempat dari premi kopi patuh EUDR sebesar ~US$50/ton{" "}
                      <a href="#sumber-S28" className="font-semibold text-text-white underline underline-offset-2">
                        S28
                      </a>
                      , dan dapat diteruskan ke pembeli sebagai biaya ketertelusuran{" "}
                      <a href="#sumber-S15" className="font-semibold text-text-white underline underline-offset-2">
                        S15
                      </a>
                      .
                    </p>
                    <p className="text-body-2-regular text-text-white/60">
                      Angka biaya masih berupa hipotesis bisnis untuk diuji bersama eksportir pasca-lomba.
                    </p>
                  </div>
                </article>
              </div>

              {/* Minimalist institutional & technical standards strip */}
              <div className="mt-14 border-t border-separator-border pt-10">
                <p className="text-body-2-regular text-text-tertiary">
                  Dirancang mengikuti standar data, regulasi, dan tata kelola lapangan
                </p>
                <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
                  {ECOSYSTEM_STANDARDS.map((std) => (
                    <li key={std.name} className="flex items-start gap-3 text-text-primary">
                      <span className="mt-0.5 shrink-0 text-accent-700">
                        <StandardEmblem mark={std.mark} />
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-body-2-semibold text-text-primary">{std.name}</span>
                        <span className="text-caption-regular text-text-secondary">{std.role}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </div>
        </div>
      </main>

      {/* The close sits back on the evergreen ground, like the band under the hero. */}
      <footer id="demo" className="scroll-mt-8 px-4 pt-24 pb-10 text-text-white sm:px-8 sm:pt-32">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-16">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
            <div className="flex flex-col gap-5">
              <h2 id="demo-title" data-split className="max-w-[14ch] text-balance text-display-4-regular text-text-white md:text-display-2-regular">
                Coba alur lengkapnya dalam tiga menit.
              </h2>
              <p className="max-w-[46ch] text-body-regular text-text-white/75">
                Anda tidak perlu mendaftar. Masuk sebagai eksportir untuk me-review kebun dan membuat dossier, sebagai petani untuk mengirim bukti,
                atau buka halaman yang dilihat pembeli saat memindai QR di karung.
              </p>
              <p className="max-w-[46ch] text-body-2-regular text-text-white/65">
                Semua nama dan kebun di demo ini adalah data contoh, dan datanya kembali seperti semula setiap kali demo di-reset.
              </p>
            </div>
            <DemoButtons tone="dark" />
          </div>

          <div className="grid gap-10 border-t border-white/15 pt-10 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr]">
            <div className="flex flex-col gap-3">
              <p className="text-body-2-regular text-text-white/60">Halaman</p>
              <ul className="flex flex-col gap-2 text-body-2-regular">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <a href={n.href} className="text-text-white/85 hover:text-text-white hover:underline">
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-body-2-regular text-text-white/60">Batasan</p>
              <p className="text-body-2-regular text-text-white/85">
                Kawit menyiapkan bukti, sedangkan keputusan kepatuhan EUDR ada di tangan operator UE.{" "}
                <Link href="/metodologi" className="font-semibold text-text-white underline underline-offset-2">
                  Metodologi dan batasan data
                </Link>
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-body-2-regular text-text-white/60">Sumber</p>
              <ul className="flex flex-col gap-2 text-body-2-regular">
                {Object.entries(SOURCES).map(([id, s]) => (
                  <li key={id} id={`sumber-${id}`} className="scroll-mt-8 text-text-white/85">
                    {id}:{" "}
                    <a href={s.href} className="underline underline-offset-2 hover:text-text-white" rel="noopener" target="_blank">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <KawungDivider />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Logo tone="dark" />
              <p className="flex items-center gap-2 text-body-2-regular text-text-white/70 italic">
                <span aria-hidden="true" className="font-[family-name:var(--font-aksara)] text-accent-gold/80 not-italic">
                  ᮊᮝᮤᮒ᮪
                </span>
                Unggal siki aya kawitna. Kawit, Techcomfest 2027.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
