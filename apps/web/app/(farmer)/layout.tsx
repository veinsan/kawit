import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(public)/masuk/actions";
import { DemoSwitch } from "@/components/demo-switch";
import { ArrowRightIcon, ConsentIcon, DeliveryIcon, LogoutIcon, MessageIcon, PlotIcon } from "@/components/icons";
import { DEMO_BIRU_PLOT } from "@/lib/demo-tour";
import { farmerProfile, farmerRequests } from "./petani/data";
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

// Demo only: where the farmer step of the demo tour happens, and the way back to the exporter.
async function DemoStrip() {
  const farmer = await farmerProfile();
  if (!farmer?.isDemo) return null;
  const requests = await farmerRequests();
  const open = requests.some((r) => r.plotId === DEMO_BIRU_PLOT && r.status === "terkirim");
  const answered = requests.some((r) => r.plotId === DEMO_BIRU_PLOT && r.status !== "terkirim");
  const text = open
    ? "Buka Pesan, lalu kirim foto dari kebun untuk permintaan eksportir. Setelah terkirim, kembali ke eksportir untuk memutuskan."
    : answered
      ? "Foto sudah terkirim. Kembali ke eksportir: fotonya sudah muncul di halaman review."
      : "Belum ada permintaan bukti. Kembali ke eksportir dan kirim permintaan untuk Kebun Leuweung Malabar dulu.";
  return (
    <aside aria-label="Tur demo" className="flex flex-col gap-2.5 rounded-2xl border border-separator-border bg-background-primary-default p-4 text-body-2-regular">
      <p className="text-text-secondary">
        <span className="font-semibold text-text-primary">Tur demo.</span> {text}
      </p>
      <DemoSwitch role="exporter" next={`/eksportir/review/${DEMO_BIRU_PLOT}`} className={buttonClass("secondary", "small", "w-fit rounded-full px-3.5")}>
        Kembali ke eksportir <ArrowRightIcon size={14} />
      </DemoSwitch>
    </aside>
  );
}

export default function FarmerLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col">
      <header className="sticky top-0 z-30 px-4 pt-3">
        <div className="flex items-center justify-between gap-2 rounded-full border border-separator-border bg-background-primary-default/90 py-1.5 pr-1.5 pl-4 backdrop-blur-md">
          <Link href="/" aria-label="Kawit, kembali ke beranda" className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-500">
            <Logo />
          </Link>
          <form action={signOut}>
            <button className={buttonClass("secondary", "small", "rounded-full px-3.5")}>
              <LogoutIcon size={16} /> Keluar
            </button>
          </form>
        </div>
      </header>
      <main id="konten-utama" className="settle flex flex-1 flex-col gap-6 p-4 pb-[120px] text-title-3-regular">
        <Suspense fallback={null}>
          <DemoStrip />
        </Suspense>
        {children}
      </main>
      <Nav
        items={NAV}
        label="Navigasi petani"
        className="fixed inset-x-2 bottom-[max(10px,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-[464px] grid-cols-4 gap-1.5 rounded-3xl border border-separator-border bg-background-primary-default/95 p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md"
        itemClass="flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-2-5xl px-1 text-center text-body-semibold leading-tight text-text-secondary transition-colors duration-150 hover:bg-neutral-100 hover:text-text-primary"
        activeClass="bg-accent-950! text-text-white! hover:bg-accent-950! hover:text-text-white!"
      />
    </div>
  );
}
