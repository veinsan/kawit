import { signOut } from "@/app/(public)/masuk/actions";
import { ConsentIcon, DeliveryIcon, LogoutIcon, MessageIcon, PlotIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, type NavItem } from "@/components/nav";
import { buttonClass } from "@/lib/ui";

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
      <header className="sticky top-0 z-30 px-4 pt-3">
        <div className="kawung-nav flex items-center justify-between gap-2 rounded-full border border-accent-gold/40 bg-accent-950/90 py-1.5 pr-1.5 pl-4 text-text-white backdrop-blur-xl">
          <Logo tone="dark" />
          <form action={signOut}>
            <button className={buttonClass("secondary", "small", "rounded-full px-3.5 text-accent-900")}>
              <LogoutIcon size={16} /> Keluar
            </button>
          </form>
        </div>
      </header>
      <main id="konten-utama" className="settle flex flex-1 flex-col gap-6 p-4 pb-[120px] text-title-3-regular">{children}</main>
      <Nav
        items={NAV}
        label="Navigasi petani"
        className="fixed inset-x-2 bottom-[max(10px,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-[464px] grid-cols-4 gap-1 rounded-3xl border border-accent-gold/35 bg-gradient-to-b from-accent-900/95 to-accent-950/95 p-1.5 shadow-[0_20px_48px_-14px_rgba(4,20,15,0.6)] backdrop-blur-md"
        itemClass="flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-2-5xl border border-transparent px-1 text-center text-body-semibold leading-tight text-text-white/70 transition-[background-color,color,border-color] duration-150 hover:text-text-white"
        activeClass="border-accent-gold/55 bg-white/[0.15] text-text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
      />
    </div>
  );
}
