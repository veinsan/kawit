import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(public)/masuk/actions";
import { DashboardIcon, FarmersIcon, LogoutIcon, LotIcon, MapIcon, PlotIcon, ReviewIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";
import { buttonClass } from "@/lib/ui";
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

const MOBILE_NAV: NavItem[] = [
  { href: "/eksportir", label: "Dasbor", exact: true, icon: <DashboardIcon size={20} /> },
  { href: "/eksportir/peta", label: "Peta", icon: <MapIcon size={20} /> },
  { href: "/eksportir/kebun", label: "Kebun", icon: <PlotIcon size={20} /> },
  { href: "/eksportir/review", label: "Review", icon: <ReviewIcon size={20} /> },
  { href: "/eksportir/petani", label: "Petani", icon: <FarmersIcon size={20} /> },
  { href: "/eksportir/lot", label: "Lot", icon: <LotIcon size={20} /> },
];

const railRowClass = cx(
  "inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-body-medium text-text-white/75 outline-none",
  "transition-[background-color,color,border-color] duration-150 hover:bg-white/10 hover:text-text-white",
  "active:bg-white/15 focus-visible:ring-2 focus-visible:ring-accent-300",
);

const railRowActiveClass = "border-white/15 bg-white/12 text-text-white hover:bg-white/15";

async function Account() {
  const exporter = await exporterProfile();
  if (!exporter) return null;
  return (
    <div className="flex min-w-0 items-center gap-2.5 px-1">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-700 font-semibold text-text-white"
      >
        {exporter.name.charAt(0)}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-body-2-semibold text-text-white">{exporter.name}</span>
        <span className="text-body-2-regular text-text-white/65">{exporter.isDemo ? "Eksportir (Data contoh)" : "Eksportir"}</span>
      </span>
    </div>
  );
}

export default function ExporterLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Mobile floating pill header matching Petani Apple-style shell */}
      <header className="sticky top-0 z-30 px-4 pt-3 lg:hidden print:hidden">
        <div className="flex items-center justify-between gap-2 rounded-full border border-separator-border bg-background-primary-default/90 py-1.5 pr-1.5 pl-4 backdrop-blur-md">
          <Link
            href="/"
            aria-label="Kawit, kembali ke beranda"
            className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
          >
            <Logo />
          </Link>
          <form action={signOut}>
            <button className={buttonClass("secondary", "small", "rounded-full px-3.5")}>
              <LogoutIcon size={16} /> Keluar
            </button>
          </form>
        </div>
      </header>

      {/* Desktop dark evergreen left rail */}
      <aside className="sticky top-4 z-30 m-4 hidden h-[calc(100vh-32px)] w-rail shrink-0 flex-col gap-6 rounded-3xl border border-white/10 bg-accent-950 p-4 text-text-white lg:flex print:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            aria-label="Kawit, kembali ke beranda"
            className="w-fit rounded-full bg-background-primary-default px-3.5 py-1 outline-none transition-opacity duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent-300"
          >
            <Logo />
          </Link>
        </div>

        <Nav
          items={NAV}
          label="Navigasi eksportir"
          className="flex flex-col gap-1"
          itemClass={cx(railRowClass, "shrink-0")}
          activeClass={railRowActiveClass}
        />

        <div className="mt-auto flex flex-col gap-3 border-t border-white/10 pt-4">
          <Suspense fallback={null}>
            <Account />
          </Suspense>
          <form action={signOut}>
            <button className={cx(railRowClass, "w-full")}>
              <LogoutIcon /> Keluar
            </button>
          </form>
          <p className="px-1 text-body-2-regular text-text-white/55">Kawit menyiapkan bukti, sedangkan keputusan kepatuhan EUDR ada di tangan operator UE.</p>
        </div>
      </aside>

      <main id="konten-utama" className="settle min-w-0 flex-1 overflow-x-clip p-4 pb-[108px] lg:py-6 lg:pr-6 lg:pl-2 lg:pb-6 print:p-0">
        {children}
        <p className="mt-8 text-body-2-regular text-text-secondary lg:hidden">{"Kawit menyiapkan bukti, sedangkan keputusan kepatuhan EUDR ada di tangan operator UE."}</p>
      </main>

      {/* Mobile Apple-style floating bottom tab dock */}
      <Nav
        items={MOBILE_NAV}
        label="Navigasi eksportir"
        className="fixed inset-x-2 bottom-[max(10px,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-[520px] grid-cols-6 gap-1 rounded-3xl border border-separator-border bg-background-primary-default/95 p-1.5 shadow-[0_12px_32px_-8px_rgba(4,20,15,0.16)] backdrop-blur-md lg:hidden print:hidden"
        itemClass="flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-center text-caption-1-semibold leading-tight text-text-secondary transition-colors duration-150 hover:bg-neutral-100 hover:text-text-primary"
        activeClass="bg-accent-950! text-text-white! hover:bg-accent-950! hover:text-text-white!"
      />
    </div>
  );
}
