import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";

export const metadata: Metadata = {
  title: "Kawit · Bukti kebun bebas deforestasi untuk lot kopi Eropa",
  description:
    "Kawit membantu eksportir kopi kecil membuktikan setiap kebun di balik lot Eropa bebas deforestasi, termasuk kopi naungan di lahan Perhutani.",
};

// Every figure carries its source ID from docs/BUSINESS.md; the links are in the footer.
const FACTS = [
  { value: "30 Des 2026", text: "EUDR berlaku untuk importir besar dan menengah di Uni Eropa.", source: "S1" },
  { value: "US$747 juta", text: "Nilai ekspor kopi Indonesia ke Uni Eropa pada 2025.", source: "S8" },
  { value: "23%", text: "Kebun kopi Perhutani di Jawa yang berada di kawasan hutan.", source: "S7" },
  { value: "18%", text: "Galat komisi kelas hutan peta JRC GFC2020; dokumentasinya mengakui kopi bernaungan terbaca hutan.", source: "S5" },
];

const STEPS = [
  { title: "Petakan kebun", text: "Impor dari spreadsheet atau gambar di peta. Titik untuk kebun sampai 4 ha, poligon di atasnya, enam desimal." },
  { title: "Cek satelit", text: "Setiap kebun dicek terhadap hutan 2020, kehilangan tutupan pohon 2021 sampai 2025, dan kawasan hutan, dalam hitungan detik." },
  { title: "Review dengan bukti", text: "Kebun yang ditandai diminta bukti ke petani lewat aplikasi dan WhatsApp. Reviewer memutuskan, semua tercatat di log audit." },
  { title: "Lot dan dossier", text: "Lot Eropa menolak setoran dari kebun yang belum lolos. Satu klik menghasilkan GeoJSON format TRACES dan dossier siap cetak." },
];

const PREVIEW: { label: string; status: PlotStatus; note: string }[] = [
  { label: "Kebun Cibeureum", status: "HIJAU", note: "Boleh masuk lot Eropa" },
  { label: "Kebun Pasir Jambu", status: "KUNING", note: "Pohon naungan terbaca hutan" },
  { label: "Kebun Leuweung Malabar", status: "BIRU", note: "Kawasan hutan, jalur bukti LMDH" },
  { label: "Kebun Cikembang", status: "MERAH", note: "Kehilangan tutupan pohon 2022" },
];

const SOURCES: Record<string, { label: string; href: string }> = {
  S1: { label: "Regulasi (EU) 2025/2650", href: "https://eur-lex.europa.eu/eli/reg/2025/2650/oj" },
  S5: { label: "JRC, akurasi GFC2020; dokumentasi GFC2020", href: "https://publications.jrc.ec.europa.eu/repository/handle/JRC141231" },
  S7: { label: "Bisnis.com, kopi Perhutani di kawasan hutan", href: "https://ekonomi.bisnis.com/read/20250703/12/1890199/ri-minta-uni-eropa-kecualikan-kopi-dan-kakao-dari-eudr-ini-alasannya" },
  S8: { label: "Kontan, ekspor komoditas EUDR 2025", href: "https://industri.kontan.co.id/news/jelang-penerapan-eudr-traaceability-sawit-pekebun-swadaya-jadi-kendala" },
};

const primaryButton =
  "inline-flex min-h-[48px] items-center justify-center rounded-md bg-primary px-lg font-semibold text-on-primary hover:bg-primary-hover";
