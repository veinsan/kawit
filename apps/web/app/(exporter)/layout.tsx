import { signOut } from "@/app/(public)/masuk/actions";
import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";

const NAV: NavItem[] = [
  { href: "/eksportir", label: "Dasbor", exact: true },
  { href: "/eksportir/peta", label: "Peta Risiko" },
  { href: "/eksportir/kebun", label: "Kebun" },
  { href: "/eksportir/review", label: "Review" },
  { href: "/eksportir/petani", label: "Petani" },
  { href: "/eksportir/lot", label: "Lot" },
];

export default function ExporterLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-rail shrink-0 flex-col gap-lg border-r border-border bg-surface p-md print:hidden">
        <Logo />
        <Nav
          items={NAV}
          label="Navigasi eksportir"
          className="flex flex-col gap-xs"
          itemClass="rounded-md px-sm py-sm font-medium text-ink hover:bg-primary-soft"
          activeClass="bg-primary-soft text-primary"
        />
        <form action={signOut} className="mt-auto">
          <button className="w-full rounded-md px-sm py-sm text-left font-medium text-muted hover:bg-primary-soft hover:text-ink">
            Keluar
          </button>
        </form>
        <p className="text-small text-muted">
          Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.
        </p>
      </aside>
      <main className="min-w-0 flex-1 p-lg print:p-0">{children}</main>
    </div>
  );
}
