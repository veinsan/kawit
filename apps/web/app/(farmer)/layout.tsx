import { signOut } from "@/app/(public)/masuk/actions";
import { ConsentIcon, DeliveryIcon, LogoutIcon, MessageIcon, PlotIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";
import { navRowClass } from "@/lib/ui";

// At most four actions on a farmer screen (docs/DESIGN.md).
const NAV: NavItem[] = [
  { href: "/petani/kebunku", label: "Kebunku", icon: <PlotIcon size={24} /> },
  { href: "/petani/setoran", label: "Setoran", icon: <DeliveryIcon size={24} /> },
  { href: "/petani/izin", label: "Izin Data", icon: <ConsentIcon size={24} /> },
  { href: "/petani/pesan", label: "Pesan", icon: <MessageIcon size={24} /> },
];

export default function FarmerLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col">
      <header className="flex items-center justify-between gap-2 px-4 pt-4">
        <Logo />
        <form action={signOut}>
          <button className={navRowClass}>
            <LogoutIcon /> Keluar
          </button>
        </form>
      </header>
      <main className="settle flex flex-1 flex-col gap-6 p-4 pb-[120px] text-title-3-regular">{children}</main>
      <Nav
        items={NAV}
        label="Navigasi petani"
        className="glass-strong fixed inset-x-2 bottom-[max(8px,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-[464px] grid-cols-4 gap-1 rounded-3xl p-1"
        itemClass="flex min-h-[60px] flex-col items-center justify-center gap-[2px] rounded-3xl px-1 text-center text-body-semibold leading-tight text-text-secondary transition-colors duration-150"
        activeClass="bg-accent-700 text-text-white shadow-sm"
      />
    </div>
  );
}
