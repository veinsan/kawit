import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(public)/masuk/actions";
import { DashboardIcon, FarmersIcon, LogoutIcon, LotIcon, MapIcon, PlotIcon, ReviewIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";
import { exporterProfile } from "./eksportir/data";
import { cx } from "@/utils/cx";

const NAV: NavItem[] = [
  { href: "/eksportir", label: "Dasbor", exact: true, icon: <DashboardIcon /> },
  { href: "/eksportir/peta", label: "Peta Risiko", icon: <MapIcon /> },
  { href: "/eksportir/kebun", label: "Kebun", icon: <PlotIcon /> },
  { href: "/eksportir/review", label: "Review", icon: <ReviewIcon /> },
  { href: "/eksportir/petani", label: "Petani", icon: <FarmersIcon /> },
  { href: "/eksportir/lot", label: "Lot", icon: <LotIcon /> },
];

const railRowClass = cx(
  "inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-body-medium text-text-white/75 outline-none",
  "transition-[background-color,color,border-color] duration-150 hover:bg-white/10 hover:text-text-white",
  "active:bg-white/15 focus-visible:ring-2 focus-visible:ring-accent-gold",
);

const railRowActiveClass =
  "border-accent-gold/55 bg-white/[0.14] text-text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-white/[0.16]";

async function Account() {
  const exporter = await exporterProfile();
  if (!exporter) return null;
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-white/12 bg-white/[0.06] p-2.5">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-accent-gold/55 bg-accent-700 font-semibold text-text-white"
      >
        {exporter.name.charAt(0)}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-body-2-semibold text-text-white">{exporter.name}</span>
        <span className="text-body-2-regular text-text-white/65">{exporter.isDemo ? "Eksportir · Data contoh" : "Eksportir"}</span>
      </span>
    </div>
  );
}

export default function ExporterLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="relative isolate sticky top-0 z-30 flex shrink-0 flex-col gap-4 overflow-hidden border-b border-accent-gold/30 bg-gradient-to-b from-accent-950 via-accent-900 to-accent-800 p-3 text-text-white shadow-[0_24px_60px_-24px_rgba(4,20,15,0.55)] print:hidden lg:top-4 lg:m-4 lg:h-[calc(100vh-32px)] lg:w-rail lg:gap-5 lg:rounded-3xl lg:border lg:p-4">
        {/* Subtle topographic contour lines & aksara watermark matching landing page */}
        <svg
          aria-hidden="true"
          viewBox="0 0 260 720"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 -z-10 size-full opacity-30"
        >
          <path d="M-20 520C60 475 150 510 280 450" stroke="#8FB5A0" strokeWidth="1" opacity="0.4" />
          <path d="M-20 565C70 525 160 555 280 500" stroke="#8FB5A0" strokeWidth="1" opacity="0.28" />
          <path d="M-20 610C80 575 170 600 280 550" stroke="#B8892B" strokeWidth="1" opacity="0.35" />
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 bottom-24 -z-10 hidden font-[family-name:var(--font-aksara)] text-[92px] leading-none text-accent-gold/[0.06] select-none lg:block"
        >
          ᮊᮝᮤᮒ᮪
        </span>

        <div className="flex items-center justify-between gap-2">
          <Link
            href="/eksportir"
            aria-label="Kawit, ke dasbor"
            className="w-fit rounded-full border border-accent-gold/35 bg-background-primary-default/95 px-3.5 py-1 shadow-xs transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent-gold/75"
          >
            <Logo />
          </Link>
          <form action={signOut} className="lg:hidden">
            <button className={railRowClass}>
              <LogoutIcon /> Keluar
            </button>
          </form>
        </div>

        <Nav
          items={NAV}
          label="Navigasi eksportir"
          className="flex gap-1 overflow-x-auto max-lg:-mx-3 max-lg:px-3 lg:flex-col"
          itemClass={cx(railRowClass, "shrink-0")}
          activeClass={railRowActiveClass}
        />

        <div className="mt-auto hidden flex-col gap-3 border-t border-white/12 pt-4 lg:flex">
          <Suspense fallback={null}>
            <Account />
          </Suspense>
          <form action={signOut}>
            <button className={cx(railRowClass, "w-full")}>
              <LogoutIcon /> Keluar
            </button>
          </form>
          <p className="px-1 text-body-2-regular text-text-white/55">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
        </div>
      </aside>
      <main id="konten-utama" className="settle min-w-0 flex-1 p-4 lg:py-6 lg:pr-6 lg:pl-2 print:p-0">{children}</main>
    </div>
  );
}
