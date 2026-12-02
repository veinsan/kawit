import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(public)/masuk/actions";
import { DashboardIcon, FarmersIcon, LogoutIcon, LotIcon, MapIcon, PlotIcon, ReviewIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";
import { exporterProfile } from "./eksportir/data";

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
    <div className="flex min-w-0 items-center gap-sm">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-display font-semibold text-on-primary">
        {exporter.name.charAt(0)}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-small font-semibold">{exporter.name}</span>
        <span className="text-small text-muted">{exporter.isDemo ? "Eksportir · Data contoh" : "Eksportir"}</span>
      </span>
    </div>
  );
}

export default function ExporterLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="glass sticky top-0 z-30 flex shrink-0 flex-col gap-md p-sm print:hidden lg:top-md lg:m-md lg:h-[calc(100vh-32px)] lg:w-rail lg:gap-lg lg:rounded-xl lg:p-md max-lg:rounded-none max-lg:border-x-0 max-lg:border-t-0">
        <div className="flex items-center justify-between gap-sm px-xs lg:pt-xs">
          <Link href="/eksportir" aria-label="Kawit, ke dasbor">
            <Logo />
          </Link>
          <form action={signOut} className="lg:hidden">
            <button className="btn btn-ghost [--btn-h:40px]">
              <LogoutIcon /> Keluar
            </button>
          </form>
        </div>
        <Nav
          items={NAV}
          label="Navigasi eksportir"
          className="flex gap-xs overflow-x-auto max-lg:-mx-sm max-lg:px-sm lg:flex-col"
          itemClass="flex shrink-0 items-center gap-sm rounded-full px-md py-[10px] font-medium text-muted transition-colors duration-150 hover:bg-surface/70 hover:text-ink"
          activeClass="bg-surface text-primary shadow-[0_6px_16px_-8px_rgb(14_31_24/0.35),inset_0_0_0_1px_rgb(15_59_46/0.08)]"
        />
        <div className="mt-auto hidden flex-col gap-md lg:flex">
          <Suspense fallback={null}>
            <Account />
          </Suspense>
          <form action={signOut}>
            <button className="btn btn-ghost w-full justify-start px-md">
              <LogoutIcon /> Keluar
            </button>
          </form>
          <p className="px-xs text-small text-muted">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
        </div>
      </aside>
      <main className="settle min-w-0 flex-1 p-md lg:py-lg lg:pr-lg lg:pl-sm print:p-0">{children}</main>
    </div>
  );
}
