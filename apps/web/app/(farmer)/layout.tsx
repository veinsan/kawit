import { signOut } from "@/app/(public)/masuk/actions";
import { ConsentIcon, DeliveryIcon, LogoutIcon, MessageIcon, PlotIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";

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
      <header className="flex items-center justify-between gap-sm px-md pt-md">
        <Logo />
        <form action={signOut}>
          <button className="btn btn-ghost [--btn-h:44px]">
            <LogoutIcon /> Keluar
          </button>
        </form>
      </header>
      <main className="settle flex flex-1 flex-col gap-lg p-md pb-[120px] text-farmer-body">{children}</main>
      <Nav
        items={NAV}
        label="Navigasi petani"
        className="glass-strong fixed inset-x-sm bottom-[max(8px,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-[464px] grid-cols-4 gap-xs rounded-xl p-xs"
        itemClass="flex min-h-[60px] flex-col items-center justify-center gap-[2px] rounded-lg px-xs text-center text-body leading-tight font-semibold text-muted transition-colors duration-150"
        activeClass="bg-primary text-on-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_8px_18px_-8px_rgb(15_59_46/0.6)]"
      />
    </div>
  );
}