const secondaryButton =
  "inline-flex min-h-[48px] items-center justify-center rounded-md border border-primary px-lg font-semibold text-primary hover:bg-primary-soft";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-md px-md py-md">
        <Logo />
        <nav aria-label="Navigasi utama" className="flex items-center gap-md">
          <Link href="/metodologi" className="hidden font-semibold text-ink hover:text-primary sm:inline">
            Metodologi
          </Link>
          <Link href="/masuk" className="rounded-md bg-primary px-md py-sm font-semibold text-on-primary hover:bg-primary-hover">
            Coba demo
          </Link>
        </nav>
      </header>

      <main className="flex flex-col">
        <section className="relative overflow-hidden">
          {/* Decorative aksara for "Kawit"; the Latin name carries the meaning. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-lg top-xl hidden font-aksara text-[220px] leading-none text-accent-gold opacity-10 lg:block"
          >
            ᮊᮝᮤᮒ᮪
          </span>
          <div className="relative mx-auto grid w-full max-w-[1120px] gap-xl px-md py-xl lg:grid-cols-2 lg:items-center">
            <div className="flex flex-col gap-lg">
              <p className="font-semibold text-primary">Ketertelusuran kopi untuk EUDR</p>
              <h1 className="text-[2.5rem] font-bold leading-[1.1] sm:text-[3.25rem]">Setiap biji punya asal-usulnya.</h1>
              <p className="max-w-[52ch] text-[1.0625rem] text-muted">
                Kawit membantu eksportir kopi kecil di Kabupaten Bandung membuktikan bahwa setiap kebun di balik lot Eropa bebas
                deforestasi, termasuk kopi naungan di lahan Perhutani yang dibaca peta satelit sebagai hutan.
              </p>
              <div className="flex flex-wrap gap-sm">
                <Link href="/masuk" className={primaryButton}>
                  Coba demo
                </Link>
                <a href="#cara-kerja" className={secondaryButton}>
                  Lihat cara kerja
                </a>
              </div>
              <p className="text-small text-muted">Login demo satu klik sebagai eksportir, petani, atau pembeli. Semua data di demo adalah data contoh.</p>
            </div>

            <figure aria-label="Contoh hasil cek kebun di Kawit" className="flex flex-col gap-sm rounded-lg border border-border bg-surface p-md shadow-overlay">
              <figcaption className="flex items-center justify-between text-small text-muted">
                <span className="font-semibold text-ink">Hasil cek kebun</span>
                <span>Data contoh</span>
              </figcaption>
              <ul className="flex flex-col divide-y divide-border">
                {PREVIEW.map((p) => (
                  <li key={p.label} className="flex items-center justify-between gap-sm py-sm">
                    <span className="flex flex-col">
                      <span className="font-semibold">{p.label}</span>
                      <span className="text-small text-muted">{p.note}</span>
                    </span>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
              <p className="rounded-md bg-background px-sm py-sm text-small">
                <span className="font-semibold">Lot EU-2026-01:</span> setoran dari Kebun Cikembang ditolak dan dialihkan ke lot
                reguler. Petani tetap bisa menjual.
              </p>
            </figure>
          </div>
        </section>

        <section aria-labelledby="mengapa" className="border-y border-border bg-surface">
          <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-lg px-md py-xl">
            <h2 id="mengapa" className="text-h1">
              Mengapa sekarang
            </h2>
            <dl className="grid gap-md sm:grid-cols-2 lg:grid-cols-4">
              {FACTS.map((f) => (
                <div key={f.value} className="flex flex-col gap-xs border-l-2 border-primary pl-md">
                  <dt className="text-metric tabular-nums text-primary">{f.value}</dt>
                  <dd className="text-small">
                    {f.text}{" "}
                    <a href={`#sumber-${f.source}`} className="text-muted underline">
                      {f.source}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="max-w-[72ch] text-muted">
              Peta hutan global membaca pohon naungan di atas kopi sebagai hutan. Komisi Eropa menyatakan agroforestri bukan hutan,
              tetapi tanpa alur bukti, eksportir kecil tidak bisa membedakan alarm palsu dari pembukaan lahan nyata dan berisiko
              mengeluarkan petani yang sah dari lot Eropa.
            </p>
          </div>
        </section>

        <section id="cara-kerja" aria-labelledby="cara-kerja-title" className="mx-auto flex w-full max-w-[1120px] flex-col gap-lg px-md py-xl">
          <h2 id="cara-kerja-title" className="text-h1">
            Cara kerja
          </h2>
          <ol className="grid gap-md sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-sm rounded-lg border border-border bg-surface p-md">
                <span className="flex size-[32px] items-center justify-center rounded-full bg-primary font-bold text-on-primary tabular-nums">
                  {i + 1}
                </span>
                <h3 className="text-h2">{step.title}</h3>
                <p className="text-small text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="biru" className="bg-status-biru-soft">
          <div className="mx-auto grid w-full max-w-[1120px] gap-lg px-md py-xl lg:grid-cols-[1fr_1.2fr] lg:items-start">
            <div className="flex flex-col gap-sm">
              <StatusBadge status="BIRU" />
              <h2 id="biru" className="text-h1">
                Jalur BIRU untuk kopi di kawasan hutan
              </h2>
              <p>
                Kebun di lahan Perhutani tidak otomatis ditolak. Kawit memberinya status BIRU dan meminta bukti yang tepat, supaya
                kopi agroforestri yang sah tetap bisa masuk lot Eropa.
              </p>
            </div>
            <ul className="flex flex-col gap-sm">
              {[
                "Perjanjian kerja sama LMDH atau izin perhutanan sosial",
                "Foto sistem agroforestri dari kebun, lengkap dengan lokasi GPS",
                "Pernyataan tidak ada tegakan yang dibuka setelah 2020",
                "Keputusan reviewer tercatat di log audit dan ikut masuk dossier",
              ].map((item) => (
                <li key={item} className="flex items-start gap-sm rounded-md bg-surface p-sm">
                  <span aria-hidden="true" className="mt-[6px] size-2 shrink-0 rounded-full bg-status-biru" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="petani" className="mx-auto grid w-full max-w-[1120px] gap-lg px-md py-xl lg:grid-cols-2">
          <div className="flex flex-col gap-sm">
            <h2 id="petani" className="text-h1">
              Petani tetap memegang datanya
            </h2>
            <p className="text-muted">
              Tampilan petani selalu gratis: status kebun dalam satu kalimat, kirim foto dari kebun, dan izin data per eksportir
              yang bisa dicabut kapan saja. Halaman untuk pembeli tidak pernah menampilkan nama petani atau titik kebun.
            </p>
          </div>
          <div className="flex flex-col gap-sm">
            <h2 className="text-h1">Eksportir membayar saat dossier dibuat</h2>
            <p className="text-muted">
              Pemetaan dan cek kebun gratis. Biaya hanya saat dossier lot Eropa dibuat, dan bisa diteruskan ke pembeli sebagai
              biaya ketertelusuran. Harga masih hipotesis untuk diuji setelah lomba.
            </p>
          </div>
        </section>

        <section className="border-t border-border bg-primary text-on-primary">
          <div className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-md px-md py-xl sm:flex-row sm:items-center sm:justify-between">
            <p className="text-h1">Coba alur lengkapnya dalam tiga menit.</p>
            <Link href="/masuk" className="inline-flex min-h-[48px] items-center rounded-md bg-surface px-lg font-semibold text-primary">
              Masuk ke demo
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1120px] flex-col gap-sm px-md py-lg text-small text-muted">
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
        <p className="italic">Unggal siki aya kawitna. Kawit, Techcomfest 2027.</p>
      </footer>
    </div>
  );
}
