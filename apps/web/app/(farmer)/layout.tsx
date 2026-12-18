import Link from "next/link";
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

const DESKTOP_NAV: NavItem[] = [
  { href: "/petani/kebunku", label: "Kebunku", icon: <PlotIcon size={18} /> },
  { href: "/petani/setoran", label: "Setoran", icon: <DeliveryIcon size={18} /> },
  { href: "/petani/izin", label: "Izin Data", icon: <ConsentIcon size={18} /> },
  { href: "/petani/pesan", label: "Pesan", icon: <MessageIcon size={18} /> },
];

export default function FarmerLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col md:max-w-[960px] lg:max-w-[1080px]">
      <header className="sticky top-0 z-30 px-4 pt-3">
        <div className="flex items-center justify-between gap-3 rounded-full border border-separator-border bg-background-primary-default/90 py-1.5 pr-1.5 pl-4 backdrop-blur-md">
          <Link href="/" aria-label="Kawit, kembali ke beranda" className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-500">
            <Logo />
          </Link>
          <Nav
            items={DESKTOP_NAV}
            label="Navigasi petani desktop"
            className="hidden items-center gap-1 md:flex"
            itemClass="inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-body-2-semibold text-text-secondary transition-colors duration-150 hover:bg-neutral-100 hover:text-text-primary"
            activeClass="bg-accent-950! text-text-white! hover:bg-accent-950! hover:text-text-white!"
          />
          <form action={signOut}>
            <button className={buttonClass("secondary", "small", "rounded-full px-3.5")}>
              <LogoutIcon size={16} /> Keluar
            </button>
          </form>
        </div>
      </header>
      <main id="konten-utama" className="settle flex flex-1 flex-col gap-6 p-4 pb-[120px] text-title-3-regular md:pb-12">
        {children}
      </main>
      <Nav
        items={NAV}
        label="Navigasi petani"
        className="fixed inset-x-2 bottom-[max(10px,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-[464px] grid-cols-4 gap-1.5 rounded-3xl border border-separator-border bg-background-primary-default/95 p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md md:hidden"
        itemClass="flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-2-5xl px-1 text-center text-body-semibold leading-tight text-text-secondary transition-colors duration-150 hover:bg-neutral-100 hover:text-text-primary"
        activeClass="bg-accent-950! text-text-white! hover:bg-accent-950! hover:text-text-white!"
      />
    </div>
  );
}
