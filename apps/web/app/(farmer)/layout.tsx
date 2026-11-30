import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";

// At most four actions on a farmer screen (docs/DESIGN.md).
const NAV: NavItem[] = [
  { href: "/petani/kebunku", label: "Kebunku" },
  { href: "/petani/setoran", label: "Setoran" },
  { href: "/petani/izin", label: "Izin Data" },
  { href: "/petani/pesan", label: "Pesan" },
];

export default function FarmerLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col">
      <header className="px-md pt-md">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col gap-lg p-md pb-[88px] text-farmer-body">{children}</main>
      <Nav
        items={NAV}
        label="Navigasi petani"
        className="fixed inset-x-0 bottom-0 mx-auto grid w-full max-w-[480px] grid-cols-4 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]"
        itemClass="flex min-h-[56px] items-center justify-center px-xs text-center text-farmer-body leading-tight font-semibold text-muted"
        activeClass="text-primary shadow-[inset_0_3px_0_var(--color-primary)]"
      />
    </div>
  );
}
