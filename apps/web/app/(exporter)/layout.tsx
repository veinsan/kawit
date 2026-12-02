import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(public)/masuk/actions";
import { DashboardIcon, FarmersIcon, LogoutIcon, LotIcon, MapIcon, PlotIcon, ReviewIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";
import { exporterProfile } from "./eksportir/data";
import { navRowActiveClass, navRowClass } from "@/lib/ui";
import { cx } from "@/utils/cx";

const NAV: NavItem[] = [
  { href: "/eksportir", label: "Dasbor", exact: true, icon: <DashboardIcon /> },
  { href: "/eksportir/peta", label: "Peta Risiko", icon: <MapIcon /> },
  { href: "/eksportir/kebun", label: "Kebun", icon: <PlotIcon /> },
  { href: "/eksportir/review", label: "Review", icon: <ReviewIcon /> },
  { href: "/eksportir/petani", label: "Petani", icon: <FarmersIcon /> },
  { href: "/eksportir/lot", label: "Lot", icon: <LotIcon /> },
];

async function Account() {
  const exporter = await exporterProfile();
  if (!exporter) return null;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-700 font-semibold text-text-white">
        {exporter.name.charAt(0)}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-body-2-semibold">{exporter.name}</span>
        <span className="text-body-2-regular text-text-secondary">{exporter.isDemo ? "Eksportir · Data contoh" : "Eksportir"}</span>
      </span>
    </div>
  );
}

export default function ExporterLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="glass sticky top-0 z-30 flex shrink-0 flex-col gap-4 p-2 print:hidden lg:top-4 lg:m-4 lg:h-[calc(100vh-32px)] lg:w-rail lg:gap-6 lg:rounded-3xl lg:p-4 max-lg:rounded-none max-lg:border-x-0 max-lg:border-t-0">
        <div className="flex items-center justify-between gap-2 px-1 lg:pt-1">
          <Link href="/eksportir" aria-label="Kawit, ke dasbor">
            <Logo />
          </Link>
          <form action={signOut} className="lg:hidden">
            <button className={navRowClass}>
              <LogoutIcon /> Keluar
            </button>
          </form>
        </div>
        <Nav
          items={NAV}
          label="Navigasi eksportir"
          className="flex gap-1 overflow-x-auto max-lg:-mx-2 max-lg:px-2 lg:flex-col"
          itemClass={cx(navRowClass, "shrink-0")}
          activeClass={navRowActiveClass}
        />
        <div className="mt-auto hidden flex-col gap-4 lg:flex">
          <Suspense fallback={null}>
            <Account />
          </Suspense>
          <form action={signOut}>
            <button className={cx(navRowClass, "w-full")}>
              <LogoutIcon /> Keluar
            </button>
          </form>
          <p className="px-1 text-body-2-regular text-text-secondary">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
        </div>
      </aside>
      <main className="settle min-w-0 flex-1 p-4 lg:py-6 lg:pr-6 lg:pl-2 print:p-0">{children}</main>
    </div>
  );
}
